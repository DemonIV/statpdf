import type { NextConfig } from "next";

// One source tree, two build targets:
//
// - web (default): the site, server-rendered with Cache Components.
// - app (NEXT_PUBLIC_BUILD_TARGET=app, see scripts/build-app.mjs): a static
//   export that Capacitor bundles into the iOS app.
//
// A static export cannot use Cache Components (it needs PPR), and it cannot
// export route handlers that have no generateStaticParams. So route handlers
// that exist only on the web are named *.web.ts(x) (Open Graph cards,
// ads.txt), and the route files whose segment config needs Cache Components
// are page.web.tsx / layout.web.tsx with a page.app.tsx / layout.app.tsx twin
// that re-exports them without it. Each target sees only its own suffix:
// "page.app.tsx" is not a page on the web, "page.web.tsx" is not a page in
// the app. Metadata files (sitemap, robots, manifest, apple-icon) keep their
// names, because Turbopack does not detect them with a compound extension;
// they export generateStaticParams instead.
const target = process.env.NEXT_PUBLIC_BUILD_TARGET === "app" ? "app" : "web";
const extensions = ["tsx", "ts", "jsx", "js"];
const pageExtensions = [...extensions.map((ext) => `${target}.${ext}`), ...extensions];

// Inlined in both targets so that app-only code is a dead branch, and is
// left out of the bundles, on the web (see src/lib/app/target.ts).
const env = {
  NEXT_PUBLIC_BUILD_TARGET: target,
  // Browser preview of the app with a simulated App Store (tests only).
  NEXT_PUBLIC_IAP_MOCK: target === "app" && process.env.NEXT_PUBLIC_IAP_MOCK === "1" ? "1" : "",
};

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const longCache = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
];

const turbopack: NextConfig["turbopack"] = {
  // App-only modules (the paywall, StoreKit, Capacitor plugins) have a
  // *.web.ts(x) stub next to them with the same exports, and web-only ones
  // (Google tags) an *.app.tsx stub. Each target resolves an import to its
  // own stub first, so the other target's code never reaches its bundles; an
  // IS_APP check alone leaves the import, and its side effects, in.
  // TypeScript and Vitest use the real modules.
  resolveExtensions: [`.${target}.tsx`, `.${target}.ts`, ".tsx", ".ts", ".jsx", ".js", ".mjs", ".json", ".node"],
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

const experimental: NextConfig["experimental"] = {
  // Two root layouts (tr at "/", en at "/en") share one 404 for unmatched URLs.
  globalNotFound: true,
};

const webConfig: NextConfig = {
  pageExtensions,
  env,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental,
  turbopack,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/vendor/:path*", headers: longCache },
      { source: "/fonts/:path*", headers: longCache },
    ];
  },
};

const appConfig: NextConfig = {
  pageExtensions,
  env,
  output: "export",
  experimental,
  turbopack,
};

export default target === "app" ? appConfig : webConfig;
