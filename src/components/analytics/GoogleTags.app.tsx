import type { GoogleTags as WebGoogleTags } from "./GoogleTags";

// iOS app build: no Google tags at all, not even as dead code (the App Store
// privacy label says the app collects no data). The app resolves
// "./GoogleTags" to this file; see turbopack.resolveExtensions in
// next.config.ts. scripts/build-app.mjs checks the export for tag URLs.
export const GoogleTags: (...args: Parameters<typeof WebGoogleTags>) => null = () => null;
