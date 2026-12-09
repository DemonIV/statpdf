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
- **Two build targets** (`next.config.ts`; the App Store side is in `docs/APP_STORE.md`):
  - web (`npm run build`): the site, free and unchanged.
  - app (`npm run build:app`): a static export (`out/`) that Capacitor bundles into the iOS app (`ios/`), with the paywall. `NEXT_PUBLIC_BUILD_TARGET` is inlined, so `IS_APP` (`src/lib/app/target.ts`) is a compile-time constant.
  - Route files whose segment config needs Cache Components are `page.web.tsx`/`layout.web.tsx`, each with a `*.app.tsx` twin that re-exports it; web-only route handlers are `*.web.ts(x)`. Metadata files (sitemap, robots, manifest, apple-icon) keep their names and export `generateStaticParams`, because Turbopack does not detect them with a compound extension.
  - `turbopack.resolveExtensions` tries `.<target>.tsx`/`.<target>.ts` first. An app-only module has a `*.web.ts(x)` stub with the same exports, typed against the real one (`typeof`), so StoreKit and Capacitor never reach the web bundles; `GoogleTags.app.tsx` does the reverse. An `IS_APP` check alone is not enough: the import and its side effects stay in the bundle. After touching this, grep `.next/static` for `NativePurchases` and `Capacitor` (expect nothing); `build:app` fails if `out/` contains the test store or a Google tag URL.
  - Both targets build in `.next` (with `output: "export"`, `distDir` moves the export, not the build). Run `npm run build` again before `npm start`.
  - The Capacitor CLI needs Node 24: `npx -y -p node@24 node node_modules/@capacitor/cli/bin/capacitor sync ios`.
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

## Status (2026-12-09)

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
- PDF operations in `src/lib/pdf` with tests: load/save, pages, stamps, metadata, images, edits, lossless compression, security, OCR text layer, text and DOCX rebuilding, ZIP.
- All 20 PDF tool UIs (`src/components/tools/pdf/*`), registered in `ToolRenderer.tsx`:
  - shared kit in `pdf/kit` (labels, file sniffing, hooks, drop zone, password form, page grids, sortable list, controls, live preview, result panel);
  - the editor and signer in `pdf/editor`.
- Editing the text already in a PDF ("Metni düzenle", the default tool of `edit-pdf`), added 2026-11-20:
  - `src/lib/pdf/content`: content stream lexer with byte ranges, CMaps, glyph names, font model, run reader (`readPageText`) and rewriter (`replaceRuns`);
  - `src/lib/pdf/text-edit.ts`: the editor's session (runs in view coordinates, one-page previews);
  - `ReplaceItem` in `edit.ts`, applied before the drawn items;
  - fixtures `__fixtures__/{chromium,cairo,libreoffice}-text.pdf`, made by `scripts/text_fixture.mjs` (Playwright, pdftocairo, soffice).
- iOS app with a paywall (2026-12-09; see `docs/APP_STORE.md`):
  - `src/lib/paywall`: rules (`policy.ts`, tested), StoreKit adapter with a `--mock` test store, Keychain vault, entitlement store;
  - `src/components/paywall`: `GateProvider` (one per tool visit), `ResultGate`, `Paywall`, `AppStatus`; `src/lib/app`: target, share sheet, native clipboard;
  - in-app legal texts (`LegalContext.app`; `numbered()` numbers the sections, so optional ones leave no gap);
  - `ios/`: `StaticExportRouter` in `CapacitorView.swift`, `PrivacyInfo.xcprivacy`, icon and launch image from `scripts/app_icons.py`;
  - `scripts/serve-app.mjs` (`npm run preview:app`) and `scripts/app-paywall-e2e.mjs` (33 checks against a `--mock` build, all passing);
  - `scripts/app-screenshots.mjs` (`npm run screenshots:app`): App Store screenshots, iPhone 6.9" and iPad 13", TR and EN, plain and captioned, into the gitignored `app-store-screenshots/`.
- `typecheck`, `lint`, `test` (184), `build` (294 routes) and `build:app` (142 pages) are clean.
- Every statistics tool passes the sample-data smoke test, and every PDF tool passes an end-to-end run (upload → action → download) in both languages, on desktop and on an emulated phone, against `next start`.
- Wrap-up:
  - `README.md` rewritten in Turkish (setup, every variable, deploy, structure, tests, limits, licences).
  - The verification list in `docs/PLAN.md` passes, items 1–6.
  - The site ships the licences of what it serves: `public/fonts/OFL.txt`, plus the pdf.js and tesseract licences and a tessdata notice that `copy-assets` copies.
  - `package.json` sets `engines.node` to `>=20.9`.

The plan is complete. Out-of-plan phases are listed at the end of `docs/PLAN.md`. Before going live:
- set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` and the operator name and address;
- try the editor and signer by hand in Safari and Firefox (automated runs cover Chromium only);
- for the app: run the device checklist in `docs/APP_STORE.md` (StoreKit sandbox, Keychain, share sheet), and set `NEXT_PUBLIC_IOS_APP=1` on the website once the app is listed.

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
- **PDF tools:** each tool file holds its own TR/EN strings (`T`); shared strings are in `pdf/kit/labels.ts`.
  - Tool screens never import pdf-lib code directly. They call `loadOps()` or `loadTextOps()` from `src/lib/pdf/lazy.ts` when processing, and pass `preloadOps`/`preloadTextOps` to `usePdfFile` so the libraries load once a file is chosen. This keeps a PDF tool page as light as a statistics page.
  - Helpers needed while rendering live in dependency-free modules: `units`, `plans`, `numbering`, `edit-style`, `image-info`, `errors`, `text`. Keep them free of pdf-lib imports.
  - Watermark and page number previews (`useLivePreview`) run the real operation on a one-page copy, so the preview is the output.
  - Editor items are in page view points (top left, rotation applied). On-screen text uses the same font files and CSS line height as `applyEdits`, so text lands where it was typed.
  - On phones the editor pins only its row of tools; a pinned options panel covered half the screen.
- **Editing existing text:**
  - A run is one line in one font, size and colour, read from the page's own content stream (form XObjects are not entered). Run indices come from reading the page, so the editor, the preview and `applyEdits` must read the same bytes; `ReplaceItem.original` guards that.
  - `replaceRuns` keeps the text the old and new versions share at the start, redraws the changed middle and moves the shared end by the change in width. Removed glyphs become TJ adjustments, so nothing else on the page moves. Keep that property: the test "changes nothing outside the rewritten run" compares every pixel.
  - Word and cairo embed each font twice (WinAnsi and Identity-H) and switch copies letter by letter. Runs join glyphs across such copies (`sameFace`), and new text picks, letter by letter, whichever copy has the glyph.
  - New text uses the document's fonts only for codes the file proves exist (used on the page, listed in ToUnicode/Differences, or a non-embedded font); a word no copy can draw uses Arimo/Tinos. Do not widen this without checking the glyph exists, or subset fonts print blanks.
  - `replaceRuns` calls `page.node.normalize()` before reading, so pdf-lib's q/Q wrapper is part of the rewritten stream and later drawing on the page is not thrown off.
  - The editor previews rewritten pages by rendering the real output of a one-page copy; while typing, the old glyphs are covered with the colour sampled around the run (`editor/sample.ts`).
  - OCR language data is self-hosted (`public/vendor/tessdata`, from `@tesseract.js-data/*`); no request leaves the site. The sandbox blocks jsDelivr, so do not rely on it in tests.
- **Paywall (app only):**
  - Rules live in `src/lib/paywall/policy.ts`. One free use is one tool visit in which the user first gets a result from their own data; everything on that page stays free. Sample data, default inputs and `test-selector` are always free. Leaving the page ends the visit (`GateProvider` is keyed by tool id).
  - Statistics tools feed the gate through `useTrackResult(toolId, signature)`. Keep passing `null` for defaults and invalid input, or defaults get locked (or spend the free use). `ToolShell` reports the sample data button and typed edits (`isDataEdit`).
  - PDF tools: a finished file shown through `ResultPanel` is gated. Output shown anywhere else must be wrapped in `ResultGate` (see `PdfToText`, `OcrPdf`).
  - Never write the price: it comes from StoreKit. Product id `statpdf.full`.
  - Files leave through `downloadBlob` (`src/lib/download.ts`): WKWebView ignores `<a download>`, so the app writes to its cache and opens the share sheet. Copying goes through `copyPlain`/`copyRich`, which fall back to the native clipboard.
  - App copy must not call the app free or point to the website as a way around the purchase (App Review 3.1.1); `src/lib/i18n/ui.ts` and the legal texts have app variants.
  - The site's copy says "in your browser" and "reload the page". In the app, `forDevice()` (`src/lib/app/device-copy.ts`) rewrites those phrases to "on your device" in tool content, guides, `ui.ts` and the PDF labels. It works on whole phrases: Turkish "tarayıcı" also means scanner. New copy that says where the work happens must match a phrase there; `device-copy.test.ts` fails otherwise.
  - Test: `npm run build:app -- --mock`, `npm run preview:app`, `node scripts/app-paywall-e2e.mjs`. Type only after hydration (the script waits for it). Build again without `--mock` before `npm run cap:sync`.
- **pdf.js 6:** close a document through its loading task (`task.destroy()`); `PDFDocumentProxy.destroy` is gone. `fontExtraProperties: true` exposes font names, which carry "Bold"/"Italic".
- **Verifying tools:**
  - Statistics: a Playwright script that opens each tool page, clicks "Örnek veri"/"Sample data" and checks for console errors and an empty result catches most regressions.
  - PDF: upload a sample, run the main action, wait for the result panel and check the download. Next's route announcer has `role="alert"`, so exclude `#__next-route-announcer__` when looking for error notices.
  - Run both against `next start`, not only `next dev`.
  - SEO: every URL in `/sitemap.xml` should answer 200 with its own title, a description, a canonical equal to the sitemap URL, `hreflang` tr/en/x-default (x-default is the English page), valid JSON-LD and an `og:image` that answers 200.
  - Consent: build with test IDs passed on the command line (never in `.env.local`), e.g. `NEXT_PUBLIC_GA_ID=G-TEST12345`. Then check `window.dataLayer`: defaults denied before a choice, an `update` with denied or granted after it, and the choice remembered on the next visit. In `basic` mode nothing may be requested from Google before consent. Rebuild without the IDs afterwards.

