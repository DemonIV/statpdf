import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFPage, PDFPageLeaf, PDFRef, degrees } from "@cantoo/pdf-lib";
import { copyPages, infoDict, loadPdf, normalizeRotation, pageView, savePdf, viewRectToUser, type LoadOptions } from "./core";

// Page-level operations. Content is never re-encoded: pages are moved,
// copied or re-boxed, so text stays selectable and images keep their
// quality.

export interface SourceFile extends LoadOptions {
  bytes: Uint8Array;
}

export type Progress = (done: number, total: number) => void;

const name = (value: string) => PDFName.of(value);
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Joins whole documents in the given order. */
export async function mergePdfs(files: SourceFile[], onProgress?: Progress): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const [i, file] of files.entries()) {
    // One source in memory at a time.
    const src = await loadPdf(file.bytes, file);
    for (const page of await copyPages(out, src, src.getPageIndices())) out.addPage(page);
    onProgress?.(i + 1, files.length);
    await tick();
  }
  return savePdf(out);
}

export type SplitMode =
  /** Groups as parsed from "1-3, 4-10": each becomes one file. */
  | { kind: "ranges"; groups: number[][] }
  | { kind: "every"; size: number }
  | { kind: "single" };

export function splitGroups(mode: SplitMode, pageCount: number): number[][] {
  const all = Array.from({ length: pageCount }, (_, i) => i);
  switch (mode.kind) {
    case "ranges":
      return mode.groups.filter((g) => g.length > 0);
    case "single":
      return all.map((i) => [i]);
    case "every": {
      const size = Math.max(1, Math.floor(mode.size));
      const groups: number[][] = [];
      for (let i = 0; i < pageCount; i += size) groups.push(all.slice(i, i + size));
      return groups;
    }
  }
}

export interface SplitPart {
  /** Zero-based source pages in this part. */
  pages: number[];
  bytes: Uint8Array;
}

const INFO_KEYS = ["Title", "Author", "Subject", "Keywords", "Creator", "Lang"] as const;

/** Splits one document into several; each part carries the source's title and author. */
export async function splitPdf(file: SourceFile, mode: SplitMode, onProgress?: Progress): Promise<SplitPart[]> {
  const src = await loadPdf(file.bytes, file);
  const groups = splitGroups(mode, src.getPageCount());
  const info = infoDict(src);
  const parts: SplitPart[] = [];
  for (const [i, pages] of groups.entries()) {
    const out = await PDFDocument.create({ updateMetadata: false });
    for (const page of await copyPages(out, src, pages)) out.addPage(page);
    const outInfo = infoDict(out);
    for (const key of INFO_KEYS) {
      const value = info.get(name(key));
      if (value) outInfo.set(name(key), value.clone());
    }
    parts.push({ pages, bytes: await savePdf(out) });
    onProgress?.(i + 1, groups.length);
    await tick();
  }
  return parts;
}

/** One page of the result: which source page, and how much to turn it (degrees clockwise). */
export interface PagePlanItem {
  source: number;
  rotate?: number;
}

/**
 * Rebuilds the document as `plan` says, in place, so the metadata, forms
 * and bookmarks of the pages that stay are kept. Covers reordering,
 * rotating, duplicating, deleting and extracting.
 */
export async function arrangePages(file: SourceFile, plan: PagePlanItem[]): Promise<Uint8Array> {
  if (plan.length === 0) throw new Error("A document needs at least one page");
  const doc = await loadPdf(file.bytes, file);
  const pages = doc.getPages();
  for (const item of plan) {
    if (!Number.isInteger(item.source) || item.source < 0 || item.source >= pages.length) {
      throw new RangeError(`No page ${item.source}`);
    }
  }
  for (const page of pages) materializeInherited(page.node);

  // Copies are cloned before any page is turned, so each starts from the original.
  const used = new Set<number>();
  const result = plan.map((item) => {
    const original = pages[item.source];
    const page = used.has(item.source) ? duplicatePage(doc, original) : original;
    used.add(item.source);
    return { page, rotate: item.rotate ?? 0 };
  });
  for (const { page, rotate } of result) {
    if (rotate % 360 !== 0) page.setRotation(degrees(normalizeRotation(page.getRotation().angle + rotate)));
  }

  setPageTree(doc, result.map((r) => r.page));
  const removed = pages.filter((_, i) => !used.has(i)).map((p) => p.ref);
  if (removed.length > 0) {
    removeFormFieldsOutside(doc);
    // References from bookmarks or links to a removed page now resolve to
    // null, which readers treat as "no destination", and the page's content
    // becomes unreachable and is not written.
    for (const ref of removed) doc.context.delete(ref);
  }
  return savePdf(doc);
}

/** Pages inherit these from their parents in the page tree. */
const INHERITABLE = ["Resources", "MediaBox", "CropBox", "Rotate"];

function materializeInherited(leaf: PDFPageLeaf): void {
  for (const key of INHERITABLE) {
    const pdfKey = name(key);
    if (leaf.get(pdfKey)) continue;
    const value = leaf.getInheritableAttribute(pdfKey);
    if (value) leaf.set(pdfKey, value);
  }
}

/** Replaces the page tree with a single node holding `pages` in order. */
function setPageTree(doc: PDFDocument, pages: PDFPage[]): void {
  const rootRef = doc.catalog.get(name("Pages"));
  const root = doc.catalog.Pages();
  if (!(rootRef instanceof PDFRef)) throw new Error("Page tree root must be an indirect object");
  root.set(name("Kids"), doc.context.obj(pages.map((p) => p.ref)));
  root.set(name("Count"), PDFNumber.of(pages.length));
  for (const key of INHERITABLE) root.delete(name(key));
  for (const page of pages) page.node.setParent(rootRef);
  // pdf-lib caches the page list; it is rebuilt from the new tree.
  (doc as unknown as { pageCache?: { invalidate(): void } }).pageCache?.invalidate();
}

/**
 * A second instance of a page that shares its content and resources, so a
 * duplicated scan does not double the file size. Annotations are copied and
 * re-pointed at the copy; form widgets are not, since one field cannot sit
 * on two pages.
 */
function duplicatePage(doc: PDFDocument, page: PDFPage): PDFPage {
  const { context } = doc;
  const leaf = page.node.clone();
  for (const key of ["Contents", "Resources"]) {
    const value = leaf.get(name(key));
    if (value instanceof PDFArray || value instanceof PDFDict) leaf.set(name(key), value.clone());
  }
  leaf.delete(name("StructParents"));
  leaf.delete(name("Annots"));
  const ref = context.register(leaf);
  const annots = page.node.lookupMaybe(name("Annots"), PDFArray);
  if (annots) {
    const copies: PDFRef[] = [];
    for (let i = 0; i < annots.size(); i += 1) {
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) continue;
      const subtype = annot.get(name("Subtype"));
      if (subtype === name("Widget") || subtype === name("Popup")) continue;
      const copy = annot.clone();
      copy.set(name("P"), ref);
      copy.delete(name("Popup"));
      copy.delete(name("StructParent"));
      copies.push(context.register(copy));
    }
    if (copies.length > 0) leaf.set(name("Annots"), context.obj(copies));
  }
  return PDFPage.of(leaf, ref, doc);
}

/**
 * Drops form fields whose widgets are all on removed pages, so a deleted
 * page does not leave its filled-in values behind in the file.
 */
function removeFormFieldsOutside(doc: PDFDocument): void {
  const form = doc.catalog.lookupMaybe(name("AcroForm"), PDFDict);
  const fields = form?.lookupMaybe(name("Fields"), PDFArray);
  if (!form || !fields) return;
  const onPages = new Set<PDFRef>();
  for (const page of doc.getPages()) {
    const annots = page.node.lookupMaybe(name("Annots"), PDFArray);
    for (let i = 0; i < (annots?.size() ?? 0); i += 1) {
      const ref = annots!.get(i);
      if (ref instanceof PDFRef) onPages.add(ref);
    }
  }
  // Returns whether the field (or one of its descendants) is still shown.
  const keep = (ref: PDFRef, depth: number): boolean => {
    const field = doc.context.lookup(ref);
    if (!(field instanceof PDFDict) || depth > 32) return false;
    const kids = field.lookupMaybe(name("Kids"), PDFArray);
    if (!kids) return onPages.has(ref);
    const kept: PDFRef[] = [];
    for (let i = 0; i < kids.size(); i += 1) {
      const kid = kids.get(i);
      if (kid instanceof PDFRef && keep(kid, depth + 1)) kept.push(kid);
    }
    field.set(name("Kids"), doc.context.obj(kept));
    return kept.length > 0 || onPages.has(ref);
  };
  const keptFields: PDFRef[] = [];
  for (let i = 0; i < fields.size(); i += 1) {
    const ref = fields.get(i);
    if (ref instanceof PDFRef && keep(ref, 0)) keptFields.push(ref);
  }
  form.set(name("Fields"), doc.context.obj(keptFields));
}

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The smallest visible area a crop may leave, in points (about 1 cm). */
export const MIN_CROP = 28;

/**
 * Crops the given pages by margins measured as the user sees the page (in
 * points, after rotation). Both the crop box and the media box are set, so
 * every reader and printer shows the same area; the hidden content stays in
 * the file.
 */
export async function cropPdf(file: SourceFile, margins: Margins, pages?: number[]): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const targets = pages ? new Set(pages) : null;
  for (const [i, page] of doc.getPages().entries()) {
    if (targets && !targets.has(i)) continue;
    const view = pageView(page);
    const rect = {
      x: margins.left,
      y: margins.top,
      width: view.width - margins.left - margins.right,
      height: view.height - margins.top - margins.bottom,
    };
    if (rect.width < MIN_CROP || rect.height < MIN_CROP || rect.x < 0 || rect.y < 0) {
      throw new RangeError(`Margins leave too little of page ${i + 1}`);
    }
    const box = viewRectToUser(view, rect);
    page.setMediaBox(box.x, box.y, box.width, box.height);
    page.setCropBox(box.x, box.y, box.width, box.height);
    // These default to the crop box; old values could lie outside it.
    for (const key of ["TrimBox", "BleedBox", "ArtBox"]) page.node.delete(name(key));
  }
  return savePdf(doc);
}
