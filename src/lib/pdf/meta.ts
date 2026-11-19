import { PDFDict, PDFHexString, PDFName, PDFRawStream, PDFRef, PDFString, decodePDFRawStream, type PDFDocument } from "@cantoo/pdf-lib";
import { infoDict as ensureInfo, loadPdf, savePdf } from "./core";
import type { SourceFile } from "./pages";

// Document information: the /Info dictionary and the XMP packet that newer
// readers prefer. Both are written together so no reader shows stale
// values, and both are removed when the metadata is cleared.

export interface PdfMetadata {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  created: Date | null;
  modified: Date | null;
}

export interface MetadataReport extends PdfMetadata {
  pageCount: number;
  version: string;
  hasXmp: boolean;
}

export type EditableMetadata = Pick<PdfMetadata, "title" | "author" | "subject" | "keywords">;

const name = (value: string) => PDFName.of(value);

export async function readMetadata(file: SourceFile): Promise<MetadataReport> {
  const doc = await loadPdf(file.bytes, file);
  const xmp = readXmp(doc);
  const info = (key: string) => infoText(doc, key);
  const date = (key: string, fallback: string | undefined) => infoDate(doc, key) ?? parseIsoDate(fallback);
  return {
    title: info("Title") || xmp.title || "",
    author: info("Author") || xmp.author || "",
    subject: info("Subject") || xmp.subject || "",
    keywords: info("Keywords") || xmp.keywords || "",
    creator: info("Creator") || xmp.creator || "",
    producer: info("Producer") || xmp.producer || "",
    created: date("CreationDate", xmp.created),
    modified: date("ModDate", xmp.modified),
    pageCount: doc.getPageCount(),
    version: doc.context.header.getVersionString(),
    hasXmp: xmp.present,
  };
}

/** Sets the editable fields; an empty field is removed rather than stored empty. */
export async function writeMetadata(file: SourceFile, values: EditableMetadata): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const info = ensureInfo(doc);
  const fields: [keyof EditableMetadata, string][] = [
    ["title", "Title"],
    ["author", "Author"],
    ["subject", "Subject"],
    ["keywords", "Keywords"],
  ];
  for (const [field, key] of fields) {
    const value = values[field].trim();
    if (value) info.set(name(key), PDFHexString.fromText(value));
    else info.delete(name(key));
  }
  // Readers show the title instead of the file name.
  if (values.title.trim()) doc.catalog.getOrCreateViewerPreferences().setDisplayDocTitle(true);
  const now = new Date();
  doc.setModificationDate(now);
  const xmp = readXmp(doc);
  setXmp(doc, {
    title: values.title.trim(),
    author: values.author.trim(),
    subject: values.subject.trim(),
    keywords: values.keywords.trim(),
    creator: infoText(doc, "Creator"),
    producer: infoText(doc, "Producer"),
    created: infoDate(doc, "CreationDate"),
    modified: now,
    pdfa: xmp.pdfa,
  });
  return savePdf(doc, { touch: false });
}

/** Removes the document information and the XMP packet entirely. */
export async function clearMetadata(file: SourceFile): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const { Info } = doc.context.trailerInfo;
  if (Info instanceof PDFRef) doc.context.delete(Info);
  delete doc.context.trailerInfo.Info;
  doc.catalog.delete(name("Metadata"));
  return savePdf(doc, { touch: false });
}

// ── /Info ────────────────────────────────────────────────────────────────

function infoDict(doc: PDFDocument): PDFDict | undefined {
  const info = doc.context.lookup(doc.context.trailerInfo.Info);
  return info instanceof PDFDict ? info : undefined;
}

function infoText(doc: PDFDocument, key: string): string {
  const value = infoDict(doc)?.lookup(name(key));
  if (value instanceof PDFString || value instanceof PDFHexString) return value.decodeText().replace(/\0+$/, "").trim();
  return "";
}

function infoDate(doc: PDFDocument, key: string): Date | null {
  const value = infoDict(doc)?.lookup(name(key));
  if (!(value instanceof PDFString || value instanceof PDFHexString)) return null;
  return parsePdfDate(value.decodeText());
}

/** "D:20240131120000+03'00'" → Date. Lenient about missing parts, as files are. */
export function parsePdfDate(text: string): Date | null {
  const m = /^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?\s*(Z|[+-])?\s*(\d{2})?'?(\d{2})?'?/.exec(text.trim());
  if (!m) return null;
  const [, y, mo = "01", d = "01", h = "00", mi = "00", s = "00", sign, oh = "00", om = "00"] = m;
  const utc = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  if (Number.isNaN(utc)) return null;
  const offset = sign === "+" || sign === "-" ? (sign === "+" ? 1 : -1) * (+oh * 60 + +om) : 0;
  return new Date(utc - offset * 60_000);
}

function parseIsoDate(text: string | undefined): Date | null {
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

// ── XMP ──────────────────────────────────────────────────────────────────

interface XmpValues {
  present: boolean;
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
  created?: string;
  modified?: string;
  pdfa?: { part: string; conformance?: string };
}

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Reads a property written either as an element or as an attribute of rdf:Description. */
function xmpProperty(xml: string, prop: string): string | undefined {
  const element = new RegExp(`<${prop}(?:\\s[^>]*)?>([\\s\\S]*?)</${prop}>`).exec(xml);
  if (element) {
    const items = [...element[1].matchAll(/<rdf:li(?:\s[^>]*)?>([\s\S]*?)<\/rdf:li>/g)].map((m) => unescapeXml(m[1].trim()));
    const text = items.length > 0 ? items.join("; ") : unescapeXml(element[1].trim());
    return text || undefined;
  }
  const attribute = new RegExp(`\\s${prop}\\s*=\\s*"([^"]*)"`).exec(xml);
  return attribute ? unescapeXml(attribute[1]) || undefined : undefined;
}

function readXmp(doc: PDFDocument): XmpValues {
  const stream = doc.catalog.lookup(name("Metadata"));
  if (!(stream instanceof PDFRawStream)) return { present: false };
  let xml: string;
  try {
    xml = new TextDecoder("utf-8").decode(decodePDFRawStream(stream).decode());
  } catch {
    return { present: true };
  }
  const part = xmpProperty(xml, "pdfaid:part");
  return {
    present: true,
    title: xmpProperty(xml, "dc:title"),
    author: xmpProperty(xml, "dc:creator"),
    subject: xmpProperty(xml, "dc:description"),
    keywords: xmpProperty(xml, "pdf:Keywords"),
    creator: xmpProperty(xml, "xmp:CreatorTool"),
    producer: xmpProperty(xml, "pdf:Producer"),
    created: xmpProperty(xml, "xmp:CreateDate"),
    modified: xmpProperty(xml, "xmp:ModifyDate"),
    pdfa: part ? { part, conformance: xmpProperty(xml, "pdfaid:conformance") } : undefined,
  };
}

interface XmpInput {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  created: Date | null;
  modified: Date;
  pdfa?: { part: string; conformance?: string };
}

export function buildXmp(values: XmpInput): string {
  const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
  const alt = (tag: string, v: string) =>
    v ? `   <${tag}><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(v)}</rdf:li></rdf:Alt></${tag}>\n` : "";
  const simple = (tag: string, v: string | undefined) => (v ? `   <${tag}>${escapeXml(v)}</${tag}>\n` : "");
  return (
    `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>\n` +
    `<x:xmpmeta xmlns:x="adobe:ns:meta/">\n` +
    ` <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n` +
    `  <rdf:Description rdf:about=""\n` +
    `    xmlns:dc="http://purl.org/dc/elements/1.1/"\n` +
    `    xmlns:pdf="http://ns.adobe.com/pdf/1.3/"\n` +
    `    xmlns:xmp="http://ns.adobe.com/xap/1.0/"` +
    (values.pdfa ? `\n    xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"` : "") +
    `>\n` +
    `   <dc:format>application/pdf</dc:format>\n` +
    alt("dc:title", values.title) +
    (values.author ? `   <dc:creator><rdf:Seq><rdf:li>${escapeXml(values.author)}</rdf:li></rdf:Seq></dc:creator>\n` : "") +
    alt("dc:description", values.subject) +
    simple("pdf:Keywords", values.keywords) +
    simple("pdf:Producer", values.producer) +
    simple("xmp:CreatorTool", values.creator) +
    simple("xmp:CreateDate", values.created ? iso(values.created) : undefined) +
    simple("xmp:ModifyDate", iso(values.modified)) +
    simple("xmp:MetadataDate", iso(values.modified)) +
    simple("pdfaid:part", values.pdfa?.part) +
    simple("pdfaid:conformance", values.pdfa?.conformance) +
    `  </rdf:Description>\n` +
    ` </rdf:RDF>\n` +
    `</x:xmpmeta>\n` +
    `<?xpacket end="w"?>`
  );
}

function setXmp(doc: PDFDocument, values: XmpInput): void {
  const bytes = new TextEncoder().encode(buildXmp(values));
  // Left uncompressed so that tools scanning for XMP can find it.
  const stream = doc.context.stream(bytes, { Type: "Metadata", Subtype: "XML" });
  doc.catalog.set(name("Metadata"), doc.context.register(stream));
}
