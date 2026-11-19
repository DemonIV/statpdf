"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice, TextField } from "@/components/tools/kit/fields";
import { Notice } from "@/components/tools/kit/results";
import { readImageInfo } from "@/lib/pdf/image-info";
import { loadTextOps, preloadTextOps } from "@/lib/pdf/lazy";
import type { WatermarkOptions } from "@/lib/pdf/stamp";
import { parsePageRanges } from "@/lib/parse";
import { ColorChoice, Slider } from "./kit/controls";
import { errorMessage, outputName, readFile, sniff, toEmbeddableImage } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { PreviewImage, useLivePreview } from "./kit/preview";
import { ActionArea, FileDrop, RangeField, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const COLORS = ["#5f6c85", "#cf3a32", "#2747c7", "#16233b"] as const;

const T = {
  tr: {
    kind: "Filigran türü",
    text: "Metin",
    image: "Görsel",
    content: "Filigran metni",
    defaultText: "GİZLİDİR",
    size: "Yazı boyutu",
    color: "Renk",
    colorNames: ["Gri", "Kırmızı", "Mavi", "Lacivert"],
    custom: "Diğer",
    logo: "Logo ya da görsel",
    changeLogo: "Görseli değiştir",
    scale: "Genişlik (sayfanın)",
    opacity: "Saydamlık",
    angle: "Açı",
    layout: "Yerleşim",
    center: "Ortada tek",
    tile: "Sayfaya döşe",
    scope: "Sayfalar",
    all: "Tüm sayfalar",
    some: "Seçtiğim sayfalar",
    preview: "Önizleme",
    previewAlt: "Filigranlı sayfanın önizlemesi",
    action: "Filigran ekle",
    needImage: "Bir PNG ya da JPG görsel seçin; saydam PNG en iyi sonucu verir.",
    suffix: "filigranli",
  },
  en: {
    kind: "Watermark type",
    text: "Text",
    image: "Image",
    content: "Watermark text",
    defaultText: "CONFIDENTIAL",
    size: "Font size",
    color: "Colour",
    colorNames: ["Grey", "Red", "Blue", "Navy"],
    custom: "Other",
    logo: "Logo or image",
    changeLogo: "Change image",
    scale: "Width (of the page)",
    opacity: "Transparency",
    angle: "Angle",
    layout: "Layout",
    center: "Once, centred",
    tile: "Tiled over the page",
    scope: "Pages",
    all: "All pages",
    some: "Chosen pages",
    preview: "Preview",
    previewAlt: "Preview of the watermarked page",
    action: "Add watermark",
    needImage: "Choose a PNG or JPG image; a transparent PNG works best.",
    suffix: "watermarked",
  },
};

function Watermarker({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [kind, setKind] = useState<"text" | "image">("text");
  const [text, setText] = useState(t.defaultText);
  const [size, setSize] = useState(64);
  const [color, setColor] = useState<string>(COLORS[1]);
  const [image, setImage] = useState<{ name: string; bytes: Uint8Array; format: "png" | "jpg" } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [scale, setScale] = useState(40);
  // Transparency as the user sets it: 75% transparent means 25% opaque.
  const [transparency, setTransparency] = useState(75);
  const [angle, setAngle] = useState(45);
  const [layout, setLayout] = useState<"center" | "tile">("center");
  const [scope, setScope] = useState<"all" | "some">("all");
  const [range, setRange] = useState("1");
  const job = useJob<Uint8Array>("watermark-pdf", labels);

  const pages = scope === "all" ? null : parsePageRanges(range, file.pageCount);
  const rangeValid = scope === "all" || (pages !== null && pages.length > 0);
  const mark: WatermarkOptions["mark"] | null =
    kind === "text"
      ? text.trim()
        ? { kind: "text", text, font: "Arimo-Bold", size, color }
        : null
      : image
        ? { kind: "image", bytes: image.bytes, format: image.format, scale: scale / 100 }
        : null;
  const options = (mark: WatermarkOptions["mark"], fonts: WatermarkOptions["fonts"]): WatermarkOptions => ({
    mark,
    opacity: (100 - transparency) / 100,
    angle,
    layout,
    fonts,
    ...(pages ? { pages: [...new Set(pages)] } : {}),
  });

  const previewKey = JSON.stringify([kind, text, size, color, image?.name, scale, transparency, angle, layout]);
  const preview = useLivePreview(
    file,
    pages?.[0] ?? 0,
    async (single) => {
      if (!mark) return single;
      const { addWatermark, fetchFont } = await loadTextOps();
      return addWatermark({ bytes: single }, { ...options(mark, fetchFont), pages: undefined });
    },
    previewKey,
  );

  const set = <V,>(setter: (v: V) => void) => (value: V) => {
    job.reset();
    setter(value);
  };
  const chooseImage = async (files: File[]) => {
    setImageError(null);
    job.reset();
    try {
      const raw = await readFile(files[0]);
      const sniffed = sniff(raw);
      if (!sniffed || sniffed === "pdf") throw new Error("not an image");
      const bytes = await toEmbeddableImage(raw, sniffed);
      const info = readImageInfo(bytes);
      if (!info) throw new Error("not an image");
      setImage({ name: files[0].name, bytes, format: info.format });
    } catch (error) {
      setImageError(error instanceof Error && error.message === "not an image" ? labels.notImage(files[0].name) : errorMessage(error, labels));
    }
  };

  const run = () =>
    mark &&
    job.start(async () => {
      const { addWatermark, fetchFont } = await loadTextOps();
      return addWatermark({ bytes: file.bytes, password: file.password }, options(mark, fetchFont));
    });

  return (
    <>
      <ToolCard>
        <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,420px)]">
          <div className="space-y-5">
            <Choice
              legend={t.kind}
              value={kind}
              onChange={set(setKind)}
              options={[
                { value: "text", label: t.text },
                { value: "image", label: t.image },
              ]}
            />
            {kind === "text" ? (
              <>
                <TextField label={t.content} value={text} onChange={set(setText)} className="max-w-md" />
                <Slider label={t.size} value={size} onChange={set(setSize)} min={16} max={160} format={(v) => `${v} pt`} />
                <ColorChoice legend={t.color} value={color} onChange={set(setColor)} colors={COLORS} names={t.colorNames} customLabel={t.custom} />
              </>
            ) : (
              <>
                <div>
                  <p className="field-label">{t.logo}</p>
                  {image ? <p className="mb-2 text-sm text-ink-2">{image.name}</p> : <p className="mb-2 text-sm text-ink-3">{t.needImage}</p>}
                  <FileDrop accept="image" compact onFiles={(f) => void chooseImage(f)} labels={labels} title={image ? t.changeLogo : undefined} />
                  {imageError ? <p className="field-hint text-danger">{imageError}</p> : null}
                </div>
                <Slider label={t.scale} value={scale} onChange={set(setScale)} min={10} max={100} format={(v) => (locale === "tr" ? `%${v}` : `${v}%`)} />
              </>
            )}
            <Slider label={t.opacity} value={transparency} onChange={set(setTransparency)} min={0} max={95} step={5} format={(v) => (locale === "tr" ? `%${v}` : `${v}%`)} />
            <Slider label={t.angle} value={angle} onChange={set(setAngle)} min={-90} max={90} step={5} format={(v) => `${v}°`} />
            <Choice
              legend={t.layout}
              value={layout}
              onChange={set(setLayout)}
              options={[
                { value: "center", label: t.center },
                { value: "tile", label: t.tile },
              ]}
            />
            <Choice
              legend={t.scope}
              value={scope}
              onChange={set(setScope)}
              options={[
                { value: "all", label: t.all },
                { value: "some", label: t.some },
              ]}
            />
            {scope === "some" ? <RangeField value={range} onChange={set(setRange)} pageCount={file.pageCount} labels={labels} /> : null}
          </div>
          <div>
            <p className="field-label">{t.preview}</p>
            <PreviewImage url={preview.url} busy={preview.busy} alt={t.previewAlt} />
          </div>
        </div>
        {kind === "image" && !image ? (
          <Notice>
            <p>{t.needImage}</p>
          </Notice>
        ) : null}
        <ActionArea job={job.state} label={t.action} icon="type" disabled={!mark || !rangeValid} onRun={run} labels={labels} />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="watermark-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function WatermarkPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadTextOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Watermarker key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
