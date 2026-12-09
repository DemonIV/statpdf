import type { CapacitorConfig } from "@capacitor/cli";

// The iOS app: Capacitor bundles the static export (`npm run build:app`,
// which writes ./out) and serves it from capacitor://localhost. Nothing is
// loaded from the network; StoreKit is the only service the app talks to.
//
// appId must match the bundle identifier registered in App Store Connect.
// Change it here before the first `npx cap sync ios` on your Mac; see
// docs/APP_STORE.md.
const config: CapacitorConfig = {
  appId: "com.statpdf.app",
  appName: "StatPDF",
  webDir: "out",
  backgroundColor: "#f6f8fb",
  ios: {
    // Pages lay themselves out around the notch with env(safe-area-inset-*).
    contentInset: "never",
    // Links to other sites open in Safari rather than inside the app.
    limitsNavigationsToAppBoundDomains: false,
  },
};

export default config;
