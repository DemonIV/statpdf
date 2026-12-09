import type { GateProvider as AppGateProvider } from "./GateProvider";

// Website build: no paywall, so no visit to track (see ResultGate.web.tsx).
export const GateProvider: typeof AppGateProvider = ({ children }) => <>{children}</>;
