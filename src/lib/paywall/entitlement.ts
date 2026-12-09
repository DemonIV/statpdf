// The app-wide purchase state: free uses spent, whether the full version is
// owned, its price, and the purchase and restore actions. A module-level
// store read with useSyncExternalStore; it starts the first time a component
// subscribes, which only happens in the app build.

import { useSyncExternalStore } from "react";
import { parseUsed, type Access } from "./policy";
import { messageOf, openStore, type Store } from "./store";
import { openVault, type Vault } from "./vault";

const USED_KEY = "statpdf.paywall.used";
const OWNED_KEY = "statpdf.paywall.owned";

export type PriceState = { status: "loading" } | { status: "ok"; price: string } | { status: "error" };

/** A one-off message about the last purchase or restore. */
export type Notice = "purchased" | "restored" | "nothing-to-restore" | "pending" | "failed";

export interface Entitlement extends Access {
  /** StoreKit has answered about past purchases; until then `owned` is the cached value. */
  checked: boolean;
  price: PriceState;
  busy: "purchase" | "restore" | null;
  notice: Notice | null;
}

const initial: Entitlement = {
  ready: false,
  owned: false,
  used: 0,
  checked: false,
  price: { status: "loading" },
  busy: null,
  notice: null,
};

let state = initial;
const listeners = new Set<() => void>();
let started: Promise<{ vault: Vault; store: Store }> | null = null;

function update(patch: Partial<Entitlement>): void {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

async function saveOwned(vault: Vault, owned: boolean): Promise<void> {
  try {
    await vault.set(OWNED_KEY, owned ? "1" : "0");
  } catch {
    // The App Store stays the source of truth; the cache only helps offline.
  }
}

async function refreshOwned(vault: Vault, store: Store): Promise<void> {
  try {
    const owned = await store.owned();
    update({ owned, checked: true });
    await saveOwned(vault, owned);
  } catch {
    // Offline or StoreKit unavailable: keep the cached value.
    update({ checked: true });
  }
}

async function loadPrice(store: Store): Promise<void> {
  update({ price: { status: "loading" } });
  try {
    update({ price: { status: "ok", price: await store.price() } });
  } catch {
    update({ price: { status: "error" } });
  }
}

function start(): Promise<{ vault: Vault; store: Store }> {
  started ??= (async () => {
    const [vault, store] = await Promise.all([openVault(), openStore()]);
    const [used, owned] = await Promise.all([vault.get(USED_KEY), vault.get(OWNED_KEY)]);
    update({ ready: true, used: parseUsed(used), owned: owned === "1" });
    void refreshOwned(vault, store);
    void loadPrice(store);
    store.watch(() => void refreshOwned(vault, store));
    return { vault, store };
  })();
  return started;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  void start();
  return () => listeners.delete(listener);
}

/** The purchase state; on the server and before hydration, the not-ready initial state. */
export function useEntitlement(): Entitlement {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

/** Spends one free use. Callers make sure a visit spends it only once. */
export async function claimFreeUse(): Promise<void> {
  const { vault } = await start();
  const used = state.used + 1;
  update({ used });
  try {
    await vault.set(USED_KEY, String(used));
  } catch {
    // Kept for this session; the next launch reads the Keychain again.
  }
}

export async function purchase(): Promise<void> {
  if (state.busy) return;
  const { vault, store } = await start();
  update({ busy: "purchase", notice: null });
  try {
    const outcome = await store.purchase();
    if (outcome === "purchased") {
      update({ owned: true, checked: true, busy: null, notice: "purchased" });
      await saveOwned(vault, true);
    } else {
      update({ busy: null, notice: outcome === "pending" ? "pending" : null });
    }
  } catch (error) {
    console.warn("[paywall] purchase failed:", messageOf(error));
    update({ busy: null, notice: "failed" });
  }
}

export async function restore(): Promise<void> {
  if (state.busy) return;
  const { vault, store } = await start();
  update({ busy: "restore", notice: null });
  try {
    const owned = await store.restore();
    update({ owned, checked: true, busy: null, notice: owned ? "restored" : "nothing-to-restore" });
    await saveOwned(vault, owned);
  } catch (error) {
    console.warn("[paywall] restore failed:", messageOf(error));
    update({ busy: null, notice: "failed" });
  }
}

export async function retryPrice(): Promise<void> {
  const { store } = await start();
  await loadPrice(store);
}

export function dismissNotice(): void {
  if (state.notice) update({ notice: null });
}
