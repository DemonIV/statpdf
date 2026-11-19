"use client";

import { useEffect, useRef, useState } from "react";
import { loadOps } from "@/lib/pdf/lazy";
import { openPdf, thumbnailUrl } from "@/lib/pdf/render";
import type { PdfFile } from "./hooks";

// A preview that is the real output: the chosen page is copied into a
// one-page document once, then each setting change runs the actual
// operation on that copy and pdf.js draws the result.

export function useLivePreview(
  file: PdfFile,
  pageIndex: number,
  /** Applies the current settings to one-page PDF bytes. `key` changes whenever they do. */
  apply: (single: Uint8Array) => Promise<Uint8Array>,
  key: string,
  width = 420,
): { url: string | null; busy: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const single = useRef<{ index: number; bytes: Promise<Uint8Array> } | null>(null);
  const latest = useRef(apply);
  const shown = useRef<string | null>(null);

  useEffect(() => {
    latest.current = apply;
  });

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        if (!single.current || single.current.index !== pageIndex) {
          single.current = {
            index: pageIndex,
            bytes: loadOps().then((ops) => ops.arrangePages({ bytes: file.bytes, password: file.password }, [{ source: pageIndex }])),
          };
        }
        const bytes = await latest.current(await single.current.bytes);
        if (!live) return;
        const opened = await openPdf(bytes);
        const next = await thumbnailUrl(opened.doc, 1, width);
        void opened.close();
        if (!live) {
          URL.revokeObjectURL(next);
          return;
        }
        if (shown.current) URL.revokeObjectURL(shown.current);
        shown.current = next;
        setUrl(next);
      } catch {
        // A failed preview leaves the previous one; the real run reports errors.
      } finally {
        if (live) setBusy(false);
      }
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [file, pageIndex, key, width]);

  useEffect(() => {
    const holder = shown;
    return () => {
      if (holder.current) URL.revokeObjectURL(holder.current);
    };
  }, []);

  return { url, busy };
}

export function PreviewImage({ url, busy, alt }: { url: string | null; busy: boolean; alt: string }) {
  return (
    <div className="relative flex min-h-64 items-center justify-center rounded-md border border-line bg-sunken p-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a locally rendered preview
        <img src={url} alt={alt} className={`max-h-[34rem] max-w-full bg-white shadow-sm ring-1 ring-line transition-opacity ${busy ? "opacity-70" : ""}`} />
      ) : (
        <span className="size-5 animate-spin rounded-full border-2 border-cobalt border-t-transparent" aria-hidden="true" />
      )}
    </div>
  );
}
