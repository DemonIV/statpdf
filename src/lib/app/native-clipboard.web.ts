import type { writeNativeClipboard as appWrite } from "./native-clipboard";

// Website build: never called (isNativeApp() is false); keeps Capacitor out
// of the bundles. See next.config.ts.
export const writeNativeClipboard: typeof appWrite = () => Promise.reject(new Error("Not in the app."));
