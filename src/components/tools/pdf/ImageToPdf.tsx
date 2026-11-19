"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice } from "@/components/tools/kit/fields";
import { Notice } from "@/components/tools/kit/results";
import { formatBytes } from "@/lib/format";
import type { ImageLayout } from "@/lib/pdf/images";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { baseName, errorMessage, readFile, sniff, toEmbeddableImage, type FileKind } from "./kit/files";
import { useJob } from "./kit/hooks";
import { pdfLabels } from "./kit/labels";
import { SortableList } from "./kit/SortableList";
import { ActionArea, FileDrop, ResultPanel, ToolCard } from "./kit/ui";

const T = {
  tr: {
    order: "Her görsel bir sayfa olur; sıra, sayfa sırasıdır. Satırları sürükleyin ya da oklarla taşıyın.",
    page: "Sayfa boyutu",
    fit: "Görsele sığdır",
    orientation: "Yön",
    auto: "Otomatik",
    portrait: "Dikey",
    landscape: "Yatay",
    margin: "Kenar boşluğu",
    none: "Yok",
    small: "Dar",
    large: "Geniş",
    action: "PDF oluştur",
    fitNote: "Her sayfa görselin kendi boyutunda olur; yön ve kenar boşluğu uygulanmaz.",
    errors: "Okunamayan görselleri listeden çıkarın.",
    name: "gorseller",
    count: (n: number) => `${n} görsel`,
  },
  en: {
    order: "Each image becomes a page, in this order. Drag the rows or use the arrows.",
    page: "Page size",
    fit: "Fit to image",
    orientation: "Orientation",
    auto: "Automatic",
    portrait: "Portrait",
    landscape: "Landscape",
    margin: "Margin",
    none: "None",
    small: "Narrow",
    large: "Wide",
    action: "Create PDF",
    fitNote: "Each page takes the image's own size; orientation and margin do not apply.",
    errors: "Remove the images that could not be read.",
    name: "images",
    count: (n: number) => `${n} ${n === 1 ? "image" : "images"}`,
  },
};

interface Entry {
  id: string;
  name: string;
  size: number;
  bytes: Uint8Array | null;
  kind: FileKind | null;
  url: string | null;
  error?: string;
}

const MARGINS = { none: 0, small: 18, large: 42 } as const;

export default function ImageToPdf({ locale }: ToolProps) {
  const t = T[locale];
  const labels = pdfLabels(locale);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState<ImageLayout["page"]>("a4");
  const [orientation, setOrientation] = useState<ImageLayout["orientation"]>("auto");
  const [margin, setMargin] = useState<keyof typeof MARGINS>("small");
  const job = useJob<Uint8Array>("image-to-pdf", labels);
  const counter = useRef(0);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const held = urls.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const add = async (files: File[]) => {
    preloadOps();
    job.reset();
    const fresh = await Promise.all(
      files.map(async (file): Promise<Entry> => {
        const id = `i${(counter.current += 1)}`;
        try {
          const bytes = await readFile(file);
          const kind = sniff(bytes);
          if (!kind || kind === "pdf") return { id, name: file.name, size: file.size, bytes: null, kind: null, url: null, error: labels.notImage(file.name) };
          const url = URL.createObjectURL(file);
          urls.current.add(url);
          return { id, name: file.name, size: file.size, bytes, kind, url };
        } catch (error) {
          return { id, name: file.name, size: file.size, bytes: null, kind: null, url: null, error: errorMessage(error, labels) };
        }
      }),
    );
    setEntries((list) => [...list, ...fresh]);
  };

  const change = <V,>(set: (v: V) => void) => (value: V) => {
    job.reset();
    set(value);
  };
  const usable = entries.filter((e) => e.bytes && e.kind);
  const broken = entries.some((e) => e.error);

  const run = () =>
    job.start(async (progress) => {
      const images: Uint8Array[] = [];
      for (const entry of usable) {
        try {
          images.push(await toEmbeddableImage(entry.bytes!, entry.kind!));
        } catch {
          throw new Error(labels.notImage(entry.name));
        }
      }
      const { imagesToPdf } = await loadOps();
      return imagesToPdf(images, { page, orientation, margin: MARGINS[margin] }, progress);
    });

  const startOver = () => {
    job.reset();
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    setEntries([]);
  };

  if (job.state.status === "done") {
    const name = `${usable.length === 1 ? baseName(usable[0].name) : t.name}.pdf`;
    return (
      <ResultPanel files={[{ name, bytes: job.state.result, type: "application/pdf" }]} toolId="image-to-pdf" labels={labels} locale={locale} onStartOver={startOver}>
        {t.count(usable.length)}
      </ResultPanel>
    );
  }

  if (entries.length === 0) return <FileDrop accept="image" multiple onFiles={(files) => void add(files)} labels={labels} />;

  return (
    <ToolCard>
      <p className="text-sm text-ink-2">{t.order}</p>
      <SortableList
        items={entries}
        onChange={(next) => {
          job.reset();
          setEntries(next);
        }}
        labels={labels}
        render={(entry) => (
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-sunken ring-1 ring-line">
              {entry.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- local object URL; EXIF orientation is applied by the browser, as in the PDF
                <img src={entry.url} alt="" className="max-h-full max-w-full" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink" title={entry.name}>
                {entry.name}
              </p>
              <p className={`text-sm ${entry.error ? "text-danger" : "text-ink-3"}`}>{entry.error ?? formatBytes(entry.size, locale)}</p>
            </div>
          </div>
        )}
      />
      <FileDrop accept="image" multiple compact onFiles={(files) => void add(files)} labels={labels} />
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <Choice
          legend={t.page}
          value={page}
          onChange={change(setPage)}
          options={[
            { value: "fit", label: t.fit },
            { value: "a4", label: "A4" },
            { value: "letter", label: "Letter" },
          ]}
        />
        {page !== "fit" ? (
          <>
            <Choice
              legend={t.orientation}
              value={orientation}
              onChange={change(setOrientation)}
              options={[
                { value: "auto", label: t.auto },
                { value: "portrait", label: t.portrait },
                { value: "landscape", label: t.landscape },
              ]}
            />
            <Choice
              legend={t.margin}
              value={margin}
              onChange={change(setMargin)}
              options={[
                { value: "none", label: t.none },
                { value: "small", label: t.small },
                { value: "large", label: t.large },
              ]}
            />
          </>
        ) : null}
      </div>
      {page === "fit" ? <p className="text-sm text-ink-3">{t.fitNote}</p> : null}
      {broken ? (
        <Notice tone="warn">
          <p>{t.errors}</p>
        </Notice>
      ) : null}
      <ActionArea job={job.state} label={t.action} icon="file" disabled={usable.length === 0 || broken} onRun={run} labels={labels} note={t.count(usable.length)} />
    </ToolCard>
  );
}
