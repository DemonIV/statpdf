"use client";

import { useEffect, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { TextField } from "@/components/tools/kit/fields";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import type { EditableMetadata, MetadataReport } from "@/lib/pdf/meta";
import { errorMessage, outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ProgressBar, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    title: "Başlık",
    author: "Yazar",
    subject: "Konu",
    keywords: "Anahtar kelimeler",
    keywordsHint: "Virgülle ayırın.",
    info: "Dosya bilgileri",
    creator: "Oluşturan uygulama",
    producer: "PDF üreticisi",
    created: "Oluşturulma",
    modified: "Son değişiklik",
    version: "PDF sürümü",
    none: "—",
    save: "Kaydet ve indir",
    clear: "Tümünü temizle ve indir",
    clearNote: "Başlık, yazar, oluşturan yazılım ve tarihler dahil tüm belge bilgilerini siler.",
    saved: "Meta veriler güncellendi.",
    cleared: "Tüm meta veriler silindi.",
    suffix: "meta",
    cleanSuffix: "temiz",
  },
  en: {
    title: "Title",
    author: "Author",
    subject: "Subject",
    keywords: "Keywords",
    keywordsHint: "Separate them with commas.",
    info: "File details",
    creator: "Created with",
    producer: "PDF producer",
    created: "Created",
    modified: "Last modified",
    version: "PDF version",
    none: "—",
    save: "Save and download",
    clear: "Clear all and download",
    clearNote: "Removes all document information, including the title, author, software and dates.",
    saved: "The metadata was updated.",
    cleared: "All metadata was removed.",
    suffix: "metadata",
    cleanSuffix: "clean",
  },
};

function Editor({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [report, setReport] = useState<MetadataReport | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [values, setValues] = useState<EditableMetadata>({ title: "", author: "", subject: "", keywords: "" });
  const job = useJob<{ bytes: Uint8Array; cleared: boolean }>("pdf-metadata", labels);

  useEffect(() => {
    let live = true;
    loadOps()
      .then(({ readMetadata }) => readMetadata({ bytes: file.bytes, password: file.password }))
      .then(
      (r) => {
        if (!live) return;
        setReport(r);
        setValues({ title: r.title, author: r.author, subject: r.subject, keywords: r.keywords });
      },
      (error) => live && setProblem(errorMessage(error, labels)),
    );
    return () => {
      live = false;
    };
  }, [file, labels]);

  if (problem) {
    return (
      <Notice tone="error">
        <p>{problem}</p>
      </Notice>
    );
  }
  if (!report) {
    return (
      <ToolCard>
        <ProgressBar value={null} label={labels.reading} />
      </ToolCard>
    );
  }

  const date = (d: Date | null) => (d ? d.toLocaleString(locale === "tr" ? "tr-TR" : "en-GB", { dateStyle: "long", timeStyle: "short" }) : t.none);
  const field = (key: keyof EditableMetadata, label: string, hint?: string) => (
    <div>
      <TextField
        label={label}
        value={values[key]}
        onChange={(value) => {
          job.reset();
          setValues({ ...values, [key]: value });
        }}
      />
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );

  const source = { bytes: file.bytes, password: file.password };
  return (
    <>
      <ToolCard>
        <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,22rem)]">
          <div className="space-y-4">
            {field("title", t.title)}
            {field("author", t.author)}
            {field("subject", t.subject)}
            {field("keywords", t.keywords, t.keywordsHint)}
          </div>
          <div>
            <p className="field-label">{t.info}</p>
            <dl className="divide-y divide-line rounded-md border border-line text-sm">
              {[
                [t.creator, report.creator || t.none],
                [t.producer, report.producer || t.none],
                [t.created, date(report.created)],
                [t.modified, date(report.modified)],
                [t.version, report.version],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-3 px-3 py-2">
                  <dt className="w-36 shrink-0 text-ink-3">{k}</dt>
                  <dd className="min-w-0 break-words text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={job.busy} onClick={() => void job.start(async () => ({ bytes: await (await loadOps()).writeMetadata(source, values), cleared: false }))}>
            <Icon name="check" size={18} />
            {t.save}
          </button>
          <button type="button" className="btn btn-quiet" disabled={job.busy} onClick={() => void job.start(async () => ({ bytes: await (await loadOps()).clearMetadata(source), cleared: true }))}>
            <Icon name="eraser" size={18} />
            {t.clear}
          </button>
        </div>
        <p className="text-sm text-ink-3">{t.clearNote}</p>
        {job.state.status === "running" ? <ProgressBar value={null} label={labels.processing} /> : null}
        {job.state.status === "error" ? (
          <Notice tone="error">
            <p>{job.state.message}</p>
          </Notice>
        ) : null}
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, job.state.result.cleared ? t.cleanSuffix : t.suffix, "pdf"), bytes: job.state.result.bytes, type: "application/pdf" }]}
          toolId="pdf-metadata"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        >
          {job.state.result.cleared ? t.cleared : t.saved}
        </ResultPanel>
      ) : null}
    </>
  );
}

export default function PdfMetadata({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Editor key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
