"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice } from "@/components/tools/kit/fields";
import { Icon } from "@/components/ui/Icon";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { MIN_CROP, type Margins } from "@/lib/pdf/plans";
import { mmToPt, ptToMm } from "@/lib/pdf/units";
import { pageSize, releaseCanvas, renderPage, type PageSize } from "@/lib/pdf/render";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    hint: "Çerçevenin kenarlarını ya da köşelerini sürükleyin, çerçeveyi taşıyın ya da kenar boşluklarını milimetre olarak yazın.",
    top: "Üst",
    right: "Sağ",
    bottom: "Alt",
    left: "Sol",
    auto: "Boş kenarları bul",
    reset: "Sıfırla",
    scope: "Uygula",
    all: "Tüm sayfalara",
    current: "Yalnızca bu sayfaya",
    previous: "Önceki sayfa",
    next: "Sonraki sayfa",
    action: "Kırp",
    tooSmall: "Bu kenar boşlukları sayfada yeterli alan bırakmıyor.",
    suffix: "kirpildi",
    frame: "Kırpma çerçevesi",
  },
  en: {
    hint: "Drag the frame's edges or corners, move the frame, or type the margins in millimetres.",
    top: "Top",
    right: "Right",
    bottom: "Bottom",
    left: "Left",
    auto: "Find blank margins",
    reset: "Reset",
    scope: "Apply to",
    all: "All pages",
    current: "This page only",
    previous: "Previous page",
    next: "Next page",
    action: "Crop",
    tooSmall: "These margins leave too little of the page.",
    suffix: "cropped",
    frame: "Crop frame",
  },
};

const ZERO: Margins = { top: 0, right: 0, bottom: 0, left: 0 };
type Edge = keyof Margins;
type Handle = Edge | "top-left" | "top-right" | "bottom-left" | "bottom-right" | "move";

const fmtMm = (pt: number, locale: ToolProps["locale"]) => {
  const text = String(Math.round(ptToMm(pt) * 10) / 10);
  return locale === "tr" ? text.replace(".", ",") : text;
};

/** A margin in millimetres; keeps what is typed while focused, follows the frame otherwise. */
function MarginField({ label, value, locale, onChange }: { label: string; value: number; locale: ToolProps["locale"]; onChange: (pt: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="control pr-10"
          value={text ?? fmtMm(value, locale)}
          onFocus={() => setText(fmtMm(value, locale))}
          onBlur={() => setText(null)}
          onChange={(event) => {
            setText(event.target.value);
            const mm = Number(event.target.value.replace(",", "."));
            if (event.target.value.trim() !== "" && Number.isFinite(mm) && mm >= 0) onChange(mmToPt(mm));
          }}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-3">mm</span>
      </div>
    </div>
  );
}

/** Margins of the area that holds content, found on a coarse rendering. */
async function blankMargins(file: PdfFile, pageNumber: number): Promise<Margins> {
  const { canvas, scale } = await renderPage(file.doc, pageNumber, { scale: 0.75 });
  const context = canvas.getContext("2d")!;
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i] < 235 || data[i + 1] < 235 || data[i + 2] < 235) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  releaseCanvas(canvas);
  if (x1 < 0) return ZERO;
  const pad = 6;
  const pt = (px: number) => Math.max(0, px / scale - pad);
  return { top: pt(y0), left: pt(x0), bottom: pt(height - 1 - y1), right: pt(width - 1 - x1) };
}

function Cropper({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState<PageSize | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [margins, setMargins] = useState<Margins>(ZERO);
  const [scope, setScope] = useState<"all" | "current">("all");
  const job = useJob<Uint8Array>("crop-pdf", labels);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ handle: Handle; x: number; y: number; start: Margins; scale: number } | null>(null);

  useEffect(() => {
    let live = true;
    void pageSize(file.doc, index + 1).then((s) => live && setSize(s));
    void file.thumbs.get(index + 1, 560).then((url) => live && setPreview(url));
    return () => {
      live = false;
    };
  }, [file, index]);

  const update = (next: Margins) => {
    job.reset();
    setMargins(next);
  };
  const width = size?.width ?? 595;
  const height = size?.height ?? 842;
  const valid = width - margins.left - margins.right >= MIN_CROP && height - margins.top - margins.bottom >= MIN_CROP;

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const box = stage.current?.getBoundingClientRect();
    const handle = (event.target as HTMLElement).dataset.handle as Handle | undefined;
    if (!box || !handle) return;
    event.preventDefault();
    event.stopPropagation();
    (event.target as Element).setPointerCapture(event.pointerId);
    drag.current = { handle, x: event.clientX, y: event.clientY, start: margins, scale: box.width / width };
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (event.clientX - d.x) / d.scale;
    const dy = (event.clientY - d.y) / d.scale;
    const m = { ...d.start };
    const clampX = (v: number, other: number) => Math.max(0, Math.min(v, width - other - MIN_CROP));
    const clampY = (v: number, other: number) => Math.max(0, Math.min(v, height - other - MIN_CROP));
    if (d.handle === "move") {
      const w = width - d.start.left - d.start.right;
      const h = height - d.start.top - d.start.bottom;
      m.left = Math.max(0, Math.min(d.start.left + dx, width - w));
      m.right = width - w - m.left;
      m.top = Math.max(0, Math.min(d.start.top + dy, height - h));
      m.bottom = height - h - m.top;
    } else {
      if (d.handle.includes("left")) m.left = clampX(d.start.left + dx, d.start.right);
      if (d.handle.includes("right")) m.right = clampX(d.start.right - dx, d.start.left);
      if (d.handle.includes("top")) m.top = clampY(d.start.top + dy, d.start.bottom);
      if (d.handle.includes("bottom")) m.bottom = clampY(d.start.bottom - dy, d.start.top);
    }
    update(m);
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const pct = (v: number, of: number) => `${(100 * v) / of}%`;
  const field = (edge: Edge, label: string) => (
    <MarginField key={edge} label={label} value={margins[edge]} locale={locale} onChange={(pt) => update({ ...margins, [edge]: pt })} />
  );
  const handle = (name: Handle, className: string) => (
    <span
      key={name}
      data-handle={name}
      onPointerDown={onPointerDown}
      className={`absolute size-4 touch-none rounded-sm border-2 border-cobalt bg-surface ${className}`}
      aria-hidden="true"
    />
  );

  const run = () =>
    job.start(async () => (await loadOps()).cropPdf({ bytes: file.bytes, password: file.password }, margins, scope === "current" ? [index] : undefined));

  return (
    <>
      <ToolCard>
        <p className="text-sm text-ink-2">{t.hint}</p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div>
            <div
              ref={stage}
              className="relative mx-auto w-full max-w-[560px] select-none bg-sunken"
              style={{ aspectRatio: `${width} / ${height}` }}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- local object URL
                <img src={preview} alt={labels.thumbnailAlt(index + 1)} className="absolute inset-0 size-full" draggable={false} />
              ) : null}
              {/* The dimmed area outside the frame, clipped to the page. */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div
                  className="absolute"
                  style={{
                    left: pct(margins.left, width),
                    top: pct(margins.top, height),
                    right: pct(margins.right, width),
                    bottom: pct(margins.bottom, height),
                    boxShadow: "0 0 0 9999px color-mix(in srgb, #0f1828 50%, transparent)",
                  }}
                />
              </div>
              <div
                role="group"
                aria-label={t.frame}
                data-handle="move"
                onPointerDown={onPointerDown}
                className="absolute cursor-move touch-none outline outline-2 outline-cobalt"
                style={{
                  left: pct(margins.left, width),
                  top: pct(margins.top, height),
                  right: pct(margins.right, width),
                  bottom: pct(margins.bottom, height),
                }}
              >
                {handle("top-left", "-left-2 -top-2 cursor-nwse-resize")}
                {handle("top-right", "-right-2 -top-2 cursor-nesw-resize")}
                {handle("bottom-left", "-bottom-2 -left-2 cursor-nesw-resize")}
                {handle("bottom-right", "-bottom-2 -right-2 cursor-nwse-resize")}
                {handle("top", "-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize")}
                {handle("bottom", "-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize")}
                {handle("left", "-left-2 top-1/2 -translate-y-1/2 cursor-ew-resize")}
                {handle("right", "-right-2 top-1/2 -translate-y-1/2 cursor-ew-resize")}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-center gap-2">
              <button type="button" className="btn btn-ghost btn-sm" aria-label={t.previous} disabled={index === 0} onClick={() => setIndex(index - 1)}>
                <Icon name="arrow-left" size={16} />
              </button>
              <span className="text-sm tabular-nums text-ink-2">
                {labels.page(index + 1)} / {file.pageCount}
              </span>
              <button type="button" className="btn btn-ghost btn-sm" aria-label={t.next} disabled={index >= file.pageCount - 1} onClick={() => setIndex(index + 1)}>
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
          <div className="space-y-5">
            <div className="grid max-w-sm grid-cols-2 gap-3">
              {field("top", t.top)}
              {field("bottom", t.bottom)}
              {field("left", t.left)}
              {field("right", t.right)}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => void blankMargins(file, index + 1).then(update)}>
                <Icon name="sparkle" size={16} />
                {t.auto}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => update(ZERO)}>
                <Icon name="undo" size={16} />
                {t.reset}
              </button>
            </div>
            <Choice
              legend={t.scope}
              value={scope}
              onChange={(v) => {
                job.reset();
                setScope(v);
              }}
              options={[
                { value: "all", label: t.all },
                { value: "current", label: t.current },
              ]}
            />
            <ActionArea job={job.state} label={t.action} icon="square" disabled={!valid} onRun={run} labels={labels} note={valid ? undefined : t.tooSmall} />
          </div>
        </div>
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="crop-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function CropPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Cropper key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
