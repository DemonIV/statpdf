"use client";

import { useEffect, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice } from "@/components/tools/kit/fields";
import { canvasToBytes, MAX_CANVAS_PIXELS, pageSize, releaseCanvas, renderPage, type PageSize } from "@/lib/pdf/render";
import { parsePageRanges } from "@/lib/parse";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, RangeField, ResultPanel, SingleFileTool, ToolCard, type OutputFile } from "./kit/ui";

const T = {
  tr: {
    format: "Biçim",
    dpi: "Çözünürlük",
    dpiScreen: "72 DPI · ekran",
    dpiNormal: "150 DPI · genel",
    dpiPrint: "300 DPI · baskı",
    scope: "Sayfalar",
    all: "Tüm sayfalar",
    some: "Seçtiğim sayfalar",
    pixels: (w: number, h: number) => `İlk sayfa ${w} × ${h} piksel olacak`,
    action: "Görsellere dönüştür",
    page: "sayfa",
    zip: "gorseller",
  },
  en: {
    format: "Format",
    dpi: "Resolution",
    dpiScreen: "72 DPI · screen",
    dpiNormal: "150 DPI · general",
    dpiPrint: "300 DPI · print",
    scope: "Pages",
    all: "All pages",
    some: "Chosen pages",
    pixels: (w: number, h: number) => `The first page will be ${w} × ${h} pixels`,
    action: "Convert to images",
    page: "page",
    zip: "images",
  },
};

type Format = "jpg" | "png";

/** The image size a page gets at `dpi`, after the canvas size limit. */
function pixelSize(size: PageSize, dpi: number): [number, number] {
  const scale = Math.min(dpi / 72, Math.sqrt(MAX_CANVAS_PIXELS / (size.width * size.height)));
  return [Math.floor(size.width * scale), Math.floor(size.height * scale)];
}
type Dpi = "72" | "150" | "300";

function Converter({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [format, setFormat] = useState<Format>("jpg");
  const [dpi, setDpi] = useState<Dpi>("150");
  const [scope, setScope] = useState<"all" | "some">("all");
  const [range, setRange] = useState("1");
  const job = useJob<OutputFile[]>("pdf-to-image", labels);
  const [first, setFirst] = useState<PageSize | null>(null);
  useEffect(() => {
    let live = true;
    void pageSize(file.doc, 1).then((size) => live && setFirst(size));
    return () => {
      live = false;
    };
  }, [file]);

  const chosen = scope === "all" ? Array.from({ length: file.pageCount }, (_, i) => i) : parsePageRanges(range, file.pageCount);
  const pages = chosen ? [...new Set(chosen)] : null;
  const digits = String(file.pageCount).length;
  const change = <V,>(set: (v: V) => void) => (value: V) => {
    job.reset();
    set(value);
  };

  const run = () =>
    pages &&
    job.start(async (progress) => {
      const type = format === "png" ? "image/png" : "image/jpeg";
      const out: OutputFile[] = [];
      for (const [i, index] of pages.entries()) {
        const { canvas } = await renderPage(file.doc, index + 1, { scale: Number(dpi) / 72 });
        const bytes = await canvasToBytes(canvas, type, 0.9);
        releaseCanvas(canvas);
        const number = String(index + 1).padStart(digits, "0");
        out.push({ name: outputName(file.name, `${t.page}-${number}`, format), bytes, type });
        progress(i + 1, pages.length);
      }
      return out;
    });

  return (
    <>
      <ToolCard>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Choice
            legend={t.format}
            value={format}
            onChange={change(setFormat)}
            options={[
              { value: "jpg", label: "JPG" },
              { value: "png", label: "PNG" },
            ]}
          />
          <Choice
            legend={t.dpi}
            value={dpi}
            onChange={change(setDpi)}
            options={[
              { value: "72", label: t.dpiScreen },
              { value: "150", label: t.dpiNormal },
              { value: "300", label: t.dpiPrint },
            ]}
          />
        </div>
        <Choice
          legend={t.scope}
          value={scope}
          onChange={change(setScope)}
          options={[
            { value: "all", label: t.all },
            { value: "some", label: t.some },
          ]}
        />
        {scope === "some" ? <RangeField value={range} onChange={change(setRange)} pageCount={file.pageCount} labels={labels} /> : null}
        <ActionArea
          job={job.state}
          label={t.action}
          icon="image"
          disabled={!pages || pages.length === 0}
          onRun={run}
          labels={labels}
          note={first ? t.pixels(...pixelSize(first, Number(dpi))) : undefined}
        />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel files={job.state.result} zipName={outputName(file.name, t.zip, "zip")} toolId="pdf-to-image" labels={labels} locale={locale} onStartOver={onReset} />
      ) : null}
    </>
  );
}

export default function PdfToImage({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Converter key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
