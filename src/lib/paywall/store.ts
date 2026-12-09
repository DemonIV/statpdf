// The App Store, behind a small interface. The iOS app talks to StoreKit 2
// through @capgo/native-purchases; a browser preview of the app build uses a
// simulated store when NEXT_PUBLIC_IAP_MOCK=1 (tests only), and otherwise a
// store that can sell nothing. Only this module and the plugin know StoreKit.

import { Capacitor } from "@capacitor/core";
import { PRODUCT_ID } from "./policy";

export type PurchaseOutcome =
  | "purchased"
  /** The user closed the App Store sheet. */
  | "cancelled"
  /** Waiting for approval (Ask to Buy) or for the payment to clear. */
  | "pending";

export interface Store {
  /** The full version's price as the App Store formats it for the user's storefront ("₺149,99"). */
  price(): Promise<string>;
  /** Whether the full version is a current entitlement of this Apple ID. */
  owned(): Promise<boolean>;
  /** Shows the App Store purchase sheet. Rejects when the purchase fails. */
  purchase(): Promise<PurchaseOutcome>;
  /** Asks the App Store for past purchases; resolves to whether the full version is owned. */
  restore(): Promise<boolean>;
  /** Calls back when a transaction arrives outside a purchase (Ask to Buy approved, another device, refund). */
  watch(onChange: () => void): () => void;
}

const cancelled = (error: unknown) => /cancel/i.test(messageOf(error));
const pending = (error: unknown) => /pending/i.test(messageOf(error));

export function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) return String((error as { message: unknown }).message);
  return String(error);
}

async function nativeStore(): Promise<Store> {
  const { NativePurchases, PURCHASE_TYPE } = await import("@capgo/native-purchases");
  const type = PURCHASE_TYPE.INAPP;

  const owned = async () => {
    const { purchases } = await NativePurchases.getPurchases({ productType: type, onlyCurrentEntitlements: true });
    return purchases.some((p) => p.productIdentifier === PRODUCT_ID && !p.revocationDate);
  };

  return {
    async price() {
      const { product } = await NativePurchases.getProduct({ productIdentifier: PRODUCT_ID, productType: type });
      return product.priceString;
    },
    owned,
    async purchase() {
      try {
        const transaction = await NativePurchases.purchaseProduct({ productIdentifier: PRODUCT_ID, productType: type, quantity: 1 });
        if (transaction.productIdentifier !== PRODUCT_ID) throw new Error(`Unexpected product ${transaction.productIdentifier}`);
        return "purchased";
      } catch (error) {
        if (cancelled(error)) return "cancelled";
        if (pending(error)) return "pending";
        throw error;
      }
    },
    async restore() {
      await NativePurchases.restorePurchases();
      return owned();
    },
    watch(onChange) {
      const handles = [
        NativePurchases.addListener("transactionUpdated", (transaction) => {
          if (transaction.productIdentifier === PRODUCT_ID) onChange();
        }),
      ];
      return () => handles.forEach((handle) => void handle.then((h) => h.remove()));
    },
  };
}

const MOCK_KEY = "statpdf-mock-owned";

/**
 * A stand-in App Store for testing the app build in a desktop browser. The
 * purchase "sheet" is window.confirm, so a test can accept or cancel it.
 */
function mockStore(): Store {
  const delay = () => new Promise((resolve) => window.setTimeout(resolve, 250));
  const read = () => window.localStorage.getItem(MOCK_KEY) === "1";
  return {
    async price() {
      await delay();
      return "₺149,99";
    },
    async owned() {
      return read();
    },
    async purchase() {
      await delay();
      if (!window.confirm("[Test store] Buy StatPDF Full Version for ₺149,99?")) return "cancelled";
      window.localStorage.setItem(MOCK_KEY, "1");
      return "purchased";
    },
    async restore() {
      await delay();
      return read();
    },
    watch() {
      return () => {};
    },
  };
}

class StoreUnavailable extends Error {
  constructor() {
    super("The App Store is not available here.");
  }
}

/** A browser with no App Store: shows the paywall but cannot sell. */
const noStore: Store = {
  price: () => Promise.reject(new StoreUnavailable()),
  owned: () => Promise.resolve(false),
  purchase: () => Promise.reject(new StoreUnavailable()),
  restore: () => Promise.resolve(false),
  watch: () => () => {},
};

export async function openStore(): Promise<Store> {
  if (Capacitor.isNativePlatform()) return nativeStore();
  if (process.env.NEXT_PUBLIC_IAP_MOCK === "1") return mockStore();
  return noStore;
}
