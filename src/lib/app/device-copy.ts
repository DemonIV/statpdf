import type { Locale } from "@/lib/i18n/config";

// The website's copy says the tools run "in your browser" and suggests
// reloading the page. In the iOS app the tools run on the device, there is
// no reload, and "browser" would also make the app read like a website in a
// wrapper. forDevice() rewrites those phrases in the app build; the website
// resolves device-copy.web.ts, which changes nothing.
//
// Whole phrases, never the bare word: in Turkish "tarayıcı" is also a
// scanner ("Tarayıcıdan … gelen belgeler"), and some sentences are about
// browsers themselves (browser tabs, the PDF viewers built into browsers).
// device-copy.test.ts checks that no browser wording is left.
const PHRASES: Record<Locale, ReadonlyArray<readonly [string, string]>> = {
  tr: [
    ["tarayıcınızın içinde", "cihazınızda"],
    ["tarayıcınızın belleğinde", "cihazınızın belleğinde"],
    ["Tarayıcınızda", "Cihazınızda"],
    ["tarayıcınızda", "cihazınızda"],
    ["Dönüştürme tarayıcıda,", "Dönüştürme cihazınızda,"],
    ["; tarayıcıda açılamıyor.", "; açılamıyor."],
    ["Sayfayı yenileyip yeniden deneyin.", "Aracı kapatıp yeniden açın ve tekrar deneyin."],
  ],
  en: [
    ["right in your browser", "right on your device"],
    ["inside your browser", "on your device"],
    ["in your browser's memory", "in your device's memory"],
    ["let your browser do the work", "let your device do the work"],
    ["in your browser", "on your device"],
    ["happens in the browser", "happens on your device"],
    [" and cannot be opened in the browser.", " and cannot be opened."],
    ["Reload the page and try again.", "Close the tool, open it again and retry."],
  ],
};

/** The app's version of a piece of copy: "on your device" for "in your browser". */
export function forDevice(text: string, locale: Locale): string {
  let out = text;
  for (const [from, to] of PHRASES[locale]) out = out.replaceAll(from, to);
  return out;
}

/** forDevice applied to every string in plain objects and arrays; functions are kept as they are. */
export function forDeviceDeep<T>(value: T, locale: Locale): T {
  if (typeof value === "string") return forDevice(value, locale) as T;
  if (Array.isArray(value)) return value.map((item) => forDeviceDeep(item, locale)) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, forDeviceDeep(item, locale)]),
    ) as T;
  }
  return value;
}
