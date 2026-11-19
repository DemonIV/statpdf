"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Notice } from "@/components/tools/kit/results";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { formatPageRanges, parsePageRanges } from "@/lib/parse";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { initialPages, SelectablePages, SelectionBar } from "./kit/PageGrid";
import { ActionArea, RangeField, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

// Two tools on one screen: "delete pages" removes the chosen pages,
// "extract pages" keeps only them (in the order typed). Pages can be
// chosen by clicking thumbnails or by typing a selection.

type Mode = "delete" | "extract";

const T = {
  tr: {
    delete: {
      field: "Silinecek sayfalar",
      hint: "Sayfalara tıklayın ya da numaralarını yazın, örneğin 2, 5-7.",
      action: "Seçili sayfaları sil",
      note: (kept: number) => `Yeni belge ${kept} sayfa`,
      allGone: "Tüm sayfaları silemezsiniz; en az bir sayfa kalmalı.",
      suffix: "sayfalar-silindi",
    },
    extract: {
      field: "Alınacak sayfalar",
      hint: "Sayfalara tıklayın ya da aralık yazın, örneğin 3-8, 12. Yazdığınız sıra yeni dosyanın sırasıdır.",
      action: "Sayfaları çıkar",
      note: (kept: number) => `Yeni belge ${kept} sayfa`,
      allGone: "",
      suffix: "secilen-sayfalar",
    },
  },
  en: {
    delete: {
      field: "Pages to delete",
      hint: "Click pages or type their numbers, for example 2, 5-7.",
      action: "Delete selected pages",
      note: (kept: number) => `The new document has ${kept} ${kept === 1 ? "page" : "pages"}`,
      allGone: "You cannot delete every page; at least one must remain.",
      suffix: "pages-deleted",
    },
    extract: {
      field: "Pages to keep",
      hint: "Click pages or type a selection, for example 3-8, 12. The order you type is the order of the new file.",
      action: "Extract pages",
      note: (kept: number) => `The new document has ${kept} ${kept === 1 ? "page" : "pages"}`,
      allGone: "",
      suffix: "extracted",
    },
  },
};

function Picker({ mode, file, labels, locale, onReset }: { mode: Mode; file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale][mode];
  const pages = initialPages(file.pageCount);
  const [text, setText] = useState("");
  const job = useJob<Uint8Array>(mode === "delete" ? "delete-pages" : "extract-pages", labels);

  // The typed text is the source of truth; clicks rewrite it.
  const typed = parsePageRanges(text, file.pageCount);
  const order = text.trim() === "" ? [] : (typed ?? []);
  const selected = new Set(order.map((i) => `p${i}`));
  const select = (next: Set<string>) => {
    job.reset();
    const indexes = [...next].map((id) => Number(id.slice(1)));
    setText(formatPageRanges(indexes));
  };

  const plan =
    mode === "delete"
      ? pages.filter((p) => !selected.has(p.id)).map((p) => ({ source: p.source }))
      : order.map((source) => ({ source }));
  const valid = typed !== null && order.length > 0 && plan.length > 0;

  const run = () => job.start(async () => (await loadOps()).arrangePages({ bytes: file.bytes, password: file.password }, plan));

  return (
    <>
      <ToolCard>
        <RangeField
          value={text}
          onChange={(value) => {
            job.reset();
            setText(value);
          }}
          pageCount={file.pageCount}
          labels={labels}
          label={t.field}
          hint={t.hint}
        />
        <SelectionBar pages={pages} selected={selected} onChange={select} labels={labels} />
        <SelectablePages thumbs={file.thumbs} pages={pages} selected={selected} onChange={select} labels={labels} tone={mode === "delete" ? "delete" : "select"} />
        {mode === "delete" && order.length > 0 && plan.length === 0 ? (
          <Notice tone="warn">
            <p>{t.allGone}</p>
          </Notice>
        ) : null}
        <ActionArea
          job={job.state}
          label={t.action}
          icon={mode === "delete" ? "trash" : "file"}
          disabled={!valid}
          onRun={run}
          labels={labels}
          note={valid ? t.note(plan.length) : undefined}
        />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId={mode === "delete" ? "delete-pages" : "extract-pages"}
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

function PickPages({ locale, mode }: ToolProps & { mode: Mode }) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Picker key={file.name + file.size} mode={mode} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}

export function DeletePages(props: ToolProps) {
  return <PickPages {...props} mode="delete" />;
}

export function ExtractPages(props: ToolProps) {
  return <PickPages {...props} mode="extract" />;
}
