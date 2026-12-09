"use client";

import Link from "next/link";
import { useId } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n/config";
import { routePath } from "@/lib/i18n/routes";
import { dismissNotice, purchase, restore, retryPrice, useEntitlement, type Notice } from "@/lib/paywall/entitlement";
import { toolsIn } from "@/lib/tools/registry";
import { paywallLabels, type PaywallLabels } from "./labels";

/** A one-line message about the last purchase or restore. */
export function NoticeLine({ notice, labels }: { notice: Notice; labels: PaywallLabels }) {
  const good = notice === "purchased" || notice === "restored";
  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${good ? "border-line bg-surface text-ink" : "border-l-4 border-mark bg-surface text-ink"}`}
    >
      <Icon name={good ? "check" : "info"} size={18} className={`mt-px shrink-0 ${good ? "text-ok" : ""}`} />
      <p className="min-w-0 flex-1">{labels.notices[notice]}</p>
      <button type="button" className="shrink-0 text-ink-3 hover:text-ink" aria-label={labels.dismiss} onClick={dismissNotice}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** The buy and restore buttons with the price, its loading and error states. */
export function PurchaseActions({ labels, compact = false }: { labels: PaywallLabels; compact?: boolean }) {
  const access = useEntitlement();
  const { price, busy } = access;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={`btn btn-primary ${compact ? "btn-sm" : ""}`}
          disabled={busy !== null || price.status !== "ok"}
          onClick={() => void purchase()}
          data-paywall="buy"
        >
          <Icon name="unlock" size={compact ? 16 : 18} />
          {busy === "purchase" ? labels.purchasing : price.status === "ok" ? labels.buy(price.price) : labels.priceLoading}
        </button>
        <button
          type="button"
          className={`btn btn-ghost ${compact ? "btn-sm" : ""}`}
          disabled={busy !== null}
          onClick={() => void restore()}
          data-paywall="restore"
        >
          {busy === "restore" ? labels.restoring : labels.restore}
        </button>
      </div>
      {price.status === "error" ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
          {labels.priceError}
          <button type="button" className="link" onClick={() => void retryPrice()}>
            {labels.retry}
          </button>
        </p>
      ) : null}
      {access.notice ? <NoticeLine notice={access.notice} labels={labels} /> : null}
    </div>
  );
}

/** Shown in place of a result once the free use is spent. */
export function Paywall({ locale, onBack, backLabel }: { locale: Locale; onBack?: () => void; backLabel?: string }) {
  const labels = paywallLabels(locale);
  const access = useEntitlement();
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      data-paywall=""
      className="rounded-lg border border-line bg-surface p-5 shadow-[0_8px_30px_rgb(15_24_40/0.06)] sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cobalt-wash text-cobalt" aria-hidden="true">
          <Icon name="lock" size={20} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-cobalt">{labels.fullVersion}</p>
          <h2 id={headingId} className="font-sans text-xl font-semibold tracking-normal text-ink">
            {labels.title}
          </h2>
          <p className="mt-1 text-ink-2">{labels.body}</p>
        </div>
      </div>

      <ul className="mt-5 grid gap-2 text-sm text-ink sm:grid-cols-2">
        {labels.benefits(toolsIn("stats").length, toolsIn("pdf").length).map((benefit) => (
          <li key={benefit} className="flex items-start gap-2">
            <Icon name="check" size={16} className="mt-0.5 shrink-0 text-ok" />
            {benefit}
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <PurchaseActions labels={labels} />
      </div>
      {!access.checked && !access.owned ? <p className="mt-3 text-sm text-ink-3">{labels.checking}</p> : null}

      <p className="mt-5 text-xs leading-relaxed text-ink-3">
        {labels.fine}{" "}
        <Link href={routePath("terms", locale)} className="link">
          {labels.terms}
        </Link>
        {" · "}
        <Link href={routePath("privacy", locale)} className="link">
          {labels.privacy}
        </Link>
      </p>

      {onBack ? (
        <div className="mt-4 border-t border-line pt-4">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            <Icon name="undo" size={16} />
            {backLabel}
          </button>
        </div>
      ) : null}
    </section>
  );
}
