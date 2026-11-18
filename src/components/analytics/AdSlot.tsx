"use client";

import { useEffect, useRef } from "react";
import { publicEnv, type AdSlotName } from "@/lib/env";

/**
 * An AdSense placement. Renders nothing until both the publisher id and the
 * slot id are configured, so placements can live in the layout from day one.
 * Space is reserved up front to keep the page from shifting when an ad loads.
 */
export function AdSlot({ slot, label }: { slot: AdSlotName; label: string }) {
  const client = publicEnv.adsenseClient;
  const slotId = publicEnv.adsenseSlots[slot];
  const pushed = useRef(false);

  useEffect(() => {
    if (!client || !slotId || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense throws when a slot is already filled; nothing to do.
    }
  }, [client, slotId]);

  if (!client || !slotId) {
    if (!publicEnv.showAdPlaceholders) return null;
    return (
      <aside
        aria-label={label}
        className="no-print my-10 flex min-h-[250px] items-center justify-center rounded-md border border-dashed border-line text-sm text-ink-3"
      >
        {label} ({slot})
      </aside>
    );
  }

  return (
    <aside aria-label={label} className="no-print my-10 min-h-[280px]">
      <p className="mb-1 text-center text-xs text-ink-3">{label}</p>
      <ins
        className="adsbygoogle block"
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
