"use client";

import { useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Notice } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import { formatBytes } from "@/lib/format";
import { PdfError } from "@/lib/pdf/errors";
import { loadOps } from "@/lib/pdf/lazy";
import type { SecurityInfo } from "@/lib/pdf/security";
import { errorMessage, outputName, readFile, sniff } from "./kit/files";
import { useJob } from "./kit/hooks";
import { pdfLabels } from "./kit/labels";
import { FileBar, FileDrop, PasswordForm, ProgressBar, ResultPanel, ToolCard } from "./kit/ui";

const T = {
  tr: {
    plain: "Bu dosya şifreli değil; açmak ve düzenlemek için parola gerekmez.",
    restricted: "Bu dosya parola sormadan açılıyor ama bazı işlemleri kısıtlıyor:",
    printing: "Yazdırma",
    copying: "Metin kopyalama",
    modifying: "Düzenleme",
    annotating: "Not ekleme",
    blocked: "kapalı",
    allowed: "açık",
    algorithm: (name: string) => `Şifreleme: ${name}`,
    remove: "Kısıtlamaları kaldır",
    action: "Şifreyi kaldır",
    done: "Şifre ve kısıtlamalar kaldırıldı.",
    suffix: "sifresiz",
    reminder: "Yalnızca sahibi olduğunuz ya da kullanım hakkına sahip olduğunuz belgelerin korumasını kaldırın.",
  },
  en: {
    plain: "This file is not encrypted; it needs no password to open or edit.",
    restricted: "This file opens without a password but restricts some actions:",
    printing: "Printing",
    copying: "Copying text",
    modifying: "Editing",
    annotating: "Comments",
    blocked: "off",
    allowed: "on",
    algorithm: (name: string) => `Encryption: ${name}`,
    remove: "Remove restrictions",
    action: "Remove password",
    done: "The password and restrictions were removed.",
    suffix: "unlocked",
    reminder: "Only remove the protection of documents you own or have the right to use.",
  },
};

interface Chosen {
  name: string;
  size: number;
  bytes: Uint8Array;
  info: SecurityInfo;
}

export default function UnlockPdf({ locale }: ToolProps) {
  const t = T[locale];
  const labels = pdfLabels(locale);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const job = useJob<Uint8Array>("unlock-pdf", labels);

  const choose = async (files: File[]) => {
    const file = files[0];
    setProblem(null);
    setWrong(false);
    job.reset();
    setOpening(true);
    try {
      const bytes = await readFile(file);
      if (sniff(bytes) !== "pdf") throw new Error(labels.notPdf(file.name));
      const { describeSecurity } = await loadOps();
      setChosen({ name: file.name, size: file.size, bytes, info: await describeSecurity(bytes) });
    } catch (error) {
      setProblem(error instanceof Error && !(error instanceof PdfError) && error.message.includes(file.name) ? error.message : errorMessage(error, labels));
    } finally {
      setOpening(false);
    }
  };
  const reset = () => {
    setChosen(null);
    setProblem(null);
    setWrong(false);
    job.reset();
  };
  const unlock = (password?: string) => {
    if (!chosen) return;
    setWrong(false);
    void job.start(async () => {
      try {
        return await (await loadOps()).unlockPdf(chosen.bytes, password);
      } catch (error) {
        if (error instanceof PdfError && error.reason === "wrong-password") setWrong(true);
        throw error;
      }
    });
  };

  if (!chosen) {
    return (
      <div className="space-y-4">
        {problem ? (
          <Notice tone="error">
            <p>{problem}</p>
          </Notice>
        ) : null}
        {opening ? (
          <ToolCard>
            <ProgressBar value={null} label={labels.reading} />
          </ToolCard>
        ) : (
          <FileDrop accept="pdf" onFiles={(f) => void choose(f)} labels={labels} />
        )}
      </div>
    );
  }

  const { info } = chosen;
  const permission = (label: string, allowed: boolean) => (
    <li key={label} className="flex items-center gap-2">
      <Icon name={allowed ? "check" : "lock"} size={16} className={allowed ? "text-ok" : "text-danger"} />
      {label}: {allowed ? t.allowed : t.blocked}
    </li>
  );

  return (
    <div className="space-y-5">
      <FileBar name={chosen.name} size={chosen.size} onChange={reset} labels={labels} locale={locale}>
        {info.algorithm ? <span className="text-sm text-ink-3">{t.algorithm(info.algorithm)}</span> : null}
      </FileBar>
      {!info.encrypted ? (
        <Notice>
          <p>{t.plain}</p>
        </Notice>
      ) : info.needsPassword ? (
        job.state.status === "done" ? null : (
          <PasswordForm name={chosen.name} wrong={wrong} onSubmit={(password) => unlock(password)} labels={labels} />
        )
      ) : (
        <ToolCard>
          <p className="text-sm text-ink">{t.restricted}</p>
          {info.permissions ? (
            <ul className="space-y-1 text-sm text-ink-2">
              {permission(t.printing, info.permissions.printing)}
              {permission(t.copying, info.permissions.copying)}
              {permission(t.modifying, info.permissions.modifying)}
              {permission(t.annotating, info.permissions.annotating)}
            </ul>
          ) : null}
          <div>
            <button type="button" className="btn btn-primary" disabled={job.busy} onClick={() => unlock()}>
              <Icon name="unlock" size={18} />
              {t.remove}
            </button>
          </div>
        </ToolCard>
      )}
      {info.encrypted ? <p className="text-sm text-ink-3">{t.reminder}</p> : null}
      {job.state.status === "running" ? <ProgressBar value={null} label={labels.processing} /> : null}
      {job.state.status === "error" && !wrong ? (
        <Notice tone="error">
          <p>{job.state.message}</p>
        </Notice>
      ) : null}
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(chosen.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="unlock-pdf"
          labels={labels}
          locale={locale}
          onStartOver={reset}
        >
          {t.done} {formatBytes(job.state.result.length, locale)}
        </ResultPanel>
      ) : null}
    </div>
  );
}
