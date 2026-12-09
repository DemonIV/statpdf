"use client";

import { useEffect, useMemo, useState } from "react";
import { ResultGate } from "@/components/paywall/ResultGate";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { copyPlain } from "@/components/tools/kit/clipboard";
import { Choice } from "@/components/tools/kit/fields";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { IS_APP } from "@/lib/app/target";
import { trackCopy, trackDownload } from "@/lib/analytics";
import { downloadBytes, pageRuns } from "@/lib/pdf/render";
import { pageLinesText, pageText, type PageRuns } from "@/lib/pdf/text";
import { baseName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ProgressBar, SingleFileTool, ToolCard, ToolLink } from "./kit/ui";

const T = {
  tr: {
    layout: "Görünüm",
    paragraphs: "Paragraflar",
    lines: "Satırlar sayfadaki gibi",
    copy: "Tümünü kopyala",
    copied: "Kopyalandı",
    download: "TXT indir",
    stats: (words: number, chars: number) => `${words.toLocaleString("tr-TR")} kelime · ${chars.toLocaleString("tr-TR")} karakter`,
    empty: "Bu PDF'te metin katmanı bulunamadı. Taranmış bir belge olabilir:",
    ocr: "OCR aracıyla metne çevirin",
    emptyPage: "(Bu sayfada metin yok.)",
  },
  en: {
    layout: "View",
    paragraphs: "Paragraphs",
    lines: "Lines as on the page",
    copy: "Copy all",
    copied: "Copied",
    download: "Download TXT",
    stats: (words: number, chars: number) => `${words.toLocaleString("en-US")} words · ${chars.toLocaleString("en-US")} characters`,
    empty: "This PDF has no text layer. It may be a scanned document:",
    ocr: "convert it to text with the OCR tool",
    emptyPage: "(No text on this page.)",
  },
};

const countWords = (text: string) => text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0;

function Extractor({ file, labels, locale }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"] }) {
  const t = T[locale];
  const job = useJob<PageRuns[]>("pdf-to-text", labels);
  const [layout, setLayout] = useState<"paragraphs" | "lines">("paragraphs");
  const [copied, setCopied] = useState(false);
  const { start } = job;

  useEffect(() => {
    void start(async (progress) => {
      const pages: PageRuns[] = [];
      for (let n = 1; n <= file.pageCount; n += 1) {
        pages.push(await pageRuns(file.doc, n, false));
        progress(n, file.pageCount);
      }
      return pages;
    });
  }, [file, start]);

  const texts = useMemo(
    () => (job.state.status === "done" ? job.state.result.map((page) => (layout === "lines" ? pageLinesText(page) : pageText(page))) : null),
    [job.state, layout],
  );

  if (job.state.status === "running" || job.state.status === "idle") {
    return (
      <ToolCard>
        <ProgressBar value={job.state.status === "running" ? job.state.progress : null} label={labels.processing} />
      </ToolCard>
    );
  }
  if (job.state.status === "error") {
    return (
      <Notice tone="error">
        <p>{job.state.message}</p>
      </Notice>
    );
  }
  if (!texts) return null;

  const full = texts.map((text, i) => `--- ${labels.page(i + 1)} ---\n\n${text}`).join("\n\n\n");
  const body = texts.join("\n\n");
  if (!body.trim()) {
    return (
      <Notice tone="warn">
        <p>
          {t.empty} <ToolLink id="ocr-pdf" locale={locale}>{t.ocr}</ToolLink>.
        </p>
      </Notice>
    );
  }

  const copy = async () => {
    // Clipboard access can be refused; the text stays selectable on the page.
    if (!(await copyPlain(full))) return;
    trackCopy("pdf-to-text", "table");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  const download = () => {
    // A BOM lets older Windows programs recognise UTF-8 and show ş, ğ, ı correctly.
    downloadBytes(new Blob(["﻿", full.replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }), `${baseName(file.name)}.txt`, "text/plain");
    trackDownload("pdf-to-text", "txt");
  };

  const card = (
    <ToolCard>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Choice
          legend={t.layout}
          value={layout}
          onChange={setLayout}
          options={[
            { value: "paragraphs", label: t.paragraphs },
            { value: "lines", label: t.lines },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => void copy()}>
            <Icon name={copied ? "check" : "copy"} size={18} />
            {copied ? t.copied : t.copy}
          </button>
          <button type="button" className="btn btn-primary" onClick={download}>
            <Icon name="download" size={18} />
            {t.download}
          </button>
        </div>
      </div>
      <p className="text-sm text-ink-3">{t.stats(countWords(body), body.replace(/\s/g, "").length)}</p>
      <div className="max-h-[36rem] space-y-6 overflow-auto rounded-md border border-line bg-paper p-4">
        {texts.map((text, i) => (
          <section key={i} aria-label={labels.page(i + 1)}>
            <h3 className="mb-2 font-sans text-xs font-semibold uppercase tracking-wide text-ink-3">{labels.page(i + 1)}</h3>
            <p className="whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-ink">{text || <span className="text-ink-3">{t.emptyPage}</span>}</p>
          </section>
        ))}
      </div>
    </ToolCard>
  );
  return IS_APP ? <ResultGate kind="file">{card}</ResultGate> : card;
}

export default function PdfToText({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Extractor key={file.name + file.size} file={file} labels={labels} locale={locale} />}
    </SingleFileTool>
  );
}
