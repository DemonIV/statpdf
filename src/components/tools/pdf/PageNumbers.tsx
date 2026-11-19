"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice, NumberField, SelectField } from "@/components/tools/kit/fields";
import { loadTextOps, preloadTextOps } from "@/lib/pdf/lazy";
import { pageNumberText, type NumberFormat } from "@/lib/pdf/numbering";
import type { PageNumberOptions } from "@/lib/pdf/stamp";
import { mmToPt } from "@/lib/pdf/units";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { PreviewImage, useLivePreview } from "./kit/preview";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    vertical: "Konum",
    top: "Üst",
    bottom: "Alt",
    horizontal: "Hizalama",
    left: "Sol",
    center: "Orta",
    right: "Sağ",
    format: "Biçim",
    word: "Sayfa",
    numerals: "Rakamlar",
    arabic: "1, 2, 3",
    roman: "i, ii, iii",
    start: "Başlangıç numarası",
    first: "Numaralandırmaya şu sayfadan başla",
    firstHint: (n: number) => `Önceki ${n} sayfa numarasız kalır.`,
    size: "Yazı boyutu",
    margin: "Kenardan uzaklık",
    font: "Yazı tipi",
    sans: "Arial benzeri",
    serif: "Times benzeri",
    preview: "Önizleme",
    previewAlt: "Numaralı ilk sayfanın önizlemesi",
    action: "Numaraları ekle",
    invalid: "Geçerli bir sayı girin.",
    suffix: "numarali",
  },
  en: {
    vertical: "Position",
    top: "Top",
    bottom: "Bottom",
    horizontal: "Alignment",
    left: "Left",
    center: "Centre",
    right: "Right",
    format: "Format",
    word: "Page",
    numerals: "Numerals",
    arabic: "1, 2, 3",
    roman: "i, ii, iii",
    start: "First number",
    first: "Start numbering on page",
    firstHint: (n: number) => `The ${n} pages before it stay unnumbered.`,
    size: "Font size",
    margin: "Distance from the edge",
    font: "Font",
    sans: "Arial-like",
    serif: "Times-like",
    preview: "Preview",
    previewAlt: "Preview of the first numbered page",
    action: "Add page numbers",
    invalid: "Enter a valid number.",
    suffix: "numbered",
  },
};

const int = (text: string, min: number, max: number) => {
  const n = Number(text);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

function Numberer({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [vertical, setVertical] = useState<PageNumberOptions["vertical"]>("bottom");
  const [horizontal, setHorizontal] = useState<PageNumberOptions["horizontal"]>("center");
  const [format, setFormat] = useState<NumberFormat>("n");
  const [numerals, setNumerals] = useState<PageNumberOptions["numerals"]>("arabic");
  const [start, setStart] = useState("1");
  const [first, setFirst] = useState("1");
  const [size, setSize] = useState("11");
  const [margin, setMargin] = useState("12");
  const [family, setFamily] = useState<"sans" | "serif">("sans");
  const job = useJob<Uint8Array>("page-numbers", labels);

  const startN = int(start, numerals === "roman" ? 1 : 0, 9999);
  const firstN = int(first, 1, file.pageCount);
  const sizeN = Number(size.replace(",", "."));
  const marginN = Number(margin.replace(",", "."));
  const valid = startN !== null && firstN !== null && sizeN >= 4 && sizeN <= 72 && marginN >= 0 && marginN <= 100;

  const options = (fonts: PageNumberOptions["fonts"]): PageNumberOptions => ({
    vertical,
    horizontal,
    margin: mmToPt(marginN),
    format,
    label: t.word,
    numerals,
    start: startN ?? 1,
    firstPage: (firstN ?? 1) - 1,
    size: sizeN,
    color: "#1a1a1a",
    font: family === "serif" ? "Tinos-Regular" : "Arimo-Regular",
    fonts,
  });
  const total = (startN ?? 1) + (file.pageCount - (firstN ?? 1));
  const preview = useLivePreview(
    file,
    (firstN ?? 1) - 1,
    async (single) => {
      if (!valid) return single;
      const { addPageNumbers, fetchFont } = await loadTextOps();
      return addPageNumbers({ bytes: single }, { ...options(fetchFont), firstPage: 0, total });
    },
    JSON.stringify([vertical, horizontal, format, numerals, start, first, size, margin, family]),
  );

  const set = <V,>(setter: (v: V) => void) => (value: V) => {
    job.reset();
    setter(value);
  };
  const sample = (f: NumberFormat) => pageNumberText(startN ?? 1, total, { format: f, label: t.word, numerals });
  const run = () =>
    job.start(async () => {
      const { addPageNumbers, fetchFont } = await loadTextOps();
      return addPageNumbers({ bytes: file.bytes, password: file.password }, options(fetchFont));
    });

  return (
    <>
      <ToolCard>
        <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,420px)]">
          <div className="space-y-5">
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Choice
                legend={t.vertical}
                value={vertical}
                onChange={set(setVertical)}
                options={[
                  { value: "top", label: t.top },
                  { value: "bottom", label: t.bottom },
                ]}
              />
              <Choice
                legend={t.horizontal}
                value={horizontal}
                onChange={set(setHorizontal)}
                options={[
                  { value: "left", label: t.left },
                  { value: "center", label: t.center },
                  { value: "right", label: t.right },
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <SelectField
                className="min-w-48"
                label={t.format}
                value={format}
                onChange={set(setFormat)}
                options={(["n", "n-of-total", "page-n", "page-n-of-total"] as const).map((f) => ({ value: f, label: sample(f) }))}
              />
              <Choice
                legend={t.numerals}
                value={numerals}
                onChange={set(setNumerals)}
                options={[
                  { value: "arabic", label: t.arabic },
                  { value: "roman", label: t.roman },
                ]}
              />
            </div>
            <div className="grid max-w-lg gap-4 sm:grid-cols-2">
              <NumberField label={t.start} value={start} onChange={set(setStart)} error={startN === null ? t.invalid : null} />
              <NumberField
                label={t.first}
                value={first}
                onChange={set(setFirst)}
                error={firstN === null ? labels.rangeInvalid(file.pageCount) : null}
                hint={firstN && firstN > 1 ? t.firstHint(firstN - 1) : undefined}
              />
              <NumberField label={t.size} value={size} onChange={set(setSize)} suffix="pt" error={sizeN >= 4 && sizeN <= 72 ? null : t.invalid} />
              <NumberField label={t.margin} value={margin} onChange={set(setMargin)} suffix="mm" error={marginN >= 0 && marginN <= 100 ? null : t.invalid} />
            </div>
            <Choice
              legend={t.font}
              value={family}
              onChange={set(setFamily)}
              options={[
                { value: "sans", label: t.sans },
                { value: "serif", label: t.serif },
              ]}
            />
          </div>
          <div>
            <p className="field-label">{t.preview}</p>
            <PreviewImage url={preview.url} busy={preview.busy} alt={t.previewAlt} />
          </div>
        </div>
        <ActionArea job={job.state} label={t.action} icon="type" disabled={!valid} onRun={run} labels={labels} />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="page-numbers"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function PageNumbers({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadTextOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Numberer key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
