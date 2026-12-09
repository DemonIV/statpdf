"use client";

import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n/config";
import { useEntitlement } from "@/lib/paywall/entitlement";
import { FREE_TOOLS, freeUsesLeft } from "@/lib/paywall/policy";
import type { ToolCategory } from "@/lib/tools/registry";
import { paywallLabels } from "./labels";
import { PurchaseActions } from "./Paywall";

/**
 * The line under a tool's title in the app: what using it costs right now.
 * Takes the place of the website's "free, no sign-up".
 */
export function AccessBadge({ toolId, category, locale }: { toolId: string; category: ToolCategory; locale: Locale }) {
  const labels = paywallLabels(locale).badge;
  const access = useEntitlement();
  let text: string;
  let icon: "check" | "unlock" | "lock" = "check";
  if (FREE_TOOLS.has(toolId)) text = labels.free;
  else if (!access.ready) text = " ";
  else if (access.owned) text = labels.owned;
  else if (freeUsesLeft(access) > 0) {
    text = labels.trial;
    icon = "unlock";
  } else {
    text = category === "stats" ? labels.lockedStats : labels.locked;
    icon = "lock";
  }
  return (
    <span className="flex items-center gap-1.5" data-paywall="badge">
      <Icon name={icon} size={16} />
      {text}
    </span>
  );
}

/** The footer block of the app: full version status, buy and restore. */
export function AppAccount({ locale }: { locale: Locale }) {
  const all = paywallLabels(locale);
  const labels = all.account;
  const access = useEntitlement();
  const status = !access.ready ? " " : access.owned ? labels.owned : freeUsesLeft(access) > 0 ? labels.trial : labels.locked;
  return (
    <section aria-labelledby="app-account" className="mt-8 border-t border-line pt-6 text-sm" data-paywall="account">
      <h2 id="app-account" className="mb-2 font-sans text-base font-semibold tracking-normal text-ink">
        {labels.heading}
      </h2>
      <p className="mb-3 text-ink-2">{status}</p>
      {access.owned ? null : <PurchaseActions labels={all} compact />}
    </section>
  );
}
