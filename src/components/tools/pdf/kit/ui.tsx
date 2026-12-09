"use client";

import Link from "next/link";
import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { ResultGate } from "@/components/paywall/ResultGate";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { trackDownload } from "@/lib/analytics";
import { IS_APP } from "@/lib/app/target";
import { formatBytes } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { toolPath } from "@/lib/i18n/routes";
import { downloadBytes } from "@/lib/pdf/render";
import { zipFiles } from "@/lib/pdf/zip";
import { parsePageGroups } from "@/lib/parse";
import { getTool } from "@/lib/tools/registry";
import type { JobState, PdfFile, PdfFileState } from "./hooks";
import type { PdfLabels } from "./labels";

// Building blocks of the PDF tool pages: the drop zone, the bar showing the
// open file, the password form, progress, and the download panel.

export type Accept = "pdf" | "image" | "pdf-or-image";

const ACCEPT: Record<Accept, string> = {
  pdf: "application/pdf,.pdf",
  image: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  "pdf-or-image": "application/pdf,.pdf,image/jpeg,image/png,.jpg,.jpeg,.png",
};

/** Drop zone and file picker. `compact` is the "add more" variant shown above a file list. */
export function FileDrop({
  accept,
  multiple = false,
  onFiles,
  labels,
  title,
  compact = false,
}: {
  accept: Accept;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  labels: PdfLabels;
  title?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hintId = useId();
  const heading =
    title ?? (accept === "image" ? labels.dropImages : accept === "pdf-or-image" ? labels.dropPdfOrImage : multiple ? labels.dropPdfs : labels.dropPdf);

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const files = [...event.dataTransfer.files];
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  };
  const dragProps = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      setOver(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    },
    onDrop: handleDrop,
  };
  const picker = (
    <input
      ref={input}
      type="file"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      accept={ACCEPT[accept]}
      multiple={multiple}
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        event.target.value = "";
        if (files.length > 0) onFiles(files);
      }}
    />
  );

  if (compact) {
    return (
      <div {...dragProps} className={`rounded-md border border-dashed px-3 py-2 ${over ? "border-cobalt bg-cobalt-wash" : "border-line"}`}>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => input.current?.click()}>
          <Icon name="plus" size={16} />
          {labels.addFiles}
        </button>
        <span className="ml-3 text-sm text-ink-3">{over ? labels.dropActive : heading}</span>
        {picker}
      </div>
    );
  }

  return (
    <div
      {...dragProps}
      onClick={(event) => {
        if (event.target === event.currentTarget) input.current?.click();
      }}
      className={`flex flex-col items-center rounded-lg border-2 border-dashed px-5 py-10 text-center transition-colors sm:py-14 ${
        over ? "border-cobalt bg-cobalt-wash" : "border-line bg-surface"
      }`}
    >
      <span className={`flex size-12 items-center justify-center rounded-full ${over ? "bg-surface text-cobalt" : "bg-pdf-wash text-pdf"}`} aria-hidden="true">
        <Icon name="upload" size={24} />
      </span>
      <p className="mt-4 text-lg font-medium text-ink">{over ? labels.dropActive : heading}</p>
      <p className="mt-1 text-sm text-ink-3">{labels.or}</p>
      <button type="button" className="btn btn-primary mt-3" aria-describedby={hintId} onClick={() => input.current?.click()}>
        <Icon name="file" size={18} />
        {multiple ? labels.chooseFiles : labels.chooseFile}
      </button>
      <p id={hintId} className="mt-4 flex items-center gap-1.5 text-sm text-ink-3">
        <Icon name="shield" size={15} />
        {labels.dropHint}
      </p>
      {picker}
    </div>
  );
}

/** The open file: name, size and page count, with a way to pick another. */
export function FileBar({
  name,
  size,
  pageCount,
  onChange,
  labels,
  locale,
  children,
}: {
  name: string;
  size: number;
  pageCount?: number;
  onChange: () => void;
  labels: PdfLabels;
  locale: Locale;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-line bg-surface px-3.5 py-2.5">
      <Icon name="file" size={20} className="shrink-0 text-pdf" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink" title={name}>
          {name}
        </p>
        <p className="text-sm text-ink-3">
          {formatBytes(size, locale)}
          {pageCount !== undefined ? ` · ${labels.pages(pageCount)}` : ""}
        </p>
      </div>
      {children}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onChange}>
        <Icon name="close" size={16} />
        {labels.changeFile}
      </button>
    </div>
  );
}

/** Asks for the open password of an encrypted file. */
export function PasswordForm({
  name,
  wrong,
  onSubmit,
  onCancel,
  labels,
  compact = false,
}: {
  name: string;
  wrong: boolean;
  onSubmit: (password: string) => void;
  onCancel?: () => void;
  labels: PdfLabels;
  compact?: boolean;
}) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <form
      className={compact ? "mt-2" : "rounded-lg border border-line bg-surface p-5"}
      onSubmit={(event) => {
        event.preventDefault();
        if (password) onSubmit(password);
      }}
    >
      {compact ? null : (
        <div className="mb-4 flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2" aria-hidden="true">
            <Icon name="lock" size={20} />
          </span>
          <div>
            <p className="font-medium text-ink">{labels.passwordTitle}</p>
            <p className="mt-0.5 text-sm text-ink-2">{labels.passwordBody(name)}</p>
          </div>
        </div>
      )}
      <label htmlFor={id} className={compact ? "sr-only" : "field-label"}>
        {labels.password}
      </label>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <input
            id={id}
            type={visible ? "text" : "password"}
            className="control pr-10"
            autoComplete="off"
            autoFocus={!compact}
            value={password}
            placeholder={compact ? labels.password : undefined}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? `${id}-error` : undefined}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-3 hover:text-ink"
            aria-label={visible ? labels.hidePassword : labels.showPassword}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name="eye" size={18} />
          </button>
        </div>
        <button type="submit" className={`btn ${compact ? "btn-quiet btn-sm" : "btn-primary"}`} disabled={!password}>
          <Icon name="unlock" size={16} />
          {labels.open}
        </button>
        {onCancel ? (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {labels.cancel}
          </button>
        ) : null}
      </div>
      {wrong ? (
        <p id={`${id}-error`} className="field-hint text-danger" role="alert">
          {labels.passwordWrong}
        </p>
      ) : null}
    </form>
  );
}

export function ProgressBar({ value, label }: { value: number | null; label: string }) {
  const percent = value === null ? null : Math.round(value * 100);
  return (
    <div role="status" aria-live="polite" className="space-y-1.5">
      <div className="flex items-center justify-between text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <span className="size-3 animate-spin rounded-full border-2 border-cobalt border-t-transparent" aria-hidden="true" />
          {label}
        </span>
        {percent !== null ? <span className="tabular-nums">{percent}%</span> : null}
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-sunken"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
      >
        <div
          className={`h-full rounded-full bg-cobalt ${percent === null ? "w-1/3 animate-pulse" : "transition-[width] duration-200"}`}
          style={percent === null ? undefined : { width: `${Math.max(2, percent)}%` }}
        />
      </div>
    </div>
  );
}

/** The opening states of a single-file tool: drop zone, spinner, password form or error. */
export function OpeningStates({
  state,
  onFiles,
  onPassword,
  onReset,
  labels,
  accept = "pdf",
}: {
  state: { status: "empty" } | { status: "opening"; name: string } | { status: "password"; name: string; wrong: boolean } | { status: "error"; message: string };
  onFiles: (files: File[]) => void;
  onPassword: (password: string) => void;
  onReset: () => void;
  labels: PdfLabels;
  accept?: Accept;
}) {
  switch (state.status) {
    case "empty":
      return <FileDrop accept={accept} onFiles={onFiles} labels={labels} />;
    case "opening":
      return (
        <div className="rounded-lg border border-line bg-surface p-6">
          <ProgressBar value={null} label={labels.reading} />
        </div>
      );
    case "password":
      return <PasswordForm name={state.name} wrong={state.wrong} onSubmit={onPassword} onCancel={onReset} labels={labels} />;
    case "error":
      return (
        <div className="space-y-4">
          <Notice tone="error">
            <p>{state.message}</p>
          </Notice>
          <FileDrop accept={accept} onFiles={onFiles} labels={labels} />
        </div>
      );
  }
}

export interface OutputFile {
  name: string;
  bytes: Uint8Array;
  type: string;
}

const KIND: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "text/plain": "txt",
  "application/zip": "zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/**
 * The finished files with download buttons; several files also come as one
 * ZIP. In the app the panel is behind the paywall once the free use is spent.
 */
export function ResultPanel(props: ResultPanelProps) {
  if (!IS_APP) return <FilesPanel {...props} />;
  return (
    <ResultGate kind="file" onBack={props.onStartOver} backLabel={props.labels.startOver}>
      <FilesPanel {...props} />
    </ResultGate>
  );
}

interface ResultPanelProps {
  files: OutputFile[];
  zipName?: string;
  toolId: string;
  labels: PdfLabels;
  locale: Locale;
  onStartOver: () => void;
  /** Extra facts shown under the heading, such as the size change. */
  children?: ReactNode;
}

function FilesPanel({
  files,
  zipName,
  toolId,
  labels,
  locale,
  onStartOver,
  children,
}: ResultPanelProps) {
  const save = (file: OutputFile) => {
    downloadBytes(file.bytes, file.name, file.type);
    trackDownload(toolId, KIND[file.type] ?? "file");
  };
  const saveZip = () => {
    const zip = zipFiles(files.map((f) => ({ name: f.name, bytes: f.bytes })));
    downloadBytes(zip, zipName ?? "files.zip", "application/zip");
    trackDownload(toolId, "zip");
  };
  const single = files.length === 1 ? files[0] : null;
  return (
    <div className="rounded-lg border border-line bg-surface p-5" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] text-ok" aria-hidden="true">
            <Icon name="check" size={20} />
          </span>
          <div>
            <h2 className="font-sans text-lg font-semibold tracking-normal text-ink">{single ? labels.ready : labels.readyMany(files.length)}</h2>
            {children ? <div className="mt-0.5 text-sm text-ink-2">{children}</div> : null}
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onStartOver}>
          <Icon name="undo" size={16} />
          {labels.startOver}
        </button>
      </div>

      {single ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" onClick={() => save(single)}>
            <Icon name="download" size={18} />
            {labels.download}
          </button>
          <span className="min-w-0 truncate text-sm text-ink-2" title={single.name}>
            {single.name} · {formatBytes(single.bytes.length, locale)}
          </span>
        </div>
      ) : (
        <div className="mt-5">
          <button type="button" className="btn btn-primary" onClick={saveZip}>
            <Icon name="download" size={18} />
            {labels.downloadAll}
          </button>
          <ul className="mt-4 max-h-80 divide-y divide-line overflow-auto rounded-md border border-line">
            {files.map((file) => (
              <li key={file.name} className="flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm" title={file.name}>
                  {file.name}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-ink-3">{formatBytes(file.bytes.length, locale)}</span>
                <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => save(file)}>
                  <Icon name="download" size={16} />
                  <span className="sr-only sm:not-sr-only">{labels.download}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The primary action with the job's progress or error under it. */
export function ActionArea({
  job,
  label,
  icon = "download",
  disabled,
  onRun,
  labels,
  note,
}: {
  job: JobState<unknown>;
  label: string;
  icon?: Parameters<typeof Icon>[0]["name"];
  disabled?: boolean;
  onRun: () => void;
  labels: PdfLabels;
  note?: ReactNode;
}) {
  const running = job.status === "running";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={disabled || running} onClick={onRun}>
          <Icon name={icon} size={18} />
          {label}
        </button>
        {note ? <span className="text-sm text-ink-3">{note}</span> : null}
      </div>
      {running ? <ProgressBar value={job.progress} label={labels.processing} /> : null}
      {job.status === "error" ? (
        <Notice tone="error">
          <p>{job.message}</p>
        </Notice>
      ) : null}
    </div>
  );
}

/** A titled group of options inside a tool card. */
export function OptionGroup({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-3">
      {title ? <p className="text-sm font-semibold text-ink">{title}</p> : null}
      {children}
    </div>
  );
}

/** The white card a tool's inputs sit in. */
export function ToolCard({ children }: { children: ReactNode }) {
  return <div className="space-y-5 rounded-lg border border-line bg-surface p-4 sm:p-5">{children}</div>;
}

/** A page selection typed as text ("1-3, 5"), validated against the page count. */
export function RangeField({
  value,
  onChange,
  pageCount,
  labels,
  label,
  hint,
}: {
  value: string;
  onChange: (value: string) => void;
  pageCount: number;
  labels: PdfLabels;
  label?: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  const invalid = value.trim() !== "" && parsePageGroups(value, pageCount) === null;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label ?? labels.pagesField}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        className="control max-w-md"
        value={value}
        placeholder={labels.rangeHint}
        aria-invalid={invalid || undefined}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-hint`} className={`field-hint ${invalid ? "text-danger" : ""}`}>
        {invalid ? labels.rangeInvalid(pageCount) : (hint ?? labels.rangeHint)}
      </p>
    </div>
  );
}

/**
 * The shell of a single-file tool: the drop zone until a PDF is open, then
 * the file bar and the tool itself. `children` receives the open file.
 */
export function SingleFileTool({
  labels,
  locale,
  pdf,
  children,
  extraBar,
  accept = "pdf",
}: {
  labels: PdfLabels;
  locale: Locale;
  pdf: { state: PdfFileState; open: (file: File) => Promise<void>; submitPassword: (password: string) => void; reset: () => void };
  children: (file: PdfFile) => ReactNode;
  extraBar?: (file: PdfFile) => ReactNode;
  accept?: Accept;
}) {
  const { state } = pdf;
  if (state.status !== "ready") {
    return (
      <OpeningStates
        state={state}
        onFiles={(files) => void pdf.open(files[0])}
        onPassword={pdf.submitPassword}
        onReset={pdf.reset}
        labels={labels}
        accept={accept}
      />
    );
  }
  const { file } = state;
  return (
    <div className="space-y-5">
      <FileBar name={file.name} size={file.size} pageCount={file.pageCount} onChange={pdf.reset} labels={labels} locale={locale}>
        {extraBar?.(file)}
      </FileBar>
      {children(file)}
    </div>
  );
}

/** A link to another tool of the site. */
export function ToolLink({ id, locale, children }: { id: string; locale: Locale; children: ReactNode }) {
  return (
    <Link href={toolPath(getTool(id), locale)} className="link">
      {children}
    </Link>
  );
}
