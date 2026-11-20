// CMaps: how a font's string bytes split into character codes
// (codespace ranges), what each code means in Unicode (ToUnicode), and
// which CID it selects (for widths of composite fonts).

export interface CodespaceRange {
  length: number;
  low: number[];
  high: number[];
}

export interface CMap {
  codespace: CodespaceRange[];
  /** Code (as a number) → Unicode text, per code length in bytes. */
  unicode: Map<number, string>[];
  /** Code → CID, per code length. */
  cid: Map<number, number>[];
  /** Name of a predefined CMap this one builds on (usecmap). */
  uses: string | null;
}

type CMapToken = { kind: "hex"; bytes: number[] } | { kind: "name" | "word"; value: string } | { kind: "number"; value: number } | { kind: "open" | "close" };

function tokenize(text: string): CMapToken[] {
  const tokens: CMapToken[] = [];
  const re = /<([0-9a-fA-F\s]*)>|\/([^\s/<>[\]()%]*)|\[|\]|%[^\n\r]*|\(([^)]*)\)|([^\s/<>[\]()%]+)/g;
  for (const m of text.matchAll(re)) {
    if (m[0].startsWith("%")) continue;
    if (m[1] !== undefined) {
      const hex = m[1].replace(/\s+/g, "");
      const bytes: number[] = [];
      for (let i = 0; i < hex.length; i += 2) bytes.push(parseInt(hex.slice(i, i + 2).padEnd(2, "0"), 16));
      tokens.push({ kind: "hex", bytes });
    } else if (m[2] !== undefined) tokens.push({ kind: "name", value: m[2] });
    else if (m[0] === "[") tokens.push({ kind: "open" });
    else if (m[0] === "]") tokens.push({ kind: "close" });
    else if (m[4] !== undefined) {
      const n = Number(m[4]);
      tokens.push(Number.isNaN(n) ? { kind: "word", value: m[4] } : { kind: "number", value: n });
    }
  }
  return tokens;
}

const toNumber = (bytes: number[]) => bytes.reduce((n, b) => n * 256 + b, 0);

/** UTF-16BE bytes → string (surrogate pairs and ligatures such as "ff" included). */
function utf16(bytes: number[]): string {
  let out = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
  if (bytes.length % 2 === 1) out += String.fromCharCode(bytes[bytes.length - 1]);
  return out;
}

/** The next code point of a destination range: the last UTF-16 unit counts up. */
function incrementUtf16(bytes: number[], by: number): number[] {
  const out = bytes.slice();
  let carry = by;
  for (let i = out.length - 1; i >= 0 && carry > 0; i -= 1) {
    const sum = out[i] + carry;
    out[i] = sum & 0xff;
    carry = sum >> 8;
  }
  return out;
}

export function parseCMap(text: string): CMap {
  const tokens = tokenize(text);
  const cmap: CMap = { codespace: [], unicode: [], cid: [], uses: null };
  const unicodeFor = (length: number) => (cmap.unicode[length] ??= new Map());
  const cidFor = (length: number) => (cmap.cid[length] ??= new Map());
  let i = 0;
  const hexAt = (k: number) => (tokens[k]?.kind === "hex" ? (tokens[k] as { bytes: number[] }).bytes : null);

  while (i < tokens.length) {
    const t = tokens[i];
    if (t.kind === "name" && tokens[i + 1]?.kind === "word" && (tokens[i + 1] as { value: string }).value === "usecmap") {
      cmap.uses = t.value;
      i += 2;
      continue;
    }
    if (t.kind !== "word") {
      i += 1;
      continue;
    }
    switch (t.value) {
      case "begincodespacerange":
        i += 1;
        while (hexAt(i) && hexAt(i + 1)) {
          const low = hexAt(i)!;
          const high = hexAt(i + 1)!;
          cmap.codespace.push({ length: low.length, low, high });
          i += 2;
        }
        break;
      case "beginbfchar":
        i += 1;
        while (hexAt(i)) {
          const src = hexAt(i)!;
          const dst = tokens[i + 1];
          if (dst?.kind === "hex") unicodeFor(src.length).set(toNumber(src), utf16(dst.bytes));
          i += 2;
        }
        break;
      case "beginbfrange":
        i += 1;
        while (hexAt(i) && hexAt(i + 1)) {
          const low = hexAt(i)!;
          const high = toNumber(hexAt(i + 1)!);
          const first = toNumber(low);
          const dst = tokens[i + 2];
          const map = unicodeFor(low.length);
          if (dst?.kind === "hex") {
            for (let code = first; code <= high && code - first < 65536; code += 1) map.set(code, utf16(incrementUtf16(dst.bytes, code - first)));
            i += 3;
          } else if (dst?.kind === "open") {
            let k = i + 3;
            let code = first;
            while (tokens[k] && tokens[k].kind !== "close") {
              const item = tokens[k];
              if (item.kind === "hex") map.set(code, utf16(item.bytes));
              code += 1;
              k += 1;
            }
            i = k + 1;
          } else {
            i += 3;
          }
        }
        break;
      case "begincidchar":
        i += 1;
        while (hexAt(i) && tokens[i + 1]?.kind === "number") {
          const src = hexAt(i)!;
          cidFor(src.length).set(toNumber(src), (tokens[i + 1] as { value: number }).value);
          i += 2;
        }
        break;
      case "begincidrange":
        i += 1;
        while (hexAt(i) && hexAt(i + 1) && tokens[i + 2]?.kind === "number") {
          const low = hexAt(i)!;
          const first = toNumber(low);
          const last = toNumber(hexAt(i + 1)!);
          const cid = (tokens[i + 2] as { value: number }).value;
          const map = cidFor(low.length);
          for (let code = first; code <= last && code - first < 65536; code += 1) map.set(code, cid + code - first);
          i += 3;
        }
        break;
      default:
        i += 1;
    }
  }
  return cmap;
}

/** The two-byte identity mapping used by most composite fonts (Identity-H/V). */
export const IDENTITY_CODESPACE: CodespaceRange[] = [{ length: 2, low: [0, 0], high: [0xff, 0xff] }];

/** Splits string bytes into codes by codespace ranges; bytes matching no range are read singly. */
export function splitCodes(bytes: Uint8Array, codespace: CodespaceRange[]): { code: number; length: number; offset: number }[] {
  const out: { code: number; length: number; offset: number }[] = [];
  const lengths = [...new Set(codespace.map((r) => r.length))].sort((a, b) => a - b);
  let i = 0;
  while (i < bytes.length) {
    let matched = 0;
    for (const length of lengths) {
      if (i + length > bytes.length) break;
      const hit = codespace.some((r) => {
        if (r.length !== length) return false;
        for (let k = 0; k < length; k += 1) {
          if (bytes[i + k] < r.low[k] || bytes[i + k] > r.high[k]) return false;
        }
        return true;
      });
      if (hit) {
        matched = length;
        break;
      }
    }
    const length = matched || Math.min(lengths[0] ?? 1, bytes.length - i);
    let code = 0;
    for (let k = 0; k < length; k += 1) code = code * 256 + bytes[i + k];
    out.push({ code, length, offset: i });
    i += length;
  }
  return out;
}
