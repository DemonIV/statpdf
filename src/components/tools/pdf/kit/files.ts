import { PdfError } from "@/lib/pdf/errors";
import { readImageInfo } from "@/lib/pdf/image-info";
import { MAX_CANVAS_PIXELS, canvasToBytes, releaseCanvas } from "@/lib/pdf/render";
import type { PdfLabels } from "./labels";

// Reading chosen files: telling PDFs and images apart by their bytes (not
// by name), and turning images that PDF cannot hold, such as WebP, into
// JPEG or PNG.

export type FileKind = "pdf" | "jpg" | "png" | "webp" | "gif" | "bmp" | "avif" | "heic";

export function sniff(bytes: Uint8Array): FileKind | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  // A PDF header may follow some junk, within the first kilobyte.
  const head = String.fromCharCode(...bytes.subarray(0, Math.min(bytes.length, 1024)));
  if (head.includes("%PDF-")) return "pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(0, 4) === "GIF8") return "gif";
  if (ascii(0, 2) === "BM") return "bmp";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif" || brand === "avis") return "avif";
    if (/^hei|^mif1|^msf1|^hev/.test(brand)) return "heic";
  }
  return null;
}

export async function readFile(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

/**
 * JPEG and PNG pass through untouched. Other formats are decoded by the
 * browser and re-encoded: PNG when the picture has transparency, JPEG
 * (high quality) when it does not.
 */
export async function toEmbeddableImage(bytes: Uint8Array, kind: FileKind): Promise<Uint8Array> {
  if ((kind === "jpg" || kind === "png") && readImageInfo(bytes)) return bytes;
  const bitmap = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]));
  try {
    const shrink = Math.min(1, Math.sqrt(MAX_CANVAS_PIXELS / (bitmap.width * bitmap.height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * shrink));
    canvas.height = Math.max(1, Math.round(bitmap.height * shrink));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const transparent = hasTransparency(context, canvas.width, canvas.height);
    const out = await canvasToBytes(canvas, transparent ? "image/png" : "image/jpeg", 0.92);
    releaseCanvas(canvas);
    return out;
  } finally {
    bitmap.close();
  }
}

function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = context.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

/** A message for the user; the details go to the console for debugging. */
export function errorMessage(error: unknown, labels: PdfLabels): string {
  if (error instanceof PdfError) {
    switch (error.reason) {
      case "invalid":
        return labels.errorInvalid;
      case "empty":
        return labels.errorEmpty;
      case "encrypted":
        return labels.errorEncrypted;
      case "wrong-password":
        return labels.passwordWrong;
      case "unsupported-encryption":
        return labels.errorUnsupported;
    }
  }
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (/allocation failed|invalid array length|out of memory|QuotaExceeded/i.test(text)) return labels.errorMemory;
  console.error(error);
  return labels.errorGeneric;
}

/** "Tez (son).pdf" → "Tez (son)". */
export function baseName(name: string): string {
  return name.replace(/\.[a-z0-9]{1,5}$/i, "").trim() || "document";
}

/** "rapor.pdf" + "birlestirildi" → "rapor-birlestirildi.pdf". */
export function outputName(source: string, suffix: string, extension: string): string {
  return `${baseName(source)}-${suffix}.${extension}`;
}
