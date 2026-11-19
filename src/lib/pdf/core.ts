import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  concatTransformationMatrix,
  decodePDFRawStream,
  popGraphicsState,
  pushGraphicsState,
  type PDFContext,
  type PDFObject,
  type PDFPage,
} from "@cantoo/pdf-lib";

// Loading and saving shared by every PDF operation, and the geometry that
// maps what the user sees on screen to the page's own coordinate system.
// Everything here is pure: bytes in, document or bytes out, no DOM.

export type PdfErrorReason =
  /** The file needs a password and none was given. */
  | "encrypted"
  | "wrong-password"
  /** Certificate-based or vendor encryption: only the standard password handler is supported. */
  | "unsupported-encryption"
  | "invalid"
  | "empty";

export class PdfError extends Error {
  readonly reason: PdfErrorReason;

  constructor(reason: PdfErrorReason, options?: { cause?: unknown }) {
    super(`PDF error: ${reason}`, options);
    this.name = "PdfError";
    this.reason = reason;
  }
}

export interface LoadOptions {
  /** The open password (or the owner password) of an encrypted file. */
  password?: string;
}

const name = (value: string) => PDFName.of(value);

/**
 * Loads a PDF for editing. An encrypted file is decrypted with the password;
 * a file that only restricts printing or copying has an empty open password
 * and loads without one. Either way the returned document is no longer
 * encrypted, so saving it writes a plain copy.
 */
export async function loadPdf(bytes: Uint8Array, options: LoadOptions = {}): Promise<PDFDocument> {
  let raw: PDFDocument;
  try {
    raw = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch (cause) {
    throw new PdfError("invalid", { cause });
  }
  const doc = raw.isEncrypted ? await decrypt(bytes, raw, options.password) : raw;
  removeParserLeftovers(doc, raw);
  let pageCount: number;
  try {
    pageCount = doc.getPageCount();
  } catch (cause) {
    throw new PdfError("invalid", { cause });
  }
  if (pageCount === 0) throw new PdfError("empty");
  return doc;
}

/** True when the file asks for a password before it can be opened. */
export async function needsPassword(bytes: Uint8Array): Promise<boolean> {
  try {
    await loadPdf(bytes);
    return false;
  } catch (error) {
    if (error instanceof PdfError && error.reason === "encrypted") return true;
    throw error;
  }
}

async function decrypt(bytes: Uint8Array, raw: PDFDocument, password: string | undefined): Promise<PDFDocument> {
  const { context } = raw;
  const encrypt = context.lookup(context.trailerInfo.Encrypt);
  if (!(encrypt instanceof PDFDict) || encrypt.get(name("Filter")) !== name("Standard")) {
    throw new PdfError("unsupported-encryption");
  }
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { password: password ?? "", updateMetadata: false });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "";
    if (/password/i.test(message)) throw new PdfError(password ? "wrong-password" : "encrypted", { cause });
    if (/encrypt|crypt|key length/i.test(message)) throw new PdfError("unsupported-encryption", { cause });
    throw new PdfError("invalid", { cause });
  }
  repairDecrypted(doc, raw);
  return doc;
}

/**
 * Works around three gaps in pdf-lib's decrypting parser:
 *
 * - It also "decrypts" cross-reference streams, which are never encrypted,
 *   so the trailer loses /Info and /ID. They are restored from a plain parse.
 * - It keeps decrypted literal strings as raw bytes while pdf-lib treats a
 *   literal's value as escaped text, so a decrypted "(", ")" or "\" would be
 *   written back wrongly. Those strings become hex strings, which hold bytes
 *   verbatim. Strings inside object streams were never decrypted one by one
 *   and are left alone.
 * - The /Encrypt dictionary stays in the file as an orphan; it is removed.
 */
function repairDecrypted(doc: PDFDocument, raw: PDFDocument): void {
  const trailer = doc.context.trailerInfo;
  const rawTrailer = raw.context.trailerInfo;
  trailer.Info ??= rawTrailer.Info;
  trailer.ID ??= rawTrailer.ID;

  const packed = objectStreamMembers(doc.context);
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    if (!packed.has(ref.objectNumber)) hexifyStrings(object);
  }
  if (rawTrailer.Encrypt instanceof PDFRef) doc.context.delete(rawTrailer.Encrypt);
  delete trailer.Encrypt;
}

/** Object numbers stored inside object streams, read from each stream's header. */
function objectStreamMembers(context: PDFContext): Set<number> {
  const members = new Set<number>();
  for (const [, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.get(name("Type")) !== name("ObjStm")) continue;
    const count = object.dict.lookupMaybe(name("N"), PDFNumber)?.asNumber() ?? 0;
    const first = object.dict.lookupMaybe(name("First"), PDFNumber)?.asNumber() ?? 0;
    let data: Uint8Array;
    try {
      data = decodePDFRawStream(object).decode();
    } catch {
      continue;
    }
    const header = latin1(data.subarray(0, first)).trim().split(/\s+/).map(Number);
    for (let i = 0; i < count * 2 && i < header.length; i += 2) members.add(header[i]);
  }
  return members;
}

const toHex = (value: PDFString) =>
  PDFHexString.fromBytes(Uint8Array.from(value.asString(), (c) => c.charCodeAt(0) & 0xff));

function hexifyStrings(object: PDFObject): void {
  if (object instanceof PDFDict) {
    for (const [key, value] of object.entries()) {
      if (value instanceof PDFString) object.set(key, toHex(value));
      else hexifyStrings(value);
    }
  } else if (object instanceof PDFArray) {
    for (let i = 0; i < object.size(); i += 1) {
      const value = object.get(i);
      if (value instanceof PDFString) object.set(i, toHex(value));
      else hexifyStrings(value);
    }
  } else if (object instanceof PDFStream) {
    hexifyStrings(object.dict);
  }
}

/**
 * pdf-lib keeps the source file's cross-reference streams and linearization
 * dictionary as ordinary objects and would write them again. Both describe
 * the old file layout; a stale cross-reference stream can even make pdf-lib
 * itself read the new file as encrypted. They are dropped.
 */
function removeParserLeftovers(doc: PDFDocument, raw: PDFDocument): void {
  for (const [ref, object] of raw.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFStream ? object.dict : object instanceof PDFDict ? object : null;
    if (!dict) continue;
    if (dict.get(name("Type")) === name("XRef") || dict.has(name("Linearized"))) doc.context.delete(ref);
  }
}

/**
 * Deletes every object that can no longer be reached from the trailer:
 * pages that were removed, their content and resources, and old revisions
 * left by incremental updates. Run it right before saving.
 */
export function pruneUnreachable(doc: PDFDocument): number {
  const { context } = doc;
  const reachable = new Set<PDFRef>();
  const stack: PDFObject[] = [];
  const { Root, Info, Encrypt } = context.trailerInfo;
  for (const root of [Root, Info, Encrypt]) if (root) stack.push(root);
  while (stack.length > 0) {
    const object = stack.pop()!;
    if (object instanceof PDFRef) {
      if (reachable.has(object)) continue;
      reachable.add(object);
      const target = context.lookup(object);
      if (target) stack.push(target);
    } else if (object instanceof PDFDict) {
      for (const [, value] of object.entries()) stack.push(value);
    } else if (object instanceof PDFArray) {
      for (let i = 0; i < object.size(); i += 1) stack.push(object.get(i));
    } else if (object instanceof PDFStream) {
      stack.push(object.dict);
    }
  }
  let removed = 0;
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reachable.has(ref)) {
      context.delete(ref);
      removed += 1;
    }
  }
  return removed;
}

export interface SaveOptions {
  /** Record the modification date (default). Off when metadata is being cleared. */
  touch?: boolean;
  /** Pack objects into object streams; by default pdf-lib decides from the PDF version. */
  objectStreams?: boolean;
}

export async function savePdf(doc: PDFDocument, options: SaveOptions = {}): Promise<Uint8Array> {
  if (options.touch ?? true) doc.setModificationDate(new Date());
  pruneUnreachable(doc);
  return doc.save({
    addDefaultPage: false,
    // Regenerating form field appearances needs a font for every value and
    // fails on Turkish text with the standard fonts; the fields are untouched.
    updateFieldAppearances: false,
    ...(options.objectStreams === undefined ? {} : { useObjectStreams: options.objectStreams }),
  });
}

/** Copies pages from `src` into `dest`, keeping annotations linked to their own page. */
export async function copyPages(dest: PDFDocument, src: PDFDocument, indices: number[]): Promise<PDFPage[]> {
  // pdf-lib follows an annotation's /P back to the source page and copies
  // that page a second time as an orphan. Drop /P before copying and point
  // it at the new page afterwards.
  const pages = src.getPages();
  for (const index of new Set(indices)) {
    for (const annot of annotations(pages[index])) annot.delete(name("P"));
  }
  const copied = await dest.copyPages(src, indices);
  for (const page of copied) {
    for (const annot of annotations(page)) annot.set(name("P"), page.ref);
  }
  return copied;
}

function annotations(page: PDFPage): PDFDict[] {
  const annots = page.node.lookupMaybe(name("Annots"), PDFArray);
  if (!annots) return [];
  const out: PDFDict[] = [];
  for (let i = 0; i < annots.size(); i += 1) {
    const annot = annots.lookup(i);
    if (annot instanceof PDFDict) out.push(annot);
  }
  return out;
}

/** The document information dictionary, created when the file has none. */
export function infoDict(doc: PDFDocument): PDFDict {
  const { context } = doc;
  const existing = context.lookup(context.trailerInfo.Info);
  if (existing instanceof PDFDict) return existing;
  const dict = context.obj({});
  context.trailerInfo.Info = context.register(dict);
  return dict;
}

// ── Geometry ─────────────────────────────────────────────────────────────
//
// "View" coordinates are what the user sees: points, origin at the top left
// of the visible page, y pointing down, after the page's /Rotate is applied.
// The page's own user space has its origin at the bottom left and y up.

export type Rotation = 0 | 90 | 180 | 270;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageView {
  /** The visible area in user space: the crop box, clipped to the media box. */
  box: Box;
  rotation: Rotation;
  /** Size as displayed, in points. */
  width: number;
  height: number;
}

/** [a b c d e f] maps (x, y) to (a·x + c·y + e, b·x + d·y + f), as the PDF `cm` operator does. */
export type Matrix = [number, number, number, number, number, number];

export const normalizeRotation = (angle: number): Rotation => {
  const quarter = Math.round(angle / 90);
  return ((((quarter % 4) + 4) % 4) * 90) as Rotation;
};

export function visibleBox(page: PDFPage): Box {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  const x0 = Math.max(Math.min(media.x, media.x + media.width), Math.min(crop.x, crop.x + crop.width));
  const y0 = Math.max(Math.min(media.y, media.y + media.height), Math.min(crop.y, crop.y + crop.height));
  const x1 = Math.min(Math.max(media.x, media.x + media.width), Math.max(crop.x, crop.x + crop.width));
  const y1 = Math.min(Math.max(media.y, media.y + media.height), Math.max(crop.y, crop.y + crop.height));
  // A crop box outside the media box is invalid; fall back to the media box.
  if (x1 - x0 < 1 || y1 - y0 < 1) {
    return { x: Math.min(media.x, media.x + media.width), y: Math.min(media.y, media.y + media.height), width: Math.abs(media.width), height: Math.abs(media.height) };
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export function pageView(page: PDFPage): PageView {
  const box = visibleBox(page);
  const rotation = normalizeRotation(page.getRotation().angle);
  const turned = rotation === 90 || rotation === 270;
  return { box, rotation, width: turned ? box.height : box.width, height: turned ? box.width : box.height };
}

/** The matrix taking view coordinates to user space. */
export function viewMatrix({ box, rotation }: PageView): Matrix {
  const x0 = box.x;
  const y0 = box.y;
  const x1 = box.x + box.width;
  const y1 = box.y + box.height;
  switch (rotation) {
    case 0:
      return [1, 0, 0, -1, x0, y1];
    case 90:
      return [0, 1, 1, 0, x0, y0];
    case 180:
      return [-1, 0, 0, 1, x1, y0];
    case 270:
      return [0, -1, -1, 0, x1, y1];
  }
}

/** m ∘ n: the transform that applies n first, then m. */
export function compose(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

export function applyMatrix(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** View point → user space. */
export function viewToUser(view: PageView, x: number, y: number): [number, number] {
  return applyMatrix(viewMatrix(view), x, y);
}

/**
 * A local frame for drawing one item upright on screen: origin at view
 * point (x, y), y pointing up, turned `angle` degrees counter-clockwise as
 * seen. pdf-lib's draw calls then work in this frame with no rotation.
 */
export function itemMatrix(view: PageView, x: number, y: number, angle = 0): Matrix {
  const t = (angle * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  // In view space y points down, so a counter-clockwise turn as seen is
  // (cos, −sin; sin, cos) after the flip.
  const local: Matrix = [cos, -sin, sin, cos, x, y];
  return compose(viewMatrix(view), compose(local, [1, 0, 0, -1, 0, 0]));
}

/** Runs `draw` with the page's coordinates replaced by `matrix`. */
export function drawInFrame(page: PDFPage, matrix: Matrix, draw: () => void): void {
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix));
  draw();
  page.pushOperators(popGraphicsState());
}

/** A view-space rectangle as a user-space box (for crop boxes and links). */
export function viewRectToUser(view: PageView, rect: Box): Box {
  const [ax, ay] = viewToUser(view, rect.x, rect.y);
  const [bx, by] = viewToUser(view, rect.x + rect.width, rect.y + rect.height);
  return { x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(bx - ax), height: Math.abs(by - ay) };
}

// ── Units and colours ────────────────────────────────────────────────────

export const MM = 72 / 25.4;
export const mmToPt = (mm: number) => mm * MM;
export const ptToMm = (pt: number) => pt / MM;

export const PAPER = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;

/** "#rrggbb" (or "#rgb") → components in 0…1. */
export function hexColor(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0;
  return { r: ((n >> 16) & 0xff) / 255, g: ((n >> 8) & 0xff) / 255, b: (n & 0xff) / 255 };
}

export function latin1(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return out;
}

/** A copy whose buffer is exactly its bytes, as pdf.js and Blob want. */
export const ownBytes = (bytes: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(bytes);
