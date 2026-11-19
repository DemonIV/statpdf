"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { formatBytes } from "@/lib/format";
import { PdfError } from "@/lib/pdf/errors";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { openPdf, thumbnailUrl } from "@/lib/pdf/render";
import { errorMessage, outputName, readFile, sniff } from "./kit/files";
import { useJob } from "./kit/hooks";
import { pdfLabels } from "./kit/labels";
import { SortableList } from "./kit/SortableList";
import { ActionArea, FileDrop, PasswordForm, ResultPanel, ToolCard } from "./kit/ui";

const T = {
  tr: {
    action: "PDF'leri birleştir",
    suffix: "birlestirildi",
    needTwo: "Birleştirmek için en az iki PDF ekleyin.",
    resolve: "Parola korumalı dosyaların parolasını girin ya da onları listeden çıkarın.",
    total: (pages: number, files: number) => `${files} dosya, toplam ${pages} sayfa`,
    order: "Sıra, birleştirilmiş dosyadaki sırayı belirler. Satırları sürükleyin ya da oklarla taşıyın.",
  },
  en: {
    action: "Merge PDFs",
    suffix: "merged",
    needTwo: "Add at least two PDFs to merge.",
    resolve: "Enter the passwords of protected files, or remove them from the list.",
    total: (pages: number, files: number) => `${files} files, ${pages} pages in total`,
    order: "The order here is the order in the merged file. Drag the rows or use the arrows.",
  },
};

interface Entry {
  id: string;
  name: string;
  size: number;
  bytes: Uint8Array | null;
  state: "checking" | "ready" | "password" | "error";
  pages?: number;
  password?: string;
  wrong?: boolean;
  message?: string;
  thumb?: string;
}

export default function MergePdf({ locale }: ToolProps) {
  const t = T[locale];
  const labels = pdfLabels(locale);
  const [entries, setEntries] = useState<Entry[]>([]);
  const job = useJob<{ bytes: Uint8Array; pages: number; files: number }>("merge-pdf", labels);
  const thumbs = useRef(new Set<string>());
  const counter = useRef(0);

  useEffect(() => {
    const urls = thumbs.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (id: string, patch: Partial<Entry>) => setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const inspect = async (id: string, bytes: Uint8Array, password?: string) => {
    try {
      const opened = await openPdf(bytes, password);
      let thumb: string | undefined;
      try {
        thumb = await thumbnailUrl(opened.doc, 1, 44);
        thumbs.current.add(thumb);
      } catch {
        // A missing preview is not worth an error.
      }
      update(id, { state: "ready", pages: opened.pageCount, password, wrong: false, thumb });
      void opened.close();
    } catch (error) {
      if (error instanceof PdfError && (error.reason === "encrypted" || error.reason === "wrong-password")) {
        update(id, { state: "password", wrong: password !== undefined });
      } else {
        update(id, { state: "error", message: errorMessage(error, labels) });
      }
    }
  };

  const add = async (files: File[]) => {
    preloadOps();
    job.reset();
    const fresh: Entry[] = files.map((file) => ({ id: `f${(counter.current += 1)}`, name: file.name, size: file.size, bytes: null, state: "checking" }));
    setEntries((list) => [...list, ...fresh]);
    await Promise.all(
      files.map(async (file, i) => {
        const { id } = fresh[i];
        try {
          const bytes = await readFile(file);
          if (sniff(bytes) !== "pdf") {
            update(id, { state: "error", message: labels.notPdf(file.name) });
            return;
          }
          update(id, { bytes });
          await inspect(id, bytes);
        } catch (error) {
          update(id, { state: "error", message: errorMessage(error, labels) });
        }
      }),
    );
  };

  const ready = entries.filter((e) => e.state === "ready");
  const blocked = entries.some((e) => e.state === "password" || e.state === "checking");
  const canMerge = ready.length >= 2 && !blocked && entries.every((e) => e.state !== "error");

  const merge = () =>
    job.start(async (progress) => {
      const { mergePdfs } = await loadOps();
      const bytes = await mergePdfs(
        ready.map((e) => ({ bytes: e.bytes!, password: e.password })),
        progress,
      );
      return { bytes, pages: ready.reduce((n, e) => n + (e.pages ?? 0), 0), files: ready.length };
    });

  const startOver = () => {
    job.reset();
    thumbs.current.forEach((url) => URL.revokeObjectURL(url));
    thumbs.current.clear();
    setEntries([]);
  };

  if (job.state.status === "done") {
    const { bytes, pages, files } = job.state.result;
    return (
      <ResultPanel
        files={[{ name: outputName(ready[0]?.name ?? "document.pdf", t.suffix, "pdf"), bytes, type: "application/pdf" }]}
        toolId="merge-pdf"
        labels={labels}
        locale={locale}
        onStartOver={startOver}
      >
        {t.total(pages, files)}
      </ResultPanel>
    );
  }

  if (entries.length === 0) return <FileDrop accept="pdf" multiple onFiles={add} labels={labels} />;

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
            <span className="flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-sunken ring-1 ring-line">
              {entry.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element -- local object URL
                <img src={entry.thumb} alt="" className="max-h-full max-w-full" />
              ) : (
                <Icon name={entry.state === "password" ? "lock" : "file"} size={16} className="text-ink-3" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink" title={entry.name}>
                {entry.name}
              </p>
              <p className="text-sm text-ink-3">
                {formatBytes(entry.size, locale)}
                {entry.pages !== undefined ? ` · ${labels.pages(entry.pages)}` : ""}
                {entry.state === "checking" ? ` · ${labels.reading}` : ""}
              </p>
              {entry.state === "error" ? <p className="text-sm text-danger">{entry.message}</p> : null}
              {entry.state === "password" ? (
                <>
                  <p className="text-sm text-ink-2">{labels.locked}</p>
                  <PasswordForm
                    compact
                    name={entry.name}
                    wrong={entry.wrong ?? false}
                    labels={labels}
                    onSubmit={(password) => entry.bytes && void inspect(entry.id, entry.bytes, password)}
                  />
                </>
              ) : null}
            </div>
          </div>
        )}
      />
      <FileDrop accept="pdf" multiple compact onFiles={add} labels={labels} />
      {ready.length < 2 && !blocked ? (
        <Notice>
          <p>{t.needTwo}</p>
        </Notice>
      ) : null}
      {entries.some((e) => e.state === "password") ? (
        <Notice tone="warn">
          <p>{t.resolve}</p>
        </Notice>
      ) : null}
      <ActionArea
        job={job.state}
        label={t.action}
        disabled={!canMerge}
        onRun={merge}
        labels={labels}
        note={ready.length > 0 ? t.total(ready.reduce((n, e) => n + (e.pages ?? 0), 0), ready.length) : undefined}
      />
    </ToolCard>
  );
}
