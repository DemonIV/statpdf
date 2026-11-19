"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Icon } from "@/components/ui/Icon";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { pageSize } from "@/lib/pdf/render";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { initialPages, PageAction, SelectablePages, SelectionBar, type GridPage } from "./kit/PageGrid";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    all: "Tüm sayfalar",
    selected: "Seçili sayfalar",
    left: "Sola 90°",
    right: "Sağa 90°",
    half: "180°",
    landscape: "Yatay sayfaları seç",
    hint: "Sayfaya tıklayarak seçin; tek bir sayfayı altındaki düğmelerle döndürün.",
    action: "Döndürmeyi uygula",
    nothing: "Henüz döndürülen sayfa yok.",
    changed: (n: number) => `${n} sayfa döndürülecek`,
    suffix: "dondurulmus",
  },
  en: {
    all: "All pages",
    selected: "Selected pages",
    left: "Left 90°",
    right: "Right 90°",
    half: "180°",
    landscape: "Select landscape pages",
    hint: "Click pages to select them; turn a single page with the buttons under it.",
    action: "Apply rotation",
    nothing: "No page has been turned yet.",
    changed: (n: number) => `${n} ${n === 1 ? "page" : "pages"} will be turned`,
    suffix: "rotated",
  },
};

function Rotator({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [pages, setPages] = useState<GridPage[]>(() => initialPages(file.pageCount));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const job = useJob<Uint8Array>("rotate-pdf", labels);

  const turn = (ids: ReadonlySet<string> | null, by: number) => {
    job.reset();
    setPages((list) => list.map((p) => (!ids || ids.has(p.id) ? { ...p, rotate: p.rotate + by } : p)));
  };
  const selectLandscape = async () => {
    const landscape = new Set<string>();
    for (const page of pages) {
      const size = await pageSize(file.doc, page.source + 1);
      const turned = (((page.rotate % 180) + 180) % 180) === 90;
      const wide = turned ? size.height > size.width : size.width > size.height;
      if (wide) landscape.add(page.id);
    }
    setSelected(landscape);
  };
  const changed = pages.filter((p) => ((p.rotate % 360) + 360) % 360 !== 0).length;

  const run = () =>
    job.start(async () =>
      (await loadOps()).arrangePages(
        { bytes: file.bytes, password: file.password },
        pages.map((p) => ({ source: p.source, rotate: p.rotate })),
      ),
    );

  const group = (label: string, ids: ReadonlySet<string> | null, disabled = false) => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-full text-sm font-medium text-ink sm:w-36">{label}</span>
      <button type="button" className="btn btn-quiet btn-sm" disabled={disabled} onClick={() => turn(ids, -90)}>
        <Icon name="undo" size={16} />
        {t.left}
      </button>
      <button type="button" className="btn btn-quiet btn-sm" disabled={disabled} onClick={() => turn(ids, 90)}>
        <Icon name="rotate" size={16} />
        {t.right}
      </button>
      <button type="button" className="btn btn-quiet btn-sm" disabled={disabled} onClick={() => turn(ids, 180)}>
        {t.half}
      </button>
    </div>
  );

  return (
    <>
      <ToolCard>
        <div className="space-y-2.5">
          {group(t.all, null)}
          {group(t.selected, selected, selected.size === 0)}
        </div>
        <SelectionBar pages={pages} selected={selected} onChange={setSelected} labels={labels}>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => void selectLandscape()}>
            {t.landscape}
          </button>
        </SelectionBar>
        <p className="text-sm text-ink-3">{t.hint}</p>
        <SelectablePages
          thumbs={file.thumbs}
          pages={pages}
          selected={selected}
          onChange={setSelected}
          labels={labels}
          actions={(page) => (
            <>
              <PageAction icon="undo" label={labels.rotateLeft} onClick={() => turn(new Set([page.id]), -90)} />
              <PageAction icon="rotate" label={labels.rotateRight} onClick={() => turn(new Set([page.id]), 90)} />
            </>
          )}
        />
        <ActionArea
          job={job.state}
          label={t.action}
          icon="check"
          disabled={changed === 0}
          onRun={run}
          labels={labels}
          note={changed === 0 ? t.nothing : t.changed(changed)}
        />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="rotate-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function RotatePdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Rotator key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
