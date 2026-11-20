import { PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFStream, decodePDFRawStream, type PDFObject } from "@cantoo/pdf-lib";
import { Font as StandardFont, type IFontNames } from "@cantoo/pdf-lib/standard-fonts";
import { IDENTITY_CODESPACE, parseCMap, splitCodes, type CMap, type CodespaceRange } from "./cmap";
import { encodingNames, glyphToUnicode, type BaseEncoding } from "./glyphs";
import { latin1 } from "./lexer";

// What text editing needs to know about a font: how its strings split into
// character codes, what each code says in Unicode, how wide it is, and
// which codes can be written back. Fonts are often subsets holding only
// the glyphs a document used, so a code is offered for new text only when
// the file shows the glyph exists.

const N = (name: string) => PDFName.of(name);

export const nameOf = (value: PDFObject | undefined): string | null => (value instanceof PDFName ? value.decodeText() : null);
export const numberOf = (value: PDFObject | undefined): number | null => (value instanceof PDFNumber ? value.asNumber() : null);

/** A stream's decoded bytes, or null when its filters are not supported. */
export function streamBytes(stream: PDFStream): Uint8Array | null {
  try {
    if (stream instanceof PDFRawStream) return decodePDFRawStream(stream).decode();
    const own = stream as unknown as { getUnencodedContents?: () => Uint8Array; getContents: () => Uint8Array };
    return own.getUnencodedContents ? own.getUnencodedContents() : own.getContents();
  } catch {
    return null;
  }
}

export interface Glyph {
  code: number;
  /** Where the code's bytes sit in the string. */
  offset: number;
  length: number;
  /** The text the glyph stands for; "" when the font does not say. */
  unicode: string;
  /** Advance per unit of font size. */
  width: number;
  /** A one-byte code 32, the only code word spacing applies to. */
  wordSpace: boolean;
}

/** A character of new text written with the font's own code. */
export interface CodedChar {
  bytes: Uint8Array;
  width: number;
  wordSpace: boolean;
}

export type FamilyGuess = "sans" | "serif" | "mono";

const SUBSET = /^[A-Z]{6}\+/;

function standardFontName(name: string): IFontNames | null {
  const lower = name.replace(/[\s_]+/g, "").toLowerCase();
  const bold = /bold|black|heavy|semibold|demi/.test(lower);
  const italic = /italic|oblique/.test(lower);
  if (/^symbol/.test(lower)) return "Symbol";
  if (/^(zapf)?dingbats/.test(lower)) return "ZapfDingbats";
  if (/^times/.test(lower)) return bold && italic ? "Times-BoldItalic" : bold ? "Times-Bold" : italic ? "Times-Italic" : "Times-Roman";
  const family = /^(helvetica|arial)/.test(lower) ? "Helvetica" : /^courier/.test(lower) ? "Courier" : null;
  if (!family) return null;
  return `${family}${bold && italic ? "-BoldOblique" : bold ? "-Bold" : italic ? "-Oblique" : ""}` as IFontNames;
}

const standardFonts = new Map<IFontNames, StandardFont>();
function standardFont(name: IFontNames): StandardFont {
  let font = standardFonts.get(name);
  if (!font) {
    font = StandardFont.load(name);
    standardFonts.set(name, font);
  }
  return font;
}

function asBaseEncoding(name: string | null): BaseEncoding | null {
  return name === "WinAnsiEncoding" || name === "StandardEncoding" || name === "MacRomanEncoding" ? name : null;
}

/** The encoding written inside an embedded Type 1 font program ("dup 65 /A put"). */
function type1Encoding(descriptor: PDFDict | undefined): string[] | null {
  const file = descriptor?.lookup(N("FontFile"));
  if (!(file instanceof PDFStream)) return null;
  const bytes = streamBytes(file);
  if (!bytes) return null;
  const clear = numberOf(file.dict.lookup(N("Length1"))) ?? bytes.length;
  const text = latin1(bytes, 0, Math.min(bytes.length, clear, 65536));
  if (/\/Encoding\s+StandardEncoding\s+def/.test(text)) return encodingNames("StandardEncoding");
  const names: string[] = new Array(256).fill("");
  let found = false;
  for (const m of text.matchAll(/dup\s+(\d+)\s*\/([^\s/[\]{}()<>]+)\s+put/g)) {
    const code = Number(m[1]);
    if (code < 256) {
      names[code] = m[2];
      found = true;
    }
  }
  return found ? names : null;
}

function guessStyle(name: string, descriptor: PDFDict | undefined) {
  const flags = numberOf(descriptor?.lookup(N("Flags"))) ?? 0;
  const weight = numberOf(descriptor?.lookup(N("FontWeight"))) ?? 0;
  const angle = numberOf(descriptor?.lookup(N("ItalicAngle"))) ?? 0;
  const lower = name.toLowerCase();
  const bold = /bold|black|heavy|semibold|demibold|extrab|ultrab|[-,]demi\b/.test(lower) || weight >= 600 || (flags & 0x40000) !== 0;
  const italic = /italic|oblique|slant|[-,]it$|[-,]ital/.test(lower) || Math.abs(angle) > 0.5 || (flags & 64) !== 0;
  let family: FamilyGuess = "sans";
  if (/courier|mono|consol|menlo|monaco|cmtt|inconsolata|lucidaconsole|typewriter|cousine/.test(lower) || (flags & 1) !== 0) family = "mono";
  else if (
    !/sans|grotesk|gothic/.test(lower) &&
    (/times|georgia|garamond|cambria|book|minion|palatino|serif|roman|^cmr|lmroman|tinos|baskerville|caslon|didot|bodoni|constantia|century|charter|utopia|merriweather|sabon|goudy|perpetua|plantin|bembo|literata|lora|crimson|nimbusrom/.test(lower) ||
      (flags & 2) !== 0)
  ) {
    family = "serif";
  }
  return { bold, italic, family };
}

function verticalExtent(descriptor: PDFDict | undefined, scale: number, standard: StandardFont | null): { ascent: number; descent: number } {
  let ascent = (numberOf(descriptor?.lookup(N("Ascent"))) ?? 0) * scale;
  let descent = (numberOf(descriptor?.lookup(N("Descent"))) ?? 0) * scale;
  if (!(ascent > 0) && standard) {
    ascent = ((standard.Ascender as number | undefined) ?? 0) / 1000;
    descent = ((standard.Descender as number | undefined) ?? 0) / 1000;
  }
  if (!(ascent > 0)) {
    const bbox = descriptor?.lookup(N("FontBBox"));
    if (bbox instanceof PDFArray && bbox.size() === 4) {
      ascent = (numberOf(bbox.lookup(3)) ?? 0) * scale;
      descent = (numberOf(bbox.lookup(1)) ?? 0) * scale;
    }
  }
  if (!(ascent > 0.3 && ascent < 1.5)) ascent = 0.8;
  if (!(descent < 0 && descent > -0.8)) descent = -0.2;
  return { ascent, descent };
}

const key = (code: number, length: number) => code * 8 + length;

export class PdfFont {
  readonly kind: "simple" | "type0" | "type3";
  /** The font's name without a subset tag ("Calibri-Bold"). */
  readonly name: string;
  readonly subset: boolean;
  readonly embedded: boolean;
  readonly vertical: boolean;
  /** False when new text cannot be written with it (Type 3, unknown CJK encodings). */
  readonly writable: boolean;
  /** Above and below the baseline per unit of font size (descent is negative). */
  readonly ascent: number;
  readonly descent: number;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly family: FamilyGuess;

  private codespace: CodespaceRange[] = [{ length: 1, low: [0], high: [0xff] }];
  private toUnicode: CMap | null = null;
  private cmap: CMap | null = null;
  private identity = false;
  private names: string[] = [];
  private differences = new Set<number>();
  private widths: number[] = [];
  private cidWidths = new Map<number, number>();
  private defaultWidth = 1;
  private standard: StandardFont | null = null;
  private readonly seen = new Set<number>();
  private reverse: Map<string, CodedChar> | null = null;

  constructor(readonly dict: PDFDict) {
    const subtype = nameOf(dict.lookup(N("Subtype")));
    const base = nameOf(dict.lookup(N("BaseFont"))) ?? "";
    const toUnicode = dict.lookup(N("ToUnicode"));
    if (toUnicode instanceof PDFStream) {
      const bytes = streamBytes(toUnicode);
      if (bytes) this.toUnicode = parseCMap(latin1(bytes));
    }

    if (subtype === "Type0") {
      this.kind = "type0";
      const descendant = dict.lookupMaybe(N("DescendantFonts"), PDFArray)?.lookup(0);
      const cidFont = descendant instanceof PDFDict ? descendant : null;
      const descriptor = cidFont?.lookupMaybe(N("FontDescriptor"), PDFDict);
      const realName = (cidFont && nameOf(cidFont.lookup(N("BaseFont")))) || base;
      this.subset = SUBSET.test(realName);
      this.name = realName.replace(SUBSET, "");
      this.embedded = !!descriptor && ["FontFile", "FontFile2", "FontFile3"].some((k) => descriptor.has(N(k)));
      const encoding = dict.lookup(N("Encoding"));
      let vertical = false;
      let writable = !!cidFont;
      if (encoding instanceof PDFName) {
        const value = encoding.decodeText();
        vertical = value.endsWith("-V");
        if (value === "Identity-H" || value === "Identity-V") {
          this.identity = true;
          this.codespace = IDENTITY_CODESPACE;
        } else {
          // A predefined CJK CMap the site does not ship: positions are approximate.
          writable = false;
          this.codespace = IDENTITY_CODESPACE;
        }
      } else if (encoding instanceof PDFStream) {
        const bytes = streamBytes(encoding);
        const text = bytes ? latin1(bytes) : "";
        this.cmap = parseCMap(text);
        vertical = /\/WMode\s+1/.test(text) || !!this.cmap.uses?.endsWith("-V");
        this.codespace = this.cmap.codespace.length > 0 ? this.cmap.codespace : IDENTITY_CODESPACE;
        if (this.cmap.uses && !this.cmap.uses.startsWith("Identity")) writable = false;
        this.identity = !!this.cmap.uses?.startsWith("Identity");
      } else {
        writable = false;
        this.codespace = IDENTITY_CODESPACE;
      }
      this.vertical = vertical;
      this.writable = writable && !vertical;
      this.defaultWidth = (numberOf(cidFont?.lookup(N("DW"))) ?? 1000) / 1000;
      const w = cidFont?.lookup(N("W"));
      if (w instanceof PDFArray) this.readCidWidths(w);
      const style = guessStyle(this.name, descriptor);
      this.bold = style.bold;
      this.italic = style.italic;
      this.family = style.family;
      ({ ascent: this.ascent, descent: this.descent } = verticalExtent(descriptor, 1 / 1000, null));
      return;
    }

    const descriptor = dict.lookupMaybe(N("FontDescriptor"), PDFDict);
    this.subset = SUBSET.test(base);
    this.name = base.replace(SUBSET, "");
    this.embedded = !!descriptor && ["FontFile", "FontFile2", "FontFile3"].some((k) => descriptor.has(N(k)));
    this.vertical = false;
    const flags = numberOf(descriptor?.lookup(N("Flags"))) ?? 0;
    const symbolic = (flags & 4) !== 0 && (flags & 32) === 0;

    let scale = 1 / 1000;
    if (subtype === "Type3") {
      this.kind = "type3";
      this.writable = false;
      const matrix = dict.lookupMaybe(N("FontMatrix"), PDFArray);
      scale = (matrix && numberOf(matrix.lookup(0))) || 0.001;
    } else {
      this.kind = "simple";
      this.writable = true;
    }

    const standardName = !this.embedded ? standardFontName(this.name) : null;
    if (standardName) this.standard = standardFont(standardName);

    // Glyph names: the font's /Encoding, then what the font program says.
    const encoding = dict.lookup(N("Encoding"));
    let baseNames: string[] | null = null;
    const differences = new Map<number, string>();
    if (encoding instanceof PDFName) {
      const known = asBaseEncoding(encoding.decodeText());
      if (known) baseNames = encodingNames(known);
    } else if (encoding instanceof PDFDict) {
      const known = asBaseEncoding(nameOf(encoding.lookup(N("BaseEncoding"))));
      if (known) baseNames = encodingNames(known);
      const list = encoding.lookupMaybe(N("Differences"), PDFArray);
      let code = 0;
      for (let i = 0; list && i < list.size(); i += 1) {
        const value = list.lookup(i);
        if (value instanceof PDFNumber) code = value.asNumber();
        else if (value instanceof PDFName) {
          differences.set(code, value.decodeText());
          code += 1;
        }
      }
    }
    if (!baseNames) {
      if (standardName === "Symbol") baseNames = encodingNames("Symbol");
      else if (standardName === "ZapfDingbats") baseNames = encodingNames("ZapfDingbats");
      else if (subtype === "Type1" && this.embedded) baseNames = type1Encoding(descriptor);
      if (!baseNames && !symbolic) baseNames = encodingNames(subtype === "TrueType" ? "WinAnsiEncoding" : "StandardEncoding");
    }
    this.names = Array.from({ length: 256 }, (_, code) => differences.get(code) ?? baseNames?.[code] ?? "");
    this.differences = new Set(differences.keys());

    // Widths: /Widths, else the standard font's metrics (Helvetica's for unknown fonts without widths).
    const first = numberOf(dict.lookup(N("FirstChar"))) ?? 0;
    const list = dict.lookupMaybe(N("Widths"), PDFArray);
    const missing = (numberOf(descriptor?.lookup(N("MissingWidth"))) ?? 0) * scale;
    if (list && list.size() > 0) {
      this.widths = Array.from({ length: 256 }, (_, code) => {
        const i = code - first;
        const value = i >= 0 && i < list.size() ? numberOf(list.lookup(i)) : null;
        return value === null ? missing : value * scale;
      });
    } else {
      const metrics = this.standard ?? standardFont("Helvetica");
      this.widths = this.names.map((glyph) => {
        const width = glyph ? metrics.getWidthOfGlyph(glyph) : undefined;
        return typeof width === "number" ? width / 1000 : missing;
      });
    }

    const style = guessStyle(this.name, descriptor);
    this.bold = style.bold;
    this.italic = style.italic;
    this.family = style.family;
    ({ ascent: this.ascent, descent: this.descent } = verticalExtent(descriptor, subtype === "Type3" ? scale : 1 / 1000, this.standard));
  }

  private readCidWidths(list: PDFArray): void {
    let i = 0;
    while (i < list.size()) {
      const first = numberOf(list.lookup(i));
      const next = list.lookup(i + 1);
      if (first === null) break;
      if (next instanceof PDFArray) {
        for (let k = 0; k < next.size(); k += 1) this.cidWidths.set(first + k, (numberOf(next.lookup(k)) ?? 0) / 1000);
        i += 2;
      } else {
        const last = numberOf(next);
        const width = numberOf(list.lookup(i + 2));
        if (last === null || width === null) break;
        for (let cid = first; cid <= last && cid - first < 65536; cid += 1) this.cidWidths.set(cid, width / 1000);
        i += 3;
      }
    }
  }

  private cidOf(code: number, length: number): number {
    if (this.identity && !this.cmap) return code;
    const mapped = this.cmap?.cid[length]?.get(code);
    return mapped ?? (this.identity ? code : 0);
  }

  private widthOf(code: number, length: number): number {
    if (this.kind !== "type0") return this.widths[code] ?? 0;
    return this.cidWidths.get(this.cidOf(code, length)) ?? this.defaultWidth;
  }

  private mappedUnicode(code: number, length: number): string | undefined {
    if (!this.toUnicode) return undefined;
    const direct = this.toUnicode.unicode[length]?.get(code);
    if (direct !== undefined) return direct;
    // Some files key a simple font's map by two-byte codes, or the reverse.
    for (const map of this.toUnicode.unicode) {
      const value = map?.get(code);
      if (value !== undefined) return value;
    }
    return undefined;
  }

  private unicodeOf(code: number, length: number): string {
    const mapped = this.mappedUnicode(code, length);
    if (mapped !== undefined) return clean(mapped);
    if (this.kind === "type0") return "";
    return clean(glyphToUnicode(this.names[code] ?? ""));
  }

  /** Splits a string into glyphs, remembering which codes the page uses. */
  decode(bytes: Uint8Array): Glyph[] {
    const out: Glyph[] = [];
    if (this.kind === "type0") {
      for (const { code, length, offset } of splitCodes(bytes, this.codespace)) {
        this.seen.add(key(code, length));
        out.push({ code, offset, length, unicode: this.unicodeOf(code, length), width: this.widthOf(code, length), wordSpace: length === 1 && code === 32 });
      }
      return out;
    }
    for (let i = 0; i < bytes.length; i += 1) {
      const code = bytes[i];
      this.seen.add(key(code, 1));
      out.push({ code, offset: i, length: 1, unicode: this.unicodeOf(code, 1), width: this.widthOf(code, 1), wordSpace: code === 32 });
    }
    return out;
  }

  /**
   * Whether the font certainly holds a glyph for the code: the page uses it,
   * or the file lists it for this (subset) font, or the reader supplies the
   * whole font because it is not embedded.
   */
  private usable(code: number, length: number): boolean {
    if (this.seen.has(key(code, length))) return true;
    const width = this.widthOf(code, length);
    if (this.kind === "simple") {
      if (!(width > 0)) return false;
      if (!this.embedded) return !this.standard || typeof this.standard.getWidthOfGlyph(this.names[code] ?? "") === "number";
      if (!this.subset) return true;
      return this.mappedUnicode(code, 1) !== undefined || this.differences.has(code);
    }
    if (this.mappedUnicode(code, length) === undefined) return false;
    if (!this.subset) return true;
    return this.cidWidths.size === 0 || this.cidWidths.has(this.cidOf(code, length));
  }

  private buildReverse(): Map<string, CodedChar> {
    const reverse = new Map<string, CodedChar & { seen: boolean }>();
    const consider = (code: number, length: number, unicode: string) => {
      const char = unicode.normalize("NFC");
      if ([...char].length !== 1 || /[\u0000-\u001f\u007f-\u009f\ufffd]/.test(char)) return;
      if (!this.usable(code, length)) return;
      const seen = this.seen.has(key(code, length));
      const existing = reverse.get(char);
      if (existing && (existing.seen || !seen)) return;
      const bytes = new Uint8Array(length);
      for (let i = length - 1, rest = code; i >= 0; i -= 1, rest = Math.floor(rest / 256)) bytes[i] = rest & 0xff;
      reverse.set(char, { bytes, width: this.widthOf(code, length), wordSpace: length === 1 && code === 32, seen });
    };
    if (this.kind === "type0") {
      this.toUnicode?.unicode.forEach((map, length) => map?.forEach((unicode, code) => consider(code, length, clean(unicode))));
    } else {
      for (let code = 0; code < 256; code += 1) consider(code, 1, this.unicodeOf(code, 1));
    }
    return reverse;
  }

  /** The font's own code for one character, when it can be written with this font. */
  codeFor(char: string): CodedChar | null {
    if (!this.writable) return null;
    this.reverse ??= this.buildReverse();
    return this.reverse.get(char.normalize("NFC")) ?? null;
  }
}

/**
 * Unicode from a ToUnicode map, without the byte-order marks and NULs some
 * files put in, and with ligatures spelled out ("ﬁ" → "fi") as readers
 * copy them, so the user edits plain letters.
 */
function clean(text: string): string {
  return text.replace(/[\ufeff\u0000]/g, "").replace(/[\ufb00-\ufb06]/g, (c) => c.normalize("NFKC"));
}
