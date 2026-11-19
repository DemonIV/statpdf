"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackToolComplete } from "@/lib/analytics";
import { PdfError } from "@/lib/pdf/errors";
import { openPdf, ThumbnailCache, type PdfJsDocument } from "@/lib/pdf/render";
import { errorMessage, readFile, sniff } from "./files";
import type { PdfLabels } from "./labels";

// State shared by the PDF tools: one open document (with its password and
// thumbnails), and a processing job with progress and errors.

export interface PdfFile {
  name: string;
  size: number;
  bytes: Uint8Array;
  /** The password it was opened with, passed on to the editing code. */
  password?: string;
  doc: PdfJsDocument;
  pageCount: number;
  thumbs: ThumbnailCache;
  close(): void;
}

export type PdfFileState =
  | { status: "empty" }
  | { status: "opening"; name: string }
  | { status: "password"; name: string; wrong: boolean }
  | { status: "ready"; file: PdfFile }
  | { status: "error"; message: string };

interface Pending {
  name: string;
  size: number;
  bytes: Uint8Array;
}

/** Opens a PDF with pdf.js for previews, asking for the password when needed. */
export async function openPdfFile(name: string, size: number, bytes: Uint8Array, password?: string): Promise<PdfFile> {
  const opened = await openPdf(bytes, password);
  const thumbs = new ThumbnailCache(opened.doc);
  return {
    name,
    size,
    bytes,
    password,
    doc: opened.doc,
    pageCount: opened.pageCount,
    thumbs,
    close: () => {
      thumbs.close();
      void opened.close();
    },
  };
}

/** One PDF at a time, as single-file tools need. `preload` starts loading the editing code as soon as a file is chosen. */
export function usePdfFile(labels: PdfLabels, preload?: () => void) {
  const [state, setState] = useState<PdfFileState>({ status: "empty" });
  const current = useRef<PdfFile | null>(null);
  const pending = useRef<Pending | null>(null);
  const attempt = useRef(0);

  useEffect(() => {
    const holder = current;
    return () => holder.current?.close();
  }, []);

  const load = useCallback(
    async (source: Pending, password?: string) => {
      const mine = (attempt.current += 1);
      setState({ status: "opening", name: source.name });
      try {
        const file = await openPdfFile(source.name, source.size, source.bytes, password);
        if (mine !== attempt.current) {
          file.close();
          return;
        }
        current.current?.close();
        current.current = file;
        pending.current = null;
        setState({ status: "ready", file });
      } catch (error) {
        if (mine !== attempt.current) return;
        if (error instanceof PdfError && (error.reason === "encrypted" || error.reason === "wrong-password")) {
          pending.current = source;
          setState({ status: "password", name: source.name, wrong: password !== undefined });
        } else {
          setState({ status: "error", message: errorMessage(error, labels) });
        }
      }
    },
    [labels],
  );

  const open = useCallback(
    async (file: File) => {
      preload?.();
      setState({ status: "opening", name: file.name });
      let bytes: Uint8Array;
      try {
        bytes = await readFile(file);
      } catch (error) {
        setState({ status: "error", message: errorMessage(error, labels) });
        return;
      }
      if (sniff(bytes) !== "pdf") {
        setState({ status: "error", message: labels.notPdf(file.name) });
        return;
      }
      await load({ name: file.name, size: file.size, bytes });
    },
    [labels, load, preload],
  );

  const submitPassword = useCallback(
    (password: string) => {
      if (pending.current) void load(pending.current, password);
    },
    [load],
  );

  const reset = useCallback(() => {
    attempt.current += 1;
    current.current?.close();
    current.current = null;
    pending.current = null;
    setState({ status: "empty" });
  }, []);

  return { state, open, submitPassword, reset };
}

export type Progress = (done: number, total: number) => void;

export type JobState<T> =
  | { status: "idle" }
  | { status: "running"; progress: number | null }
  | { status: "done"; result: T }
  | { status: "error"; message: string };

/**
 * Runs one processing step. Progress is shown while it runs, the result is
 * kept until the inputs change (`reset`), and a successful run is reported
 * to analytics.
 */
export function useJob<T>(toolId: string, labels: PdfLabels) {
  const [state, setState] = useState<JobState<T>>({ status: "idle" });
  const run = useRef(0);

  const start = useCallback(
    async (work: (progress: Progress) => Promise<T>) => {
      const mine = (run.current += 1);
      setState({ status: "running", progress: null });
      // Let the busy state paint before heavy work blocks the thread.
      await new Promise((resolve) => setTimeout(resolve, 30));
      try {
        const result = await work((done, total) => {
          if (mine === run.current) setState({ status: "running", progress: total > 0 ? done / total : null });
        });
        if (mine !== run.current) return;
        setState({ status: "done", result });
        trackToolComplete(toolId, "pdf");
      } catch (error) {
        if (mine === run.current) setState({ status: "error", message: errorMessage(error, labels) });
      }
    },
    [toolId, labels],
  );

  const reset = useCallback(() => {
    run.current += 1;
    setState({ status: "idle" });
  }, []);

  return { state, start, reset, busy: state.status === "running" };
}
