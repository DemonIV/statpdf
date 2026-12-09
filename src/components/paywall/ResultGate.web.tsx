import type { ResultGate as AppResultGate } from "./ResultGate";

// Website build: there is no paywall, the result is shown as it is. The
// website resolves "./ResultGate" to this file (turbopack.resolveExtensions in
// next.config.ts), so StoreKit and Capacitor never reach its bundles.
export const ResultGate: typeof AppResultGate = ({ children }) => <>{children}</>;
