"use client";

import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Editor } from "./editor/Editor";
import { preloadTextOps } from "@/lib/pdf/lazy";
import { usePdfFile } from "./kit/hooks";
import { pdfLabels } from "./kit/labels";
import { SingleFileTool } from "./kit/ui";

function EditorTool({ locale, mode }: ToolProps & { mode: "edit" | "sign" }) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadTextOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Editor key={file.name + file.size} file={file} labels={labels} locale={locale} mode={mode} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}

export function EditPdf(props: ToolProps) {
  return <EditorTool {...props} mode="edit" />;
}

export function SignPdf(props: ToolProps) {
  return <EditorTool {...props} mode="sign" />;
}
