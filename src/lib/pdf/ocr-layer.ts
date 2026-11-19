import {
  TextRenderingMode,
  beginText,
  endText,
  setCharacterSqueeze,
  setFontAndSize,
  setTextMatrix,
  setTextRenderingMode,
  showText,
} from "@cantoo/pdf-lib";
import { drawInFrame, itemMatrix, loadPdf, pageView, savePdf } from "./core";
import { FontSet, type FontLoader } from "./fonts";
import type { SourceFile } from "./pages";

// The searchable layer of an OCR'd PDF: recognised words written as
// invisible text exactly over the scanned words, so Ctrl+F finds them and
// selecting the image selects the text. The page itself is not changed.

export interface OcrWord {
  text: string;
  /** Word box in view coordinates (points): left, top, right, bottom. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrPage {
  /** Zero-based page index. */
  page: number;
  words: OcrWord[];
}

export async function addTextLayer(file: SourceFile, pages: OcrPage[], fonts: FontLoader): Promise<Uint8Array> {
  const doc = await loadPdf(file.bytes, file);
  const { font, metrics } = await new FontSet(doc, fonts).get("Arimo-Regular");
  const all = doc.getPages();
  for (const { page: index, words } of pages) {
    const page = all[index];
    if (!page) throw new RangeError(`No page ${index}`);
    const usable = words.filter((w) => w.text.trim() && w.x1 > w.x0 && w.y1 > w.y0);
    if (usable.length === 0) continue;
    const view = pageView(page);
    const key = page.node.newFontDictionary(font.name, font.ref);
    // Local frame: view coordinates with y pointing up from the bottom edge.
    drawInFrame(page, itemMatrix(view, 0, view.height), () => {
      page.pushOperators(beginText(), setTextRenderingMode(TextRenderingMode.Invisible));
      for (const word of usable) {
        const text = word.text.trim();
        const height = word.y1 - word.y0;
        // Size the em so the font's ascent and descent span the box.
        const size = height / (metrics.ascent + metrics.descent);
        const natural = font.widthOfTextAtSize(text, size);
        const squeeze = natural > 0 ? (100 * (word.x1 - word.x0)) / natural : 100;
        const baseline = view.height - word.y1 + metrics.descent * size;
        page.pushOperators(
          setFontAndSize(key, size),
          setCharacterSqueeze(Math.round(squeeze * 100) / 100),
          setTextMatrix(1, 0, 0, 1, word.x0, baseline),
          showText(font.encodeText(text)),
        );
      }
      page.pushOperators(endText());
    });
  }
  return savePdf(doc);
}
