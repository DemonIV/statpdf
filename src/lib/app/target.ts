// Which build this is. next.config.ts inlines NEXT_PUBLIC_BUILD_TARGET in
// both targets, so `if (IS_APP)` is a constant and the app-only code behind
// it (paywall, StoreKit, native file sharing) is dropped from the web bundles.

/** True in the iOS app: the static export that Capacitor bundles. */
export const IS_APP = process.env.NEXT_PUBLIC_BUILD_TARGET === "app";

/**
 * True inside the iOS app's web view, where Capacitor's native bridge has
 * defined window.Capacitor before any page script runs. False on the website
 * and in a desktop-browser preview of the app build.
 */
export function isNativeApp(): boolean {
  if (!IS_APP || typeof window === "undefined") return false;
  const bridge = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return bridge?.isNativePlatform?.() === true;
}
