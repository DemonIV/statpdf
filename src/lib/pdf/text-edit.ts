import { PDFDocument } from "@cantoo/pdf-lib";
import { compose, copyPages, invertMatrix, loadPdf, pageView, viewMatrix, type Matrix } from "./core";
import { replaceRuns, type ReplaceOutcome, type RunEdit } from "./content/replace";
import { cssColour, readPageText } from "./content/runs";
import { FontSet, type FontLoader } from "./fonts";
import type { SourceFile } from "./pages";

export type { ReplaceOutcome, RunEdit } from "./content/replace";
export { TextEditError } from "./content/replace";

// The editor's view of a document's existing text: the runs on each page
// in view coordinates, and a real preview of a page with runs rewritten.

export interface EditableRun {
  index: number;
  text: string;
  /** False for text that cannot be rewritten (Type 3 or vertical fonts, unknown characters, clipping text). */
  editable: boolean;
  /** Maps run space (em; x along the baseline from the first glyph, y up) to view points. */
  matrix: Matrix;
  /** Length of the run along its baseline, in em. */
  width: number;
  /** Extent above and below the baseline, in em (descent is negative). */
  ascent: number;
  descent: number;
  color: string;
  font: { name: string; family: "sans" | "serif" | "mono"; bold: boolean; italic: boolean };
}

export interface TextSession {
  /** Runs of one page (zero-based), read once and cached. */
  runs(page: number): EditableRun[];
  /** A one-page PDF of the page with the edits applied, for drawing a preview. */
  preview(page: number, edits: RunEdit[]): Promise<{ bytes: Uint8Array; outcome: ReplaceOutcome }>;
}

export async function openTextSession(file: SourceFile, fonts: FontLoader): Promise<TextSession> {
  const doc = await loadPdf(file.bytes, file);
  const pages = doc.getPages();
  const cache = new Map<number, EditableRun[]>();
  return {
    runs(index) {
      let runs = cache.get(index);
      if (runs) return runs;
      const page = pages[index];
      runs = [];
      if (page) {
        const toView = invertMatrix(viewMatrix(pageView(page)));
        let text = null;
        try {
          text = readPageText(page);
        } catch {
          text = null;
        }
        if (toView && text) {
          runs = text.runs.map((run) => ({
            index: run.index,
            text: run.text,
            editable: run.editable,
            matrix: compose(toView, run.matrix),
            width: run.width,
            ascent: run.font.ascent,
            descent: run.font.descent,
            color: cssColour(run.colour),
            font: { name: run.font.name, family: run.font.family, bold: run.font.bold, italic: run.font.italic },
          }));
        }
      }
      cache.set(index, runs);
      return runs;
    },
    async preview(index, edits) {
      const single = await PDFDocument.create({ updateMetadata: false });
      const [copy] = await copyPages(single, doc, [index]);
      single.addPage(copy);
      const outcome = await replaceRuns(copy, edits, new FontSet(single, fonts));
      return { bytes: await single.save({ addDefaultPage: false, updateFieldAppearances: false }), outcome };
    },
  };
}
