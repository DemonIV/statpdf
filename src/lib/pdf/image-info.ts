// Reading size, EXIF orientation and resolution from JPEG and PNG headers.
// No dependencies, so the upload code can use it without loading pdf-lib.

export type ImageFormat = "jpg" | "png";

export interface ImageInfo {
  format: ImageFormat;
  /** Stored pixel size, before orientation. */
  width: number;
  height: number;
  /** EXIF orientation, 1…8 (1 = as stored). */
  orientation: number;
  /** Resolution recorded in the file (JFIF density or PNG pHYs), if any. */
  dpi: number | null;
}

/** Reads size, orientation and resolution from a JPEG or PNG header. Null for anything else. */
export function readImageInfo(bytes: Uint8Array): ImageInfo | null {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return readPng(bytes);
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) return readJpeg(bytes);
  return null;
}

function readPng(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  let dpi: number | null = null;
  for (let at = 8; at + 12 <= bytes.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    if (type === "pHYs" && length >= 9 && bytes[at + 16] === 1) {
      dpi = view.getUint32(at + 8) * 0.0254;
    }
    if (type === "IDAT" || type === "IEND") break;
    at += 12 + length;
  }
  if (!width || !height) return null;
  return { format: "png", width, height, orientation: 1, dpi: plausibleDpi(dpi) };
}

function readJpeg(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0;
  let height = 0;
  let orientation = 1;
  let dpi: number | null = null;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) {
      at += 1;
      continue;
    }
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2;
      continue;
    }
    const length = view.getUint16(at + 2);
    const start = at + 4;
    if (marker === 0xe0 && ascii(bytes, start, 5) === "JFIF\0" && start + 12 <= bytes.length) {
      const units = bytes[start + 7];
      const density = view.getUint16(start + 8);
      if (units === 1) dpi = density;
      else if (units === 2) dpi = density * 2.54;
    } else if (marker === 0xe1 && ascii(bytes, start, 6) === "Exif\0\0") {
      orientation = exifOrientation(view, start + 6, start + length - 2) ?? orientation;
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      height = view.getUint16(start + 1);
      width = view.getUint16(start + 3);
    }
    at += 2 + length;
  }
  if (!width || !height) return null;
  return { format: "jpg", width, height, orientation, dpi: plausibleDpi(dpi) };
}

function ascii(bytes: Uint8Array, at: number, n: number): string {
  return String.fromCharCode(...bytes.subarray(at, at + n));
}

function exifOrientation(view: DataView, tiff: number, end: number): number | null {
  if (tiff + 8 > end || end > view.byteLength) return null;
  const order = view.getUint16(tiff);
  const little = order === 0x4949;
  if (!little && order !== 0x4d4d) return null;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) return null;
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

/** PNG stores pixels per metre, so 150 dpi comes back as 150.01: snap to whole numbers. */
const plausibleDpi = (dpi: number | null) => {
  if (!dpi || dpi < 50 || dpi > 2400) return null;
  return Math.abs(dpi - Math.round(dpi)) < 0.1 ? Math.round(dpi) : dpi;
};

/** Size as displayed: orientations 5–8 turn the image a quarter. */
export function displaySize(info: Pick<ImageInfo, "width" | "height" | "orientation">): { width: number; height: number } {
  return info.orientation >= 5 ? { width: info.height, height: info.width } : { width: info.width, height: info.height };
}
