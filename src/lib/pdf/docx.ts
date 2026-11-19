import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import type { Block } from "./text";

// Blocks rebuilt from a PDF's text, written as an editable Word document.
// Formatting is limited to what can be recovered reliably: headings,
// paragraphs, bold, italic and page breaks.

const HEADINGS = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 } as const;

export interface DocxOptions {
  title?: string;
  /** BCP 47 language for spell checking, e.g. "tr-TR". */
  language: string;
}

export async function buildDocx(blocks: Block[], options: DocxOptions): Promise<Uint8Array> {
  const paragraphs = blocks.map(
    (block) =>
      new Paragraph({
        ...(block.kind === "heading" ? { heading: HEADINGS[block.level] } : {}),
        pageBreakBefore: block.pageBreakBefore,
        children: block.segments.map((s) => new TextRun({ text: s.text, bold: s.bold || undefined, italics: s.italic || undefined })),
      }),
  );
  const doc = new Document({
    ...(options.title ? { title: options.title } : {}),
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22, language: { value: options.language } },
          paragraph: { spacing: { after: 160, line: 276 } },
        },
      },
    },
    sections: [{ children: paragraphs.length > 0 ? paragraphs : [new Paragraph("")] }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
