"use client";

import { useId, useState } from "react";
import type { ToolProps } from "@/components/tools/ToolRenderer";
import { Icon } from "@/components/ui/Icon";
import { loadOps, preloadOps } from "@/lib/pdf/lazy";
import { outputName } from "./kit/files";
import { useJob, usePdfFile, type PdfFile } from "./kit/hooks";
import { pdfLabels, type PdfLabels } from "./kit/labels";
import { ActionArea, ResultPanel, SingleFileTool, ToolCard } from "./kit/ui";

const T = {
  tr: {
    password: "Açma parolası",
    confirm: "Parolayı doğrulayın",
    mismatch: "Parolalar aynı değil.",
    weak: "Bu parola kısa. En az 12 karakterlik, tahmin edilemeyen bir ifade önerilir.",
    good: "AES-256 ile şifrelenecek.",
    permissions: "İzinler",
    permissionsHint: "Kısıtlamalar PDF okuyucunun iyi niyetine dayanır; asıl koruma açma parolasıdır.",
    print: "Yazdırmaya izin ver",
    copy: "Metin kopyalamaya izin ver",
    modify: "Düzenlemeye ve not eklemeye izin ver",
    action: "Şifrele",
    remember: "Parolayı unutursanız dosya açılamaz. Özgün dosyanızı saklayın.",
    suffix: "sifreli",
  },
  en: {
    password: "Open password",
    confirm: "Confirm the password",
    mismatch: "The passwords do not match.",
    weak: "This password is short. A phrase of at least 12 characters that cannot be guessed is recommended.",
    good: "It will be encrypted with AES-256.",
    permissions: "Permissions",
    permissionsHint: "Restrictions rely on the PDF reader respecting them; the open password is the real protection.",
    print: "Allow printing",
    copy: "Allow copying text",
    modify: "Allow editing and comments",
    action: "Encrypt",
    remember: "If you forget the password, the file cannot be opened. Keep your original file.",
    suffix: "protected",
  },
};

function PasswordInput({
  label,
  value,
  onChange,
  invalid,
  describedBy,
  labels,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  describedBy?: string;
  labels: PdfLabels;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative max-w-sm">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="control pr-10"
          autoComplete="new-password"
          value={value}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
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
    </div>
  );
}

function Protector({ file, labels, locale, onReset }: { file: PdfFile; labels: PdfLabels; locale: ToolProps["locale"]; onReset: () => void }) {
  const t = T[locale];
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [allowPrinting, setPrinting] = useState(true);
  const [allowCopying, setCopying] = useState(true);
  const [allowModifying, setModifying] = useState(true);
  const job = useJob<Uint8Array>("protect-pdf", labels);
  const hintId = useId();

  const mismatch = confirm.length > 0 && confirm !== password;
  const ready = password.length > 0 && confirm === password;
  const edit = <V,>(set: (v: V) => void) => (value: V) => {
    job.reset();
    set(value);
  };
  const check = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-2.5 text-sm text-ink">
      <input type="checkbox" className="size-4 accent-[var(--cobalt)]" checked={value} onChange={(e) => edit(set)(e.target.checked)} />
      {label}
    </label>
  );

  const run = () =>
    job.start(async () => (await loadOps()).protectPdf(file.bytes, { userPassword: password, allowPrinting, allowCopying, allowModifying }, { password: file.password }));

  return (
    <>
      <ToolCard>
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput label={t.password} value={password} onChange={edit(setPassword)} describedBy={hintId} labels={labels} />
          <PasswordInput label={t.confirm} value={confirm} onChange={edit(setConfirm)} invalid={mismatch} describedBy={hintId} labels={labels} />
        </div>
        <p id={hintId} className={`text-sm ${mismatch ? "text-danger" : password && password.length < 12 ? "text-ink-2" : "text-ink-3"}`} aria-live="polite">
          {mismatch ? t.mismatch : password && password.length < 12 ? t.weak : password ? t.good : t.remember}
        </p>
        <fieldset className="space-y-2">
          <legend className="field-label">{t.permissions}</legend>
          {check(t.print, allowPrinting, setPrinting)}
          {check(t.copy, allowCopying, setCopying)}
          {check(t.modify, allowModifying, setModifying)}
          <p className="field-hint">{t.permissionsHint}</p>
        </fieldset>
        <ActionArea job={job.state} label={t.action} icon="lock" disabled={!ready} onRun={run} labels={labels} />
      </ToolCard>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, t.suffix, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId="protect-pdf"
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        >
          {t.remember}
        </ResultPanel>
      ) : null}
    </>
  );
}

export default function ProtectPdf({ locale }: ToolProps) {
  const labels = pdfLabels(locale);
  const pdf = usePdfFile(labels, preloadOps);
  return (
    <SingleFileTool labels={labels} locale={locale} pdf={pdf}>
      {(file) => <Protector key={file.name + file.size} file={file} labels={labels} locale={locale} onReset={pdf.reset} />}
    </SingleFileTool>
  );
}
