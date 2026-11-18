"use client";

import { useSyncExternalStore } from "react";
import { THEME_EVENT, THEME_KEY } from "@/lib/theme";

// Reads browser-only state (localStorage, the theme class) without setting
// state in effects. On the server and during hydration the hooks return the
// server value; React re-renders with the real value right after.

/**
 * Current raw value of a localStorage key.
 * `undefined` while rendering on the server, `null` when the key is absent.
 */
export function useLocalStorageValue(key: string, changeEvent: string): string | null | undefined {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener(changeEvent, onChange);
      window.addEventListener("storage", onChange);
      return () => {
        window.removeEventListener(changeEvent, onChange);
        window.removeEventListener("storage", onChange);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => undefined,
  );
}

/** True once the component runs in the browser. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function useIsDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener(THEME_EVENT, onChange);
      return () => window.removeEventListener(THEME_EVENT, onChange);
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}

export function setTheme(dark: boolean): void {
  document.documentElement.classList.toggle("dark", dark);
  try {
    window.localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    // Without storage the choice lasts for this page only.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}
