"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CONSENT_EVENT,
  CONSENT_KEY,
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
} from "@/lib/analytics";
import { useLocalStorageValue } from "@/lib/useStore";

export interface ConsentLabels {
  title: string;
  body: string;
  accept: string;
  reject: string;
  customize: string;
  save: string;
  necessary: string;
  necessaryBody: string;
  analytics: string;
  analyticsBody: string;
  ads: string;
  adsBody: string;
  policy: string;
}

/**
 * Cookie consent for Google Analytics, Google Ads and AdSense (Consent Mode v2).
 * It appears until the visitor makes a choice and can be reopened from the
 * footer. Rejecting is as easy as accepting.
 */
export function ConsentBanner({
  labels,
  policyHref,
}: {
  labels: ConsentLabels;
  policyHref: string;
}) {
  const stored = useLocalStorageValue(CONSENT_KEY, CONSENT_EVENT);
  const [reopened, setReopened] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [ads, setAds] = useState(true);

  useEffect(() => {
    const onOpen = () => {
      const current = readConsent();
      setAnalytics(current ? current.analytics : true);
      setAds(current ? current.ads : true);
      setCustomizing(true);
      setReopened(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
  }, []);

  // `stored` is undefined on the server and null when no choice was made yet.
  const visible = reopened || stored === null;
  if (!visible) return null;

  const finish = (choice: { analytics: boolean; ads: boolean }) => {
    saveConsent(choice);
    setReopened(false);
    setCustomizing(false);
  };

  return (
    <section
      role="dialog"
      aria-label={labels.title}
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface shadow-[0_-8px_30px_rgb(15_24_40/0.12)]"
    >
      <div className="shell py-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">{labels.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          {labels.body}{" "}
          <Link href={policyHref} className="link">
            {labels.policy}
          </Link>
        </p>

        {customizing ? (
          <fieldset className="mt-4 grid gap-3 sm:grid-cols-3">
            <legend className="sr-only">{labels.customize}</legend>
            <label className="flex items-start gap-2.5 text-sm">
              <input type="checkbox" checked disabled className="mt-1" />
              <span>
                <span className="font-medium">{labels.necessary}</span>
                <span className="block text-ink-3">{labels.necessaryBody}</span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{labels.analytics}</span>
                <span className="block text-ink-3">{labels.analyticsBody}</span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={ads}
                onChange={(e) => setAds(e.target.checked)}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{labels.ads}</span>
                <span className="block text-ink-3">{labels.adsBody}</span>
              </span>
            </label>
          </fieldset>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {customizing ? (
            <button type="button" className="btn btn-primary" onClick={() => finish({ analytics, ads })}>
              {labels.save}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => finish({ analytics: true, ads: true })}
              >
                {labels.accept}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => finish({ analytics: false, ads: false })}
              >
                {labels.reject}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setCustomizing(true)}>
                {labels.customize}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Footer link that reopens the consent choices. */
export function CookiePrefsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="text-ink-2 hover:text-cobalt hover:underline"
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      {label}
    </button>
  );
}
