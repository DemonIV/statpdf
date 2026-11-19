import { zipSync, type Zippable } from "fflate";

// Packing several outputs into one download, and naming them.

export interface NamedFile {
  name: string;
  bytes: Uint8Array;
}

/** "Tez (son).PDF" → "Tez (son)". */
export function stripExtension(name: string): string {
  return name.replace(/\.[a-z0-9]{1,5}$/i, "");
}

/** Removes characters that Windows, macOS or ZIP tools reject, and keeps names short. */
export function safeFileName(name: string, fallback = "file"): string {
  const cleaned = name
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.]+$/g, "");
  const reserved = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(stripExtension(cleaned));
  const safe = reserved || !cleaned ? fallback : cleaned;
  if (safe.length <= 120) return safe;
  const ext = /\.[a-z0-9]{1,5}$/i.exec(safe)?.[0] ?? "";
  return safe.slice(0, 120 - ext.length) + ext;
}

/** Adds " (2)", " (3)" … before the extension until the name is new. */
export function uniqueName(name: string, used: Set<string>): string {
  const ext = /\.[a-z0-9]{1,5}$/i.exec(name)?.[0] ?? "";
  const base = name.slice(0, name.length - ext.length);
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n += 1) candidate = `${base} (${n})${ext}`;
  used.add(candidate.toLowerCase());
  return candidate;
}

/**
 * A ZIP of the files. PDFs and images are already compressed, so they are
 * stored as they are, which is fast and no larger.
 */
export function zipFiles(files: NamedFile[], level: 0 | 6 = 0): Uint8Array {
  const used = new Set<string>();
  const entries: Zippable = {};
  for (const file of files) {
    entries[uniqueName(safeFileName(file.name), used)] = [file.bytes, { level }];
  }
  return zipSync(entries);
}
