"use client";

import { useEffect, useRef, useState } from "react";
import { ResultGate } from "@/components/paywall/ResultGate";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { copyPlain } from "@/components/tools/kit/clipboard";
import { Choice } from "@/components/tools/kit/fields";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { IS_APP } from "@/lib/app/target";
import { trackCopy } from "@/lib/analytics";
import { readImageInfo } from "@/lib/pdf/image-info";
import { createOcr, type OcrEngine, type OcrLanguage } from "@/lib/pdf/ocr";
import { loadOps, loadTextOps, preloadOps, preloadTextOps } from "@/lib/pdf/lazy";
import type { OcrPage } from "@/lib/pdf/ocr-layer";
import { MAX_CANVAS_PIXELS, pageSize, releaseCanvas, renderPage } from "@/lib/pdf/render";
import { baseName, errorMessage, readFile, sniff, toEmbeddableImage } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ProgressBar, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    language: "Belgenin dili",
    tur: "Türkçe",
    eng: "İngilizce",
    both: "Türkçe + İngilizce",
    action: "Metni tanı",
    cancel: "Durdur",
    loading: "Tanıma motoru ve dil verisi yükleniyor…",
    page: (n: number, total: number) => `Sayfa ${n} / ${total} okunuyor…`,
    building: "Aranabilir PDF hazırlanıyor…",
    note: "İlk kullanımda dil verisi (birkaç MB) indirilir; belgeniz cihazınızdan çıkmaz.",
    copy: "Metni kopyala",
    copied: "Kopyalandı",
    nothing: "Sayfalarda tanınabilen yazı bulunamadı. Taramanın net ve düz olduğundan emin olun.",
    text: "Tanınan metin",
    suffix: "ocr",
  },
  en: {
    language: "Language of the document",
    tur: "Turkish",
    eng: "English",
    both: "Turkish + English",
    action: "Recognise text",
    cancel: "Stop",
    loading: "Loading the recognition engine and language data…",
    page: (n: number, total: number) => `Reading page ${n} of ${total}…`,
    building: "Building the searchable PDF…",
    note: "The language data (a few MB) is downloaded on first use; your document stays on your device.",
    copy: "Copy text",
    copied: "Copied",
    nothing: "No readable text was found on the pages. Make sure the scan is sharp and straight.",
    text: "Recognised text",
    suffix: "ocr",
  },
};

/** Scans are read at 300 dpi; photos at their own resolution. */
const OCR_SCALE = 300 / 72;

interface Recognised {
  text: string;
  pdf: Uint8Array;
}

function Recognizer({
  file,
  source,
  labels,
  locale,
  onReset,
}: {
  file: PdfFile;
  /** Set when the PDF was made from a photo: its own name and pixel width. */
  source: { name: string; pixels: number } | null;
  labels: PdfLabels;
  locale: ToolProps["locale"];
  onReset: () => void;
}) {
  const t = T[locale];
  const [language, setLanguage] = useState<OcrLanguage>(locale === "tr" ? "tur" : "eng");
  const [phase, setPhase] = useState("");
  const [copied, setCopied] = useState(false);
  const job = useJob<Recognised>("ocr-pdf", labels);
  const engine = useRef<OcrEngine | null>(null);

  useEffect(() => {
    const holder = engine;
    return () => void holder.current?.terminate();
  }, []);

  const stop = () => {
    void engine.current?.terminate();
    engine.current = null;
    job.reset();
  };

  const run = () =>
    job.start(async (progress) => {
      const total = file.pageCount;
      setPhase(t.loading);
      const ocr = await createOcr(language);
      engine.current = ocr;
      const pages: OcrPage[] = [];
      const texts: string[] = [];
      try {
        for (let n = 1; n <= total; n += 1) {
          setPhase(t.page(n, total));
          const size = await pageSize(file.doc, n);
          const wanted = source ? source.pixels / size.width : OCR_SCALE;
          const { canvas, scale } = await renderPage(file.doc, n, { scale: Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (size.width * size.height))) });
          const result = await ocr.recognize(canvas, (fraction) => progress(n - 1 + fraction, total + 0.2));
          releaseCanvas(canvas);
          texts.push(result.text.trim());
          pages.push({
            page: n - 1,
            words: result.words
              .filter((w) => w.confidence >= 15)
              .map((w) => ({ text: w.text, x0: w.x0 / scale, y0: w.y0 / scale, x1: w.x1 / scale, y1: w.y1 / scale })),
          });
        }
      } finally {
        void ocr.terminate();
        engine.current = null;
      }
      setPhase(t.building);
      const { addTextLayer, fetchFont } = await loadTextOps();
      const pdf = await addTextLayer({ bytes: file.bytes, password: file.password }, pages, fetchFont);
      progress(1, 1);
      return { text: texts.map((text, i) => (total > 1 ? `--- ${labels.page(i + 1)} ---\n\n${text}` : text)).join("\n\n\n"), pdf };
    });

  const name = baseName(source?.name ?? file.name);
  const result = job.state.status === "done" ? job.state.result : null;
  const copy = async () => {
    // If the clipboard refuses, the text stays selectable below.
    if (!result || !(await copyPlain(result.text))) return;
    trackCopy("ocr-pdf", "table");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const textView = (text: string) =>
    text.replace(/---[^\n]*---/g, "").trim() ? (
      <ToolCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-base font-semibold tracking-normal">{t.text}</h2>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => void copy()}>
            <Icon name={copied ? "check" : "copy"} size={16} />
            {copied ? t.copied : t.copy}
          </button>
        </div>
        <p className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-md border border-line bg-paper p-4 text-[0.9375rem] leading-relaxed">{text}</p>
      </ToolCard>
    ) : (
      <Notice tone="warn">
        <p>{t.nothing}</p>
      </Notice>
    );

  return (
    <>
      <ToolCard>
        <Choice
          legend={t.language}
          value={language}
          onChange={(v) => {
            job.reset();
            setLanguage(v);
          }}
          options={[
            { value: "tur", label: t.tur },
            { value: "eng", label: t.eng },
            { value: "tur+eng", label: t.both },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={job.busy} onClick={run}>
            <Icon name="type" size={18} />
            {t.action}
          </button>
          {job.busy ? (
            <button type="button" className="btn btn-ghost" onClick={stop}>
              <Icon name="close" size={16} />
              {t.cancel}
            </button>
          ) : (
            <span className="text-sm text-ink-3">{t.note}</span>
          )}
        </div>
        {job.state.status === "running" ? <ProgressBar value={job.state.progress} label={phase || labels.processing} /> : null}
        {job.state.status === "error" ? (
          <Notice tone="error">
            <p>{job.state.message}</p>
          </Notice>
        ) : null}
      </ToolCard>
      {result ? (
        <>
          <ResultPanel
            files={[
              { name: `${name}-${t.suffix}.pdf`, bytes: result.pdf, type: "application/pdf" },
              { name: `${name}-${t.suffix}.txt`, bytes: new TextEncoder().encode(`﻿${result.text.replace(/\n/g, "\r\n")}`), type: "text/plain" },
            ]}
            zipName={`${name}-${t.suffix}.zip`}
            toolId="ocr-pdf"
            labels={labels}
            locale={locale}
            onStartOver={onReset}
          />
          {/* The text is the same result as the files above: one paywall covers both. */}
          {IS_APP ? <ResultGate kind="file" quiet>{textView(result.text)}</ResultGate> : textView(result.text)}
        </>
      ) : null}
    </>
  );
}

export default function OcrPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  const [photo, setPhoto] = useState<{ name: string; pixels: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // A photo is placed on a page of its own size first, then read like a scan.
  const open = async (file: File) => {
    setProblem(null);
    preloadTextOps();
    const bytes = await readFile(file);
    const kind = sniff(bytes);
    if (kind === "pdf" || !kind) {
      setPhoto(null);
      return pdf.open(file);
    }
    try {
      const image = await toEmbeddableImage(bytes, kind);
      const info = readImageInfo(image);
      const { imagesToPdf } = await loadOps();
      const page = await imagesToPdf([image], { page: "fit", orientation: "auto", margin: 0 });
      setPhoto({ name: file.name, pixels: info ? (info.orientation >= 5 ? info.height : info.width) : 2000 });
      // Keeps the photo's own name in the file bar; the contents are now a PDF.
      await pdf.open(new File([page as Uint8Array<ArrayBuffer>], file.name, { type: "application/pdf" }));
    } catch (error) {
      setProblem(errorMessage(error, labels));
    }
  };

  const reset = () => {
    setPhoto(null);
    pdf.reset();
  };
  return (
    <div className="space-y-4">
      {problem ? (
        <Notice tone="error">
          <p>{problem}</p>
        </Notice>
      ) : null}
      <SingleFileTool
        labels={labels}
        locale={locale}
        pdf={{ ...pdf, open, reset }}
        accept="pdf-or-image"
      >
        {(file) => <Recognizer key={file.name + file.size} file={file} source={photo} labels={labels} locale={locale} onReset={reset} />}
      </SingleFileTool>
    </div>
  );
}
