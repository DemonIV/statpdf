"use client";

import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Notice } from "@/components/tools/kit/results";
import { pageRuns } from "@/lib/pdf/render";
import { buildBlocks, type PageRuns } from "@/lib/pdf/text";
import { baseName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard, ToolLink } from "./kit/ui";

const T = {
  tr: {
    action: "Word'e dönüştür",
    note: "Başlıklar, paragraflar, kalın ve italik yazı korunur; görseller ve tablolar aktarılmaz.",
    summary: (headings: number, paragraphs: number) => `${headings} başlık, ${paragraphs} paragraf aktarıldı`,
    empty: "Bu PDF'te metin katmanı bulunamadı. Taranmış bir belge olabilir:",
    ocr: "önce OCR aracıyla metne çevirin",
  },
  en: {
    action: "Convert to Word",
    note: "Headings, paragraphs, bold and italic are kept; images and tables are not carried over.",
    summary: (headings: number, paragraphs: number) => `${headings} headings and ${paragraphs} paragraphs carried over`,
    empty: "This PDF has no text layer. It may be a scanned document:",
    ocr: "convert it with the OCR tool first",
  },
};

interface Converted {
  bytes: Uint8Array | null;
  headings: number;
  paragraphs: number;
}

function Converter({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const job = useJob<Converted>("pdf-to-word", labels);

  const run = () =>
    job.start(async (progress) => {
      const pages: PageRuns[] = [];
      for (let n = 1; n <= file.pageCount; n += 1) {
        // Fonts are loaded so bold and italic can be told apart.
        pages.push(await pageRuns(file.doc, n, true));
        progress(n, file.pageCount + 1);
      }
      const blocks = buildBlocks(pages, { dropPageNumbers: true });
      if (blocks.length === 0) return { bytes: null, headings: 0, paragraphs: 0 };
      const { buildDocx } = await import("@/lib/pdf/docx");
      const bytes = await buildDocx(blocks, { title: baseName(file.name), language: locale === "tr" ? "tr-TR" : "en-US" });
      return { bytes, headings: blocks.filter((b) => b.kind === "heading").length, paragraphs: blocks.filter((b) => b.kind === "paragraph").length };
    });

  const result = job.state.status === "done" ? job.state.result : null;
  return (
    <>
      <ToolCard>
        <ActionArea job={job.state} label={t.action} icon="file" onRun={run} labels={labels} note={t.note} />
      </ToolCard>
      {result && !result.bytes ? (
        <Notice tone="warn">
          <p>
            {t.empty} <ToolLink id="ocr-pdf" locale={locale}>{t.ocr}</ToolLink>.
          </p>
        </Notice>
      ) : null}
      {result?.bytes ? (
        <ResultPanel
          files={[{ name: `${baseName(file.name)}.docx`, bytes: result.bytes, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }]}
          toolId="pdf-to-word"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        >
          {t.summary(result.headings, result.paragraphs)}
        </ResultPanel>
      ) : null}
    </>
  );
}

export default function PdfToWord({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Converter key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
