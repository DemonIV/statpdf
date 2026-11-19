@AGENTS.md

# StatPDF: notes for Claude Code

The approved plan is in `docs/PLAN.md` (Turkish). Talk to the user in Turkish.
Code, comments and commit messages are in English.

## Stack and conventions

- **Framework:** Next.js 16.4 (App Router, Turbopack) with `cacheComponents: true`, `partialPrefetching: true` and `experimental.globalNotFound`.
  - Read `node_modules/next/dist/docs/` before using any Next API.
  - `dynamicParams` is not available.
  - `generateStaticParams` must return at least one param.
  - `params` is a Promise.
- **Libraries:** React 19, TypeScript strict, Tailwind v4 through the `@tailwindcss/turbopack` loader. The `@` alias points to `src`.
- **Two root layouts, no proxy:**

  | Language | Folder | URLs |
  |---|---|---|
  | Turkish | `src/app/(tr)/…` | root: `/istatistik/...`, `/pdf/...`, `/rehber/...` |
  | English | `src/app/en/…` | `/en/statistics/...`, `/en/pdf/...`, `/en/guides/...` |

  Route files are thin wrappers around the views in `src/views/*`.
- **Single source of truth for tools:** `src/lib/tools/registry.ts` (id, category, group, TR/EN slug).
  - Copy lives in `src/content/tools/{tr,en}`.
  - URLs come from `src/lib/i18n/routes.ts`.
  - Interface strings live in `src/lib/i18n/ui.ts`.
- **Statistics engine:** `src/lib/stats/*` is dependency-free TypeScript.
  - `npm test` (vitest) compares it with `__tests__/reference.json`, which `scripts/stats_reference.py` generates with SciPy.
  - Keep all 42 tests passing.
- **PDF stack:** everything runs in the browser.
  - Libraries: `@cantoo/pdf-lib`, `@cantoo/fontkit` (not `@pdf-lib/fontkit`, whose subsetting crashes on Arimo), `pdfjs-dist`, `fflate`, `docx`, `tesseract.js`.
  - Pure operations live in `src/lib/pdf` (bytes in, bytes out, no DOM) and are tested in Node against pdf.js, which also renders pages there through `@napi-rs/canvas`.
  - Always go through `loadPdf`/`savePdf` in `src/lib/pdf/core.ts`: they work around pdf-lib's decryption bugs, drop stale cross-reference streams and prune unreachable objects.
  - Encrypt only through `protectPdf`: pdf-lib's writer leaves dictionary strings unencrypted.
  - `scripts/pdf_fixtures.py` (pypdf, Pillow) generates the encrypted PDFs and oriented JPEGs in `src/lib/pdf/__fixtures__`.
  - `scripts/copy-assets.mjs` copies the pdf.js and tesseract worker files into `public/vendor` (gitignored; runs on postinstall, predev and prebuild).
  - Fonts for PDF output are in `public/fonts`.
- **Google:** GA4, Ads, AdSense, Consent Mode v2 and site verification are all driven by `NEXT_PUBLIC_*` variables. See `.env.example` and `src/lib/env.ts`. With no IDs set, no Google script loads.
- **Design tokens:** defined in `src/app/globals.css`. Use the component classes there (`.shell`, `.btn`, `.control`, `.apa-table`, `.prose`, `.toc-row`, …).
- **Number formatting:** use `src/lib/format.ts`. Turkish uses a decimal comma and "%x"; English uses APA ".021".

## Status (2026-11-18)

Done:
- Scaffold.
- Statistics engine and tests.
- i18n, registry, all tool content (55 tools × 2 languages), 6 guides × 2 languages.
- SEO helpers, layout components, consent banner, ad slots.
- Views: Home, Hub, Tool, Guides, Legal, NotFound.
- `ContentBlocks` (`[[tool-id|text]]`, `[[/path|text]]`, `[[https:…|text]]` links).
- Legal pages (`src/content/legal`), built from a `LegalContext`; they list only the Google services that are configured.
- Route tree: both root layouts (`ensureStatic = 'navigation'`), all pages, a `not-found.tsx` per locale and a bilingual `global-not-found.tsx`.
- Site files: `sitemap.ts`, `robots.ts` (disallows Vercel previews), `manifest.ts`, `icon.svg`, `apple-icon.tsx`, `ads.txt/route.ts`.
- Open Graph cards for all 140 pages (see notes below).
- All 35 statistics tool UIs (`src/components/tools/stats/*`), registered in `ToolRenderer.tsx`:
  - shared kit in `src/components/tools/kit` (fields, groups, count grid, results, clipboard, hooks);
  - SVG charts in `src/components/charts` (frame with tooltip, table view and SVG/PNG export);
  - APA sentence helpers in `src/lib/apa.ts`.
- `typecheck`, `lint`, `test` (52) and `build` (294 routes) are clean; every tool page passes a browser smoke test in both languages.

Next, in order:
1. **PDF.** Pure ops in `src/lib/pdf` (`Uint8Array` → `Uint8Array`, tested in Node), then the 20 tool UIs.
2. **Wrap-up.**
   - Rewrite `README.md` (setup, IDs, deploy).
   - Run the verification list in `docs/PLAN.md`.

## Notes

- **Open Graph:** `pageMetadata()` sets `og:image` explicitly to `/og/<page path>.png`. The `/og/[...path]` route renders the card from the registry in `src/lib/og/cards.ts`.
  - We do not rely on `opengraph-image` files: a page's own `openGraph` replaces its parents', so a layout-level image would be dropped.
  - A new page that uses `pageMetadata()` needs a card in that registry, or its `og:image` returns 404.
  - Fonts are read with `readFileSync` because async file I/O stops a route handler from being prerendered.
- **404s:** `notFound()` for an unknown slug returns status 404. The HTML is Next's recovery shell (`<html id="__next_error__">`), and the browser renders the locale's `not-found` from the Flight data in the same response. This is Next 16.4 behavior, not a bug.
- **Local server:** stop `next start` with `pkill -f next-server`. `pkill -f "next start"` leaves the server running on the old build.
- **Statistics tools:** each tool file holds its own TR/EN strings (`T`), sample data and APA sentence builder, and uses the kit for everything else.
  - Report results with `useTrackResult(toolId, signature)`; pass `null` while there is no valid result or while the inputs are still the defaults.
  - Sample data must be deterministic (use `seeded()` from `stats/shared.tsx`, never `Math.random`), because tools are server-rendered.
  - APA numbers: `format.ts` drops the leading zero of bounded values in both languages (`p = ,021`, `r = −,42`), as the plan and the APA guide do.
- **Charts draw only in the browser** (`ChartFrame` waits for `useIsClient`). `Math.exp`/`pow` can differ in the last bit between Node and the browser, which made SVG coordinates mismatch during hydration. Never render computed coordinates on the server.
- **Chart colours:** series use `--series-1…6` (validated for colour-vision deficiency in both themes). Downloads always use the light palette in `charts/palette.ts`.
- **Verifying tools:** a Playwright script that opens each tool page, clicks "Örnek veri"/"Sample data" and checks for console errors and an empty result catches most regressions; run it against `next start`, not only `next dev`.

