"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Choice, NumberField } from "@/components/tools/kit/fields";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { splitGroups, type SplitMode } from "@/lib/pdf/plans";
import { formatPageRanges, parsePageGroups } from "@/lib/parse";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, RangeField, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    method: "Bölme yöntemi",
    ranges: "Sayfa aralıkları",
    every: "Her N sayfada bir",
    single: "Her sayfa ayrı",
    rangesLabel: "Aralıklar",
    rangesHint: "Her aralık ayrı bir dosya olur. Örnek: 1-3, 4-10, 11-",
    size: "Dosya başına sayfa",
    sizeError: (n: number) => `1 ile ${n} arasında bir sayı girin.`,
    plan: (n: number) => `${n} dosya oluşacak`,
    action: "PDF'i böl",
    page: "sayfa",
    zip: "parcalar",
  },
  en: {
    method: "How to split",
    ranges: "Page ranges",
    every: "Every N pages",
    single: "Every page",
    rangesLabel: "Ranges",
    rangesHint: "Each range becomes its own file. For example: 1-3, 4-10, 11-",
    size: "Pages per file",
    sizeError: (n: number) => `Enter a number from 1 to ${n}.`,
    plan: (n: number) => `${n} ${n === 1 ? "file" : "files"} will be created`,
    action: "Split PDF",
    page: "page",
    zip: "parts",
  },
};

type Method = "ranges" | "every" | "single";

function Splitter({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [method, setMethod] = useState<Method>("ranges");
  const [ranges, setRanges] = useState(() => (file.pageCount > 1 ? `1-${Math.ceil(file.pageCount / 2)}, ${Math.ceil(file.pageCount / 2) + 1}-` : "1"));
  const [size, setSize] = useState("1");
  const job = useJob<{ name: string; bytes: Uint8Array; type: string }[]>("split-pdf", labels);

  const n = Number(size);
  const sizeValid = Number.isInteger(n) && n >= 1 && n <= file.pageCount;
  const groups = parsePageGroups(ranges, file.pageCount);
  const mode: SplitMode | null =
    method === "single" ? { kind: "single" } : method === "every" ? (sizeValid ? { kind: "every", size: n } : null) : groups ? { kind: "ranges", groups } : null;
  const planned = mode ? splitGroups(mode, file.pageCount) : null;

  const change = <V,>(set: (v: V) => void) => (value: V) => {
    job.reset();
    set(value);
  };

  const run = () =>
    mode &&
    job.start(async (progress) => {
      const { splitPdf } = await loadOps();
      const parts = await splitPdf({ bytes: file.bytes, password: file.password }, mode, progress);
      return parts.map((part) => {
        const label = part.pages.length === 1 ? `${t.page}-${part.pages[0] + 1}` : formatPageRanges(part.pages);
        return { name: outputName(file.name, label, "pdf"), bytes: part.bytes, type: "application/pdf" };
      });
    });

  return (
    <>
      <ToolCard>
        <Choice
          legend={t.method}
          value={method}
          onChange={change(setMethod)}
          options={[
            { value: "ranges", label: t.ranges },
            { value: "every", label: t.every },
            { value: "single", label: t.single },
          ]}
        />
        {method === "ranges" ? (
          <RangeField value={ranges} onChange={change(setRanges)} pageCount={file.pageCount} labels={labels} label={t.rangesLabel} hint={t.rangesHint} />
        ) : null}
        {method === "every" ? (
          <NumberField
            className="max-w-48"
            label={t.size}
            value={size}
            onChange={change(setSize)}
            error={size.trim() && !sizeValid ? t.sizeError(file.pageCount) : null}
          />
        ) : null}
        <ActionArea
          job={job.state}
          label={t.action}
          icon="file"
          disabled={!planned || planned.length === 0}
          onRun={run}
          labels={labels}
          note={planned ? t.plan(planned.length) : undefined}
        />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={job.state.result}
          zipName={outputName(file.name, t.zip, "zip")}
          toolId="split-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
    </>
  );
}

export default function SplitPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Splitter key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
