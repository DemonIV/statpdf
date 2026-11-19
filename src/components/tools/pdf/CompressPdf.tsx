"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Notice } from "@/components/tools/kit/results";
import { formatBytes } from "@/lib/format";
import type { RasterPage } from "@/lib/pdf/images";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { canvasToBytes, pageSize, releaseCanvas, renderPage } from "@/lib/pdf/render";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

type Level = "light" | "screen" | "ebook" | "print";

const STRONG: Record<Exclude<Level, "light">, { dpi: number; quality: number }> = {
  screen: { dpi: 72, quality: 0.55 },
  ebook: { dpi: 150, quality: 0.68 },
  print: { dpi: 300, quality: 0.8 },
};

const T = {
  tr: {
    level: "Sıkıştırma düzeyi",
    levels: {
      light: ["Hafif (kayıpsız)", "Görünüm değişmez, metin seçilebilir kalır. Kazanç genellikle %5–20."],
      screen: ["Güçlü · ekran (72 DPI)", "En küçük dosya; ekranda okumak için."],
      ebook: ["Güçlü · e-kitap (150 DPI)", "Taranmış belgeler için iyi denge."],
      print: ["Güçlü · baskı (300 DPI)", "Baskı kalitesi; kazanç daha az."],
    } as Record<Level, [string, string]>,
    strongNote: "Güçlü sıkıştırma sayfaları görsele çevirir: metin seçilemez ve aranamaz, bağlantılar çalışmaz.",
    action: "Sıkıştır",
    change: (before: string, after: string, percent: number) => `${before} → ${after} (%${percent} daha küçük)`,
    noGain: (before: string, after: string) => `${before} → ${after}`,
    biggerStrong: "Güçlü sıkıştırma bu dosyayı küçültmedi; metin ağırlıklı belgelerde böyle olur. Hafif sıkıştırmayı deneyin.",
    biggerLight: "Dosya zaten iyi sıkıştırılmış; kayıpsız yöntemle daha fazla küçülmüyor. Taranmış bir belgeyse güçlü sıkıştırmayı deneyin.",
    suffix: "sikistirildi",
  },
  en: {
    level: "Compression level",
    levels: {
      light: ["Light (lossless)", "Looks the same and text stays selectable. Usually saves 5–20%."],
      screen: ["Strong · screen (72 DPI)", "Smallest file; for reading on screen."],
      ebook: ["Strong · e-book (150 DPI)", "A good balance for scanned documents."],
      print: ["Strong · print (300 DPI)", "Print quality; saves less."],
    } as Record<Level, [string, string]>,
    strongNote: "Strong compression turns pages into images: text can no longer be selected or searched, and links stop working.",
    action: "Compress",
    change: (before: string, after: string, percent: number) => `${before} → ${after} (${percent}% smaller)`,
    noGain: (before: string, after: string) => `${before} → ${after}`,
    biggerStrong: "Strong compression did not make this file smaller, as happens with text-heavy documents. Try light compression.",
    biggerLight: "The file is already well compressed and lossless methods cannot shrink it further. If it is a scan, try strong compression.",
    suffix: "compressed",
  },
};

interface Outcome {
  bytes: Uint8Array;
  before: number;
  after: number;
  level: Level;
}

function Compressor({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [level, setLevel] = useState<Level>("light");
  const job = useJob<Outcome>("compress-pdf", labels);
  const source = { bytes: file.bytes, password: file.password };

  const run = () =>
    job.start(async (progress): Promise<Outcome> => {
      const { optimizePdf, rasterPdf, readMetadata } = await loadOps();
      if (level === "light") {
        const result = await optimizePdf(source, progress);
        return { ...result, level };
      }
      const { dpi, quality } = STRONG[level];
      const pages: RasterPage[] = [];
      for (let n = 1; n <= file.pageCount; n += 1) {
        const size = await pageSize(file.doc, n);
        const { canvas } = await renderPage(file.doc, n, { scale: dpi / 72 });
        pages.push({ bytes: await canvasToBytes(canvas, "image/jpeg", quality), width: size.width, height: size.height });
        releaseCanvas(canvas);
        progress(n, file.pageCount + 1);
      }
      const meta = await readMetadata(source);
      const bytes = await rasterPdf(pages, { Title: meta.title, Author: meta.author, Subject: meta.subject, Keywords: meta.keywords });
      return { bytes, before: file.bytes.length, after: bytes.length, level };
    });

  const outcome = job.state.status === "done" ? job.state.result : null;
  const smaller = outcome ? outcome.after < outcome.before : false;
  const size = (n: number) => formatBytes(n, locale);

  return (
    <>
      <ToolCard>
        <fieldset>
          <legend className="field-label">{t.level}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(t.levels) as Level[]).map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 hover:border-ink-3 has-checked:border-cobalt has-checked:bg-cobalt-wash"
              >
                <input
                  type="radio"
                  name="level"
                  className="mt-1 accent-[var(--cobalt)]"
                  checked={level === key}
                  onChange={() => {
                    job.reset();
                    setLevel(key);
                  }}
                />
                <span>
                  <span className="block text-sm font-medium text-ink">{t.levels[key][0]}</span>
                  <span className="block text-sm text-ink-3">{t.levels[key][1]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {level !== "light" ? (
          <Notice tone="warn">
            <p>{t.strongNote}</p>
          </Notice>
        ) : null}
        <ActionArea job={job.state} label={t.action} icon="download" onRun={run} labels={labels} />
      </ToolCard>
      {outcome && !smaller ? (
        <Notice tone="warn">
          <p>{outcome.level === "light" ? t.biggerLight : t.biggerStrong}</p>
        </Notice>
      ) : null}
      {outcome ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: outcome.bytes, type: "application/pdf" }]}
          toolId="compress-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        >
          {smaller
            ? t.change(size(outcome.before), size(outcome.after), Math.round((100 * (outcome.before - outcome.after)) / outcome.before))
            : t.noGain(size(outcome.before), size(outcome.after))}
        </ResultPanel>
      ) : null}
    </>
  );
}

export default function CompressPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Compressor key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
