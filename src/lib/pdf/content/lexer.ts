// A content stream lexer that remembers where every operation starts and
// ends in the bytes. Text editing rewrites only the operations it changes
// and copies everything else verbatim, so drawings, inline images and
// marked content come through untouched.

export interface PdfName {
  kind: "name";
  value: string;
}

export interface PdfString {
  kind: "string";
  bytes: Uint8Array;
}

export type Operand = number | boolean | null | PdfName | PdfString | Operand[] | { [key: string]: Operand };

export interface Operation {
  op: string;
  operands: Operand[];
  /** Byte offset of the first operand (or of the operator when there is none). */
  start: number;
  /** Byte offset just past the operator. */
  end: number;
}

const WHITESPACE = new Uint8Array(256);
for (const c of [0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20]) WHITESPACE[c] = 1;
const DELIMITER = new Uint8Array(256);
for (const c of "()<>[]{}/%") DELIMITER[c.charCodeAt(0)] = 1;

const isRegular = (c: number) => !WHITESPACE[c] && !DELIMITER[c];
const hexValue = (c: number) => (c >= 0x30 && c <= 0x39 ? c - 0x30 : c >= 0x41 && c <= 0x46 ? c - 55 : c >= 0x61 && c <= 0x66 ? c - 87 : -1);

export const isName = (value: Operand | undefined): value is PdfName => typeof value === "object" && value !== null && !Array.isArray(value) && (value as PdfName).kind === "name";
export const isString = (value: Operand | undefined): value is PdfString => typeof value === "object" && value !== null && !Array.isArray(value) && (value as PdfString).kind === "string";

type Token =
  | { type: "value"; value: Operand; start: number }
  | { type: "keyword"; value: string; start: number; end: number }
  | { type: "open-array" | "close-array" | "open-dict" | "close-dict"; start: number }
  | { type: "end" };

class Lexer {
  pos = 0;

  constructor(private readonly bytes: Uint8Array) {}

  private skipWhitespace(): void {
    const { bytes } = this;
    while (this.pos < bytes.length) {
      const c = bytes[this.pos];
      if (WHITESPACE[c]) {
        this.pos += 1;
      } else if (c === 0x25) {
        // A comment runs to the end of the line.
        while (this.pos < bytes.length && bytes[this.pos] !== 0x0a && bytes[this.pos] !== 0x0d) this.pos += 1;
      } else {
        return;
      }
    }
  }

  next(): Token {
    this.skipWhitespace();
    const { bytes } = this;
    const start = this.pos;
    if (start >= bytes.length) return { type: "end" };
    const c = bytes[start];
    if (c === 0x28) return { type: "value", value: this.literalString(), start };
    if (c === 0x3c) {
      if (bytes[start + 1] === 0x3c) {
        this.pos += 2;
        return { type: "open-dict", start };
      }
      return { type: "value", value: this.hexString(), start };
    }
    if (c === 0x3e) {
      this.pos += bytes[start + 1] === 0x3e ? 2 : 1;
      return { type: "close-dict", start };
    }
    if (c === 0x5b) {
      this.pos += 1;
      return { type: "open-array", start };
    }
    if (c === 0x5d) {
      this.pos += 1;
      return { type: "close-array", start };
    }
    if (c === 0x2f) return { type: "value", value: this.name(), start };
    if (c === 0x7b || c === 0x7d || c === 0x29) {
      // Braces belong to PostScript functions, a stray ")" to broken files: skip them.
      this.pos += 1;
      return this.next();
    }
    let end = start;
    while (end < bytes.length && isRegular(bytes[end])) end += 1;
    this.pos = end;
    const word = latin1(bytes, start, end);
    const number = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(word) ? Number(word) : NaN;
    if (!Number.isNaN(number)) return { type: "value", value: number, start };
    if (word === "true" || word === "false") return { type: "value", value: word === "true", start };
    if (word === "null") return { type: "value", value: null, start };
    return { type: "keyword", value: word, start, end };
  }

  private name(): PdfName {
    const { bytes } = this;
    this.pos += 1;
    const out: number[] = [];
    while (this.pos < bytes.length && isRegular(bytes[this.pos])) {
      const c = bytes[this.pos];
      if (c === 0x23 && hexValue(bytes[this.pos + 1]) >= 0 && hexValue(bytes[this.pos + 2]) >= 0) {
        out.push(hexValue(bytes[this.pos + 1]) * 16 + hexValue(bytes[this.pos + 2]));
        this.pos += 3;
      } else {
        out.push(c);
        this.pos += 1;
      }
    }
    return { kind: "name", value: String.fromCharCode(...out) };
  }

  private hexString(): PdfString {
    const { bytes } = this;
    this.pos += 1;
    const out: number[] = [];
    let high = -1;
    while (this.pos < bytes.length && bytes[this.pos] !== 0x3e) {
      const v = hexValue(bytes[this.pos]);
      this.pos += 1;
      if (v < 0) continue;
      if (high < 0) high = v;
      else {
        out.push(high * 16 + v);
        high = -1;
      }
    }
    if (high >= 0) out.push(high * 16);
    this.pos += 1;
    return { kind: "string", bytes: Uint8Array.from(out) };
  }

  private literalString(): PdfString {
    const { bytes } = this;
    this.pos += 1;
    const out: number[] = [];
    let depth = 1;
    while (this.pos < bytes.length) {
      const c = bytes[this.pos];
      this.pos += 1;
      if (c === 0x5c) {
        const n = bytes[this.pos];
        this.pos += 1;
        switch (n) {
          case 0x6e:
            out.push(0x0a);
            break;
          case 0x72:
            out.push(0x0d);
            break;
          case 0x74:
            out.push(0x09);
            break;
          case 0x62:
            out.push(0x08);
            break;
          case 0x66:
            out.push(0x0c);
            break;
          case 0x0d:
            // A backslash before a line break continues the string.
            if (bytes[this.pos] === 0x0a) this.pos += 1;
            break;
          case 0x0a:
            break;
          default:
            if (n >= 0x30 && n <= 0x37) {
              let value = n - 0x30;
              for (let i = 0; i < 2 && bytes[this.pos] >= 0x30 && bytes[this.pos] <= 0x37; i += 1) {
                value = value * 8 + (bytes[this.pos] - 0x30);
                this.pos += 1;
              }
              out.push(value & 0xff);
            } else if (n !== undefined) {
              out.push(n);
            }
        }
      } else if (c === 0x28) {
        depth += 1;
        out.push(c);
      } else if (c === 0x29) {
        depth -= 1;
        if (depth === 0) break;
        out.push(c);
      } else if (c === 0x0d) {
        // An unescaped line break is read as a single newline.
        if (bytes[this.pos] === 0x0a) this.pos += 1;
        out.push(0x0a);
      } else {
        out.push(c);
      }
    }
    return { kind: "string", bytes: Uint8Array.from(out) };
  }

  /** Skips the binary data of an inline image (after ID) and returns where EI ends. */
  skipInlineImage(): number {
    const { bytes } = this;
    // One whitespace byte follows ID; then the data, then EI between whitespace.
    let i = this.pos + 1;
    while (i < bytes.length - 1) {
      if (
        bytes[i] === 0x45 &&
        bytes[i + 1] === 0x49 &&
        WHITESPACE[bytes[i - 1]] &&
        (i + 2 >= bytes.length || WHITESPACE[bytes[i + 2]] || DELIMITER[bytes[i + 2]])
      ) {
        this.pos = i + 2;
        return this.pos;
      }
      i += 1;
    }
    this.pos = bytes.length;
    return this.pos;
  }
}

export function latin1(bytes: Uint8Array, start = 0, end = bytes.length): string {
  let out = "";
  for (let i = start; i < end; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, Math.min(end, i + 0x8000)));
  return out;
}

/** Splits a content stream into operations with their operands and byte ranges. */
export function parseContent(bytes: Uint8Array): Operation[] {
  const lexer = new Lexer(bytes);
  const ops: Operation[] = [];
  // Operands of the operation being read, and the containers being filled.
  let operands: Operand[] = [];
  let firstStart = -1;
  const stack: (Operand[] | { dict: Record<string, Operand>; key: string | null })[] = [];

  const push = (value: Operand, start: number) => {
    const top = stack[stack.length - 1];
    if (!top) {
      if (firstStart < 0) firstStart = start;
      operands.push(value);
    } else if (Array.isArray(top)) {
      top.push(value);
    } else if (top.key === null) {
      top.key = isName(value) ? value.value : String(value);
    } else {
      top.dict[top.key] = value;
      top.key = null;
    }
  };

  for (;;) {
    const token = lexer.next();
    if (token.type === "end") break;
    switch (token.type) {
      case "value":
        push(token.value, token.start);
        break;
      case "open-array":
        if (stack.length === 0 && firstStart < 0) firstStart = token.start;
        stack.push([]);
        break;
      case "open-dict":
        if (stack.length === 0 && firstStart < 0) firstStart = token.start;
        stack.push({ dict: {}, key: null });
        break;
      case "close-array": {
        const top = stack.pop();
        if (Array.isArray(top)) push(top, token.start);
        break;
      }
      case "close-dict": {
        const top = stack.pop();
        if (top && !Array.isArray(top)) push(top.dict, token.start);
        break;
      }
      case "keyword": {
        // A keyword inside an array or dictionary is malformed; drop the containers.
        stack.length = 0;
        const start = firstStart >= 0 ? firstStart : token.start;
        if (token.value === "BI") {
          // Inline image: BI <key value…> ID <data> EI is kept as one operation.
          for (;;) {
            const t = lexer.next();
            if (t.type === "end") break;
            if (t.type === "keyword" && t.value === "ID") {
              const end = lexer.skipInlineImage();
              ops.push({ op: "BI", operands: [], start, end });
              break;
            }
          }
        } else {
          ops.push({ op: token.value, operands, start, end: token.end });
        }
        operands = [];
        firstStart = -1;
        break;
      }
    }
  }
  return ops;
}

// ── Writing operands back ────────────────────────────────────────────────

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const fixed = Math.abs(n) < 1e-6 ? "0" : n.toFixed(4).replace(/\.?0+$/, "");
  return fixed === "-0" ? "0" : fixed;
}

export function formatOperand(value: Operand): string {
  if (typeof value === "number") return formatNumber(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value === null) return "null";
  if (Array.isArray(value)) return `[${value.map(formatOperand).join(" ")}]`;
  if (isName(value)) return `/${value.value.replace(/[^!-~]|[#()<>[\]{}/%]/g, (c) => `#${c.charCodeAt(0).toString(16).padStart(2, "0")}`)}`;
  if (isString(value)) return `<${hex(value.bytes)}>`;
  return `<<${Object.entries(value)
    .map(([k, v]) => `${formatOperand({ kind: "name", value: k })} ${formatOperand(v)}`)
    .join(" ")}>>`;
}
