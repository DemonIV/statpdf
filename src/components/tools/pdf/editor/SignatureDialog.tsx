"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n/config";
import { canvasToBytes } from "@/lib/pdf/render";
import { readFile, sniff } from "../kit/files";
import { CSS_FAMILY } from "./model";

// Creating a signature: drawn with a finger, mouse or pen; typed in a
// handwriting font; or uploaded as a photo, optionally with the white paper
// made transparent. It stays in memory only.

export type Signature =
  | { kind: "image"; bytes: Uint8Array; width: number; height: number }
  | { kind: "text"; text: string; color: string };

const T = {
  tr: {
    title: "İmza ekle",
    draw: "Çiz",
    type: "Yaz",
    upload: "Yükle",
    drawHint: "İmzanızı aşağıdaki alana fare, parmak ya da kalemle atın.",
    clear: "Temizle",
    name: "Adınız",
    namePlaceholder: "Ad Soyad",
    choose: "İmza görseli seç",
    removeWhite: "Beyaz arka planı kaldır",
    use: "İmzayı kullan",
    cancel: "Vazgeç",
    ink: "Mürekkep rengi",
    black: "Siyah",
    blue: "Mavi",
    area: "İmza çizim alanı",
    unreadable: "Bu dosya okunamadı. JPG ya da PNG seçin.",
  },
  en: {
    title: "Add a signature",
    draw: "Draw",
    type: "Type",
    upload: "Upload",
    drawHint: "Sign in the area below with a mouse, finger or pen.",
    clear: "Clear",
    name: "Your name",
    namePlaceholder: "Full name",
    choose: "Choose a signature image",
    removeWhite: "Remove white background",
    use: "Use signature",
    cancel: "Cancel",
    ink: "Ink colour",
    black: "Black",
    blue: "Blue",
    area: "Signature drawing area",
    unreadable: "This file could not be read. Choose a JPG or PNG.",
  },
};

const INKS = { black: "#111111", blue: "#1f3a93" } as const;

/** The smallest canvas holding every non-transparent pixel, plus a margin. */
function trim(source: HTMLCanvasElement, pad = 8): HTMLCanvasElement | null {
  const context = source.getContext("2d")!;
  const { data, width, height } = context.getImageData(0, 0, source.width, source.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad);
  y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(source, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Paper turns transparent and the ink keeps a soft edge. */
function removeWhite(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d")!;
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum > 225) data[i + 3] = 0;
    else if (lum > 165) data[i + 3] = Math.round((data[i + 3] * (225 - lum)) / 60);
  }
  context.putImageData(image, 0, 0);
}

async function toSignature(canvas: HTMLCanvasElement | null): Promise<Signature | null> {
  if (!canvas) return null;
  return { kind: "image", bytes: await canvasToBytes(canvas, "image/png"), width: canvas.width, height: canvas.height };
}

export function SignatureDialog({ open, onClose, onDone, locale }: { open: boolean; onClose: () => void; onDone: (signature: Signature) => void; locale: Locale }) {
  const t = T[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const pad = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const mid = useRef<[number, number] | null>(null);
  const [tab, setTab] = useState<"draw" | "type" | "upload">("draw");
  const [ink, setInk] = useState<keyof typeof INKS>("blue");
  const [drawn, setDrawn] = useState(false);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [white, setWhite] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  // Size the drawing pad for the screen's pixel density.
  useEffect(() => {
    const canvas = pad.current;
    if (!open || tab !== "draw" || !canvas) return;
    const density = Math.min(3, window.devicePixelRatio || 1);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const context = canvas.getContext("2d")!;
    context.scale(density, density);
    context.lineCap = "round";
    context.lineJoin = "round";
  }, [open, tab]);

  // The uploaded photo, processed as it will be used.
  useEffect(() => {
    if (!photo) return;
    let live = true;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(photo.naturalWidth, photo.naturalHeight));
    canvas.width = Math.round(photo.naturalWidth * scale);
    canvas.height = Math.round(photo.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
    if (white) removeWhite(canvas);
    canvas.toBlob((blob) => {
      if (!live || !blob) return;
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
    }, "image/png");
    return () => {
      live = false;
    };
  }, [photo, white]);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };
  const down = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    last.current = p;
    mid.current = p;
    const context = event.currentTarget.getContext("2d")!;
    context.fillStyle = INKS[ink];
    context.beginPath();
    context.arc(p[0], p[1], 1.4, 0, Math.PI * 2);
    context.fill();
    setDrawn(true);
  };
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!last.current || !mid.current) return;
    const p = point(event);
    const context = event.currentTarget.getContext("2d")!;
    // Quadratic curves through the midpoints give a smooth line.
    const m: [number, number] = [(last.current[0] + p[0]) / 2, (last.current[1] + p[1]) / 2];
    context.strokeStyle = INKS[ink];
    context.lineWidth = event.pointerType === "pen" ? 1.6 + 2.4 * (event.pressure || 0.5) : 2.6;
    context.beginPath();
    context.moveTo(mid.current[0], mid.current[1]);
    context.quadraticCurveTo(last.current[0], last.current[1], m[0], m[1]);
    context.stroke();
    last.current = p;
    mid.current = m;
  };
  const up = () => {
    last.current = null;
    mid.current = null;
  };
  const clear = () => {
    const canvas = pad.current;
    if (!canvas) return;
    const context = canvas.getContext("2d")!;
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.restore();
    setDrawn(false);
  };

  const choose = async (file: File | undefined) => {
    setProblem(null);
    if (!file) return;
    const bytes = await readFile(file);
    const kind = sniff(bytes);
    if (!kind || kind === "pdf") {
      setProblem(t.unreadable);
      return;
    }
    const image = new Image();
    image.onload = () => setPhoto(image);
    image.onerror = () => setProblem(t.unreadable);
    image.src = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>]));
  };

  const use = async () => {
    let signature: Signature | null = null;
    if (tab === "draw") signature = await toSignature(pad.current ? trim(pad.current) : null);
    else if (tab === "type") signature = name.trim() ? { kind: "text", text: name.trim(), color: INKS[ink] } : null;
    else if (photo) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(photo.naturalWidth, photo.naturalHeight));
      canvas.width = Math.round(photo.naturalWidth * scale);
      canvas.height = Math.round(photo.naturalHeight * scale);
      canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
      if (white) removeWhite(canvas);
      signature = await toSignature(white ? trim(canvas, 4) : canvas);
    }
    if (signature) onDone(signature);
  };
  const ready = tab === "draw" ? drawn : tab === "type" ? name.trim().length > 0 : photo !== null;

  const tabButton = (value: typeof tab, label: string, icon: Parameters<typeof Icon>[0]["name"]) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === value}
      className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${tab === value ? "border-cobalt font-medium text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}
      onClick={() => setTab(value)}
    >
      <Icon name={icon} size={16} />
      {label}
    </button>
  );

  return (
    <dialog
      ref={dialog}
      className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-[#0f1828]/50"
      onClose={onClose}
      aria-labelledby="signature-title"
    >
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h2 id="signature-title" className="font-sans text-lg font-semibold tracking-normal">
            {t.title}
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" aria-label={t.cancel} onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div role="tablist" className="mt-3 flex border-b border-line">
          {tabButton("draw", t.draw, "pen")}
          {tabButton("type", t.type, "type")}
          {tabButton("upload", t.upload, "image")}
        </div>

        <div className="mt-4 min-h-56">
          {tab !== "upload" ? (
            <fieldset className="mb-3 flex items-center gap-3 text-sm">
              <legend className="sr-only">{t.ink}</legend>
              {(Object.keys(INKS) as (keyof typeof INKS)[]).map((key) => (
                <label key={key} className="flex cursor-pointer items-center gap-1.5">
                  <input type="radio" name="ink" checked={ink === key} onChange={() => setInk(key)} className="accent-[var(--cobalt)]" />
                  <span className="size-3.5 rounded-full" style={{ background: INKS[key] }} aria-hidden="true" />
                  {key === "black" ? t.black : t.blue}
                </label>
              ))}
            </fieldset>
          ) : null}

          {tab === "draw" ? (
            <div>
              <p className="mb-2 text-sm text-ink-3">{t.drawHint}</p>
              <canvas
                ref={pad}
                aria-label={t.area}
                className="h-48 w-full cursor-crosshair touch-none rounded-md border border-dashed border-line bg-white"
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
              />
              <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={clear} disabled={!drawn}>
                <Icon name="eraser" size={16} />
                {t.clear}
              </button>
            </div>
          ) : null}

          {tab === "type" ? (
            <div>
              <label htmlFor="signature-name" className="field-label">
                {t.name}
              </label>
              <input id="signature-name" className="control max-w-sm" value={name} placeholder={t.namePlaceholder} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              <div className="mt-3 flex h-28 items-center rounded-md border border-dashed border-line bg-white px-4">
                <span style={{ fontFamily: CSS_FAMILY.hand, fontSize: 44, color: INKS[ink] }}>{name || t.namePlaceholder}</span>
              </div>
            </div>
          ) : null}

          {tab === "upload" ? (
            <div className="space-y-3">
              <label className="btn btn-quiet cursor-pointer">
                <Icon name="upload" size={16} />
                {t.choose}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => void choose(e.target.files?.[0])} />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={white} onChange={(e) => setWhite(e.target.checked)} className="size-4 accent-[var(--cobalt)]" />
                {t.removeWhite}
              </label>
              {problem ? <p className="text-sm text-danger">{problem}</p> : null}
              {preview && photo ? (
                <div className="flex h-36 items-center justify-center rounded-md border border-line bg-[repeating-conic-gradient(#e9edf3_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                  <img src={preview} alt="" className="max-h-full max-w-full" />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void use()}>
            <Icon name="check" size={18} />
            {t.use}
          </button>
        </div>
      </div>
    </dialog>
  );
}
