"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Icon } from "@/components/ui/Icon";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { initialPages, PageAction, SortablePages, type GridPage } from "./kit/PageGrid";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    hint: "Sayfaları sürükleyerek taşıyın (dokunmatik ekranda basılı tutun). Döndürme, çoğaltma ve silme düğmeleri her sayfanın altındadır.",
    reverse: "Ters sırala",
    reset: "Değişiklikleri geri al",
    action: "Değişiklikleri uygula",
    summary: (pages: number) => `Yeni belge ${pages} sayfa`,
    suffix: "duzenlendi",
  },
  en: {
    hint: "Drag pages to move them (press and hold on a touch screen). The rotate, duplicate and delete buttons are under each page.",
    reverse: "Reverse order",
    reset: "Undo all changes",
    action: "Apply changes",
    summary: (pages: number) => `The new document has ${pages} ${pages === 1 ? "page" : "pages"}`,
    suffix: "organized",
  },
};

function Organizer({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [pages, setPages] = useState<GridPage[]>(() => initialPages(file.pageCount));
  const job = useJob<Uint8Array>("organize-pdf", labels);
  const copies = useRef(0);

  const edit = (next: GridPage[]) => {
    job.reset();
    setPages(next);
  };
  const rotate = (id: string, by: number) => edit(pages.map((p) => (p.id === id ? { ...p, rotate: p.rotate + by } : p)));
  const duplicate = (index: number) => {
    const copy = { ...pages[index], id: `c${(copies.current += 1)}` };
    edit([...pages.slice(0, index + 1), copy, ...pages.slice(index + 1)]);
  };
  const remove = (id: string) => edit(pages.filter((p) => p.id !== id));

  const run = () =>
    job.start(async () =>
      (await loadOps()).arrangePages(
        { bytes: file.bytes, password: file.password },
        pages.map((p) => ({ source: p.source, rotate: p.rotate })),
      ),
    );

  return (
    <>
      <ToolCard>
        <p className="text-sm text-ink-2">{t.hint}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => edit([...pages].reverse())}>
            <Icon name="arrow-down" size={16} />
            {t.reverse}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => edit(initialPages(file.pageCount))}>
            <Icon name="undo" size={16} />
            {t.reset}
          </button>
        </div>
        <SortablePages
          thumbs={file.thumbs}
          pages={pages}
          onReorder={edit}
          labels={labels}
          actions={(page, index) => (
            <>
              <PageAction icon="undo" label={labels.rotateLeft} onClick={() => rotate(page.id, -90)} />
              <PageAction icon="rotate" label={labels.rotateRight} onClick={() => rotate(page.id, 90)} />
              <PageAction icon="copy" label={labels.duplicate} onClick={() => duplicate(index)} />
              {pages.length > 1 ? <PageAction icon="trash" label={labels.deletePage} tone="danger" onClick={() => remove(page.id)} /> : null}
            </>
          )}
        />
        <ActionArea job={job.state} label={t.action} icon="check" onRun={run} labels={labels} note={t.summary(pages.length)} />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="organize-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function OrganizePdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Organizer key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
