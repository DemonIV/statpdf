import type { shareFile as appShareFile } from "./share-file";

// Website build: never called (isNativeApp() is false); keeps Capacitor out
// of the bundles. See next.config.ts.
export const shareFile: typeof appShareFile = () => Promise.reject(new Error("Not in the app."));
