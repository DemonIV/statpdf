// Small persistent values of the paywall: the free uses spent and the last
// known purchase state. In the iOS app they live in the Keychain, which
// survives deleting and reinstalling the app, so the free use cannot be
// renewed that way. A browser preview keeps them in localStorage.

import { Capacitor } from "@capacitor/core";

export interface Vault {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

const browserVault: Vault = {
  async get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Without storage the value lasts for this session only.
    }
  },
};

export async function openVault(): Promise<Vault> {
  if (!Capacitor.isNativePlatform()) return browserVault;
  const { SecureStoragePlugin } = await import("capacitor-secure-storage-plugin");
  return {
    async get(key) {
      try {
        return (await SecureStoragePlugin.get({ key })).value;
      } catch {
        // The plugin rejects for a key that was never written.
        return null;
      }
    },
    async set(key, value) {
      await SecureStoragePlugin.set({ key, value });
    },
  };
}
