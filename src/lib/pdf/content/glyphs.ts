import { Encodings } from "@cantoo/pdf-lib/standard-fonts";

// Glyph names and the base encodings of simple fonts, for files whose
// fonts carry no ToUnicode map.

const ACCENTS: Record<string, string> = {
  grave: "\u0300",
  acute: "\u0301",
  circumflex: "\u0302",
  tilde: "\u0303",
  macron: "\u0304",
  breve: "\u0306",
  dotaccent: "\u0307",
  dieresis: "\u0308",
  ring: "\u030a",
  hungarumlaut: "\u030b",
  caron: "\u030c",
  cedilla: "\u0327",
  ogonek: "\u0328",
  commaaccent: "\u0326",
};

const NAMES: Record<string, string> = {
  space: " ", exclam: "!", quotedbl: '"', numbersign: "#", dollar: "$", percent: "%", ampersand: "&",
  quotesingle: "'", quoteright: "’", quoteleft: "‘", parenleft: "(", parenright: ")", asterisk: "*",
  plus: "+", comma: ",", hyphen: "-", minus: "−", period: ".", slash: "/", colon: ":", semicolon: ";",
  less: "<", equal: "=", greater: ">", question: "?", at: "@", bracketleft: "[", backslash: "\\",
  bracketright: "]", asciicircum: "^", underscore: "_", grave: "`", braceleft: "{", bar: "|", braceright: "}",
  asciitilde: "~", zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7",
  eight: "8", nine: "9", exclamdown: "¡", cent: "¢", sterling: "£", currency: "¤", yen: "¥", brokenbar: "¦",
  section: "§", dieresis: "¨", copyright: "©", ordfeminine: "ª", guillemotleft: "«", logicalnot: "¬",
  registered: "®", macron: "¯", degree: "°", plusminus: "±", twosuperior: "²", threesuperior: "³",
  acute: "´", mu: "µ", paragraph: "¶", periodcentered: "·", cedilla: "¸", onesuperior: "¹",
  ordmasculine: "º", guillemotright: "»", onequarter: "¼", onehalf: "½", threequarters: "¾",
  questiondown: "¿", multiply: "×", divide: "÷", AE: "Æ", ae: "æ", OE: "Œ", oe: "œ", Oslash: "Ø",
  oslash: "ø", Eth: "Ð", eth: "ð", Thorn: "Þ", thorn: "þ", germandbls: "ß", dotlessi: "ı", dotlessj: "ȷ",
  Lslash: "Ł", lslash: "ł", Dcroat: "Đ", dcroat: "đ", Dslash: "Đ", dslash: "đ", florin: "ƒ",
  circumflex: "ˆ", tilde: "˜", breve: "˘", dotaccent: "˙", ring: "˚", ogonek: "˛", caron: "ˇ",
  hungarumlaut: "˝", endash: "–", emdash: "—", quotesinglbase: "‚", quotedblleft: "“", quotedblright: "”",
  quotedblbase: "„", dagger: "†", daggerdbl: "‡", bullet: "•", ellipsis: "…", perthousand: "‰",
  guilsinglleft: "‹", guilsinglright: "›", fraction: "⁄", Euro: "€", euro: "€", trademark: "™",
  fi: "fi", fl: "fl", ff: "ff", ffi: "ffi", ffl: "ffl", nbspace: "\u00a0", nonbreakingspace: "\u00a0",
  sfthyphen: "\u00ad", softhyphen: "\u00ad", periodsuperior: ".", commasuperior: ",", lira: "₺",
  Omega: "Ω", Delta: "∆", mu1: "µ", pi: "π", summation: "∑", product: "∏", integral: "∫", infinity: "∞",
  lessequal: "≤", greaterequal: "≥", notequal: "≠", approxequal: "≈", radical: "√", partialdiff: "∂",
  lozenge: "◊", arrowright: "→", arrowleft: "←", arrowup: "↑", arrowdown: "↓", checkmark: "✓",
};

/** Unicode text for a glyph name, or "" when it cannot be told. */
export function glyphToUnicode(raw: string): string {
  const name = raw.split(".")[0];
  if (!name) return "";
  if (name.includes("_")) return name.split("_").map(glyphToUnicode).join("");
  if (NAMES[name] !== undefined) return NAMES[name];
  if (/^[A-Za-z]$/.test(name)) return name;
  let m = /^uni((?:[0-9A-F]{4})+)$/.exec(name);
  if (m) return m[1].match(/.{4}/g)!.map((h) => String.fromCharCode(parseInt(h, 16))).join("");
  m = /^u([0-9A-F]{4,6})$/.exec(name);
  if (m) return String.fromCodePoint(parseInt(m[1], 16));
  // Accented letters follow a pattern: base letter + accent name ("Scedilla", "gbreve").
  m = /^([A-Za-z])(grave|acute|circumflex|tilde|macron|breve|dotaccent|dieresis|ring|hungarumlaut|caron|cedilla|ogonek|commaaccent)$/.exec(name);
  if (m) return (m[1] + ACCENTS[m[2]]).normalize("NFC");
  m = /^(?:g|cid|glyph)(\d+)$/.exec(name);
  if (m) return "";
  return "";
}

export type BaseEncoding = "WinAnsiEncoding" | "StandardEncoding" | "MacRomanEncoding" | "Symbol" | "ZapfDingbats";

function fromPdfLib(encoding: (typeof Encodings)[keyof typeof Encodings]): string[] {
  const names: string[] = new Array(256).fill("");
  for (const codePoint of encoding.supportedCodePoints) {
    const { code, name } = encoding.encodeUnicodeCodePoint(codePoint);
    if (code < 256 && !names[code]) names[code] = name;
  }
  return names;
}

const STANDARD_HIGH: Record<number, string> = {
  0xa1: "exclamdown", 0xa2: "cent", 0xa3: "sterling", 0xa4: "fraction", 0xa5: "yen", 0xa6: "florin", 0xa7: "section",
  0xa8: "currency", 0xa9: "quotesingle", 0xaa: "quotedblleft", 0xab: "guillemotleft", 0xac: "guilsinglleft",
  0xad: "guilsinglright", 0xae: "fi", 0xaf: "fl", 0xb1: "endash", 0xb2: "dagger", 0xb3: "daggerdbl",
  0xb4: "periodcentered", 0xb6: "paragraph", 0xb7: "bullet", 0xb8: "quotesinglbase", 0xb9: "quotedblbase",
  0xba: "quotedblright", 0xbb: "guillemotright", 0xbc: "ellipsis", 0xbd: "perthousand", 0xbf: "questiondown",
  0xc1: "grave", 0xc2: "acute", 0xc3: "circumflex", 0xc4: "tilde", 0xc5: "macron", 0xc6: "breve", 0xc7: "dotaccent",
  0xc8: "dieresis", 0xca: "ring", 0xcb: "cedilla", 0xcd: "hungarumlaut", 0xce: "ogonek", 0xcf: "caron", 0xd0: "emdash",
  0xe1: "AE", 0xe3: "ordfeminine", 0xe8: "Lslash", 0xe9: "Oslash", 0xea: "OE", 0xeb: "ordmasculine", 0xf1: "ae",
  0xf5: "dotlessi", 0xf8: "lslash", 0xf9: "oslash", 0xfa: "oe", 0xfb: "germandbls",
};

const MAC_ROMAN_HIGH =
  "ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»…\u00a0ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\uf8ffÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ";

const cache = new Map<BaseEncoding, string[]>();

/** Code → glyph name for a base encoding. */
export function encodingNames(encoding: BaseEncoding): string[] {
  let names = cache.get(encoding);
  if (names) return names;
  if (encoding === "WinAnsiEncoding") names = fromPdfLib(Encodings.WinAnsi);
  else if (encoding === "Symbol") names = fromPdfLib(Encodings.Symbol);
  else if (encoding === "ZapfDingbats") names = fromPdfLib(Encodings.ZapfDingbats);
  else {
    // ASCII with typographic quotes, plus each encoding's upper half.
    const own = fromPdfLib(Encodings.WinAnsi).map((n, code) => (code >= 0x20 && code < 0x7f ? n : ""));
    if (encoding === "StandardEncoding") {
      own[0x27] = "quoteright";
      own[0x60] = "quoteleft";
      for (const [code, name] of Object.entries(STANDARD_HIGH)) own[Number(code)] = name;
    } else {
      own[0x60] = "grave";
      [...MAC_ROMAN_HIGH].forEach((char, i) => {
        const cp = char.codePointAt(0)!;
        own[0x80 + i] = cp >= 0xf000 ? "" : `uni${cp.toString(16).toUpperCase().padStart(4, "0")}`;
      });
    }
    names = own;
  }
  cache.set(encoding, names);
  return names;
}
