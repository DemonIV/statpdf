import { zlibSync } from "fflate";
import {
  PDFArray,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  decodePDFRawStream,
  type PDFDocument,
  type PDFObject,
} from "@cantoo/pdf-lib";
import { loadPdf, savePdf } from "./core";
import type { Progress, SourceFile } from "./pages";

// Lossless compression: the pages look exactly the same afterwards and
// text stays selectable. Gains come from better Flate compression, packing
// small objects into object streams, merging identical streams (the same
// logo or font embedded by every merged file) and dropping data that no
// reader displays.

export interface OptimizeResult {
  bytes: Uint8Array;
  before: number;
  after: number;
}

const name = (value: string) => PDFName.of(value);

/** Filters whose output can be re-encoded as Flate without loss. */
const REENCODABLE = new Set(["FlateDecode", "LZWDecode", "ASCII85Decode", "ASCIIHexDecode", "RunLengthDecode"]);

export async function optimizePdf(file: SourceFile, onProgress?: Progress): Promise<OptimizeResult> {
  const doc = await loadPdf(file.bytes, file);
  dropInvisibleData(doc);
  const streams = doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream) as [PDFRef, PDFRawStream][];
  for (const [i, [ref, stream]] of streams.entries()) {
    const better = recompress(stream);
    if (better) doc.context.assign(ref, better);
    if (i % 25 === 0) {
      onProgress?.(i, streams.length);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  mergeDuplicateStreams(doc);
  onProgress?.(streams.length, streams.length);
  let bytes: Uint8Array;
  try {
    bytes = await savePdf(doc, { touch: false, objectStreams: true });
  } catch {
    // PDF/A-1 forbids object streams.
    bytes = await savePdf(doc, { touch: false, objectStreams: false });
  }
  return { bytes, before: file.bytes.length, after: bytes.length };
}

/** Application-private editing data and embedded thumbnails: never shown, often large. */
function dropInvisibleData(doc: PDFDocument): void {
  doc.catalog.delete(name("PieceInfo"));
  for (const page of doc.getPages()) {
    page.node.delete(name("PieceInfo"));
    page.node.delete(name("Thumb"));
  }
}

function filterNames(dict: PDFDict): string[] | null {
  const filter = dict.lookup(name("Filter"));
  if (!filter) return [];
  if (filter instanceof PDFName) return [filter.decodeText()];
  if (filter instanceof PDFArray) {
    const names: string[] = [];
    for (let i = 0; i < filter.size(); i += 1) {
      const entry = filter.lookup(i);
      if (!(entry instanceof PDFName)) return null;
      names.push(entry.decodeText());
    }
    return names;
  }
  return null;
}

function stageParams(dict: PDFDict, index: number, count: number): PDFDict | undefined {
  const params = dict.lookup(name("DecodeParms"));
  if (params instanceof PDFDict) return count === 1 ? params : undefined;
  if (params instanceof PDFArray) {
    const entry = params.lookup(index);
    return entry instanceof PDFDict ? entry : undefined;
  }
  return undefined;
}

const hasPredictor = (params: PDFDict | undefined) => (params?.lookupMaybe(name("Predictor"), PDFNumber)?.asNumber() ?? 1) > 1;

/** A smaller Flate-encoded copy of the stream, or null when it cannot be improved safely. */
function recompress(stream: PDFRawStream): PDFRawStream | null {
  const { dict } = stream;
  const type = dict.get(name("Type"));
  // XMP is left readable; object and cross-reference streams are rebuilt on save.
  if (type === name("Metadata") || type === name("XRef") || type === name("ObjStm")) return null;
  if (dict.has(name("F"))) return null;
  const filters = filterNames(dict);
  if (!filters || !filters.every((f) => REENCODABLE.has(f))) return null;
  // Predictors are not undone by the decoder, so the predicted bytes can be
  // re-encoded with the same parameters, but only for the last stage.
  for (let i = 0; i < filters.length - 1; i += 1) if (hasPredictor(stageParams(dict, i, filters.length))) return null;
  const last = filters.length > 0 ? stageParams(dict, filters.length - 1, filters.length) : undefined;

  let decoded: Uint8Array;
  try {
    decoded = filters.length === 0 ? stream.contents : decodePDFRawStream(stream).decode();
  } catch {
    return null;
  }
  const encoded = zlibSync(decoded, { level: 9 });
  if (encoded.length >= stream.contents.length) return null;

  const next = dict.clone();
  next.set(name("Filter"), name("FlateDecode"));
  next.delete(name("DecodeParms"));
  next.delete(name("DL"));
  if (last && hasPredictor(last)) {
    const params = last.clone();
    params.delete(name("EarlyChange"));
    next.set(name("DecodeParms"), params);
  }
  next.set(name("Length"), PDFNumber.of(encoded.length));
  return PDFRawStream.of(next, encoded);
}

function fnv1a(bytes: Uint8Array): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Points every reference to a byte-identical stream at one copy; the rest are pruned on save. */
function mergeDuplicateStreams(doc: PDFDocument): void {
  const { context } = doc;
  const seen = new Map<string, { ref: PDFRef; stream: PDFRawStream }[]>();
  const replace = new Map<PDFRef, PDFRef>();
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const dict = object.dict.clone();
    dict.delete(name("Length"));
    const key = `${fnv1a(object.contents)}:${object.contents.length}:${dict.toString()}`;
    const candidates = seen.get(key) ?? [];
    const twin = candidates.find((c) => sameBytes(c.stream.contents, object.contents));
    if (twin) replace.set(ref, twin.ref);
    else {
      candidates.push({ ref, stream: object });
      seen.set(key, candidates);
    }
  }
  if (replace.size === 0) return;
  const swap = (value: PDFObject) => (value instanceof PDFRef ? replace.get(value) : undefined);
  const visit = (object: PDFObject) => {
    if (object instanceof PDFDict) {
      for (const [key, value] of object.entries()) {
        const target = swap(value);
        if (target) object.set(key, target);
        else visit(value);
      }
    } else if (object instanceof PDFArray) {
      for (let i = 0; i < object.size(); i += 1) {
        const value = object.get(i);
        const target = swap(value);
        if (target) object.set(i, target);
        else visit(value);
      }
    } else if (object instanceof PDFStream) {
      visit(object.dict);
    }
  };
  for (const [, object] of context.enumerateIndirectObjects()) visit(object);
}
