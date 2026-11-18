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
  - Libraries: `@cantoo/pdf-lib`, `@pdf-lib/fontkit`, `pdfjs-dist`, `fflate`, `docx`, `tesseract.js`.
  - `scripts/copy-assets.mjs` copies the pdf.js and tesseract worker files into `public/vendor` (gitignored; runs on postinstall, predev and prebuild).
  - Fonts for PDF output are in `public/fonts`.
- **Google:** GA4, Ads, AdSense, Consent Mode v2 and site verification are all driven by `NEXT_PUBLIC_*` variables. See `.env.example` and `src/lib/env.ts`. With no IDs set, no Google script loads.
- **Design tokens:** defined in `src/app/globals.css`. Use the component classes there (`.shell`, `.btn`, `.control`, `.apa-table`, `.prose`, `.toc-row`, …).
- **Number formatting:** use `src/lib/format.ts`. Turkish uses a decimal comma and "%x"; English uses APA ".021".

## Status (2026-11-19)

Done:
- Scaffold.
- Statistics engine and tests.
- i18n, registry, all tool content (55 tools × 2 languages), 6 guides × 2 languages.
- SEO helpers, layout components, consent banner, ad slots.
- Views: Home, Hub, Tool, Guides.
- `ContentBlocks` (`[[tool-id|text]]`, `[[/path|text]]`, `[[https:…|text]]` links).

Next, in order:
1. **Legal pages.** `src/content/legal/types.ts` exists.
   - Still to write: `tr.ts`, `en.ts`, `index.ts` and `src/views/LegalView.tsx`.
   - Pages: about, contact, privacy (KVKK and GDPR), cookies, terms.
   - Texts are built from a `LegalContext` and list only the Google services that are configured.
   - Use `OPERATOR` and `LEGAL_UPDATED` from `src/lib/site.ts`.
2. **Route tree.**
   - Root layouts `src/app/(tr)/layout.tsx` and `src/app/en/layout.tsx`, built on `SiteShell`. Each needs a metadata title template `"%s | StatPDF"`, `metadataBase` and verification tags. Consider `export const ensureStatic = 'navigation'` so unknown slugs return a real 404.
   - All pages, plus a `not-found.tsx` per locale.
   - `src/app/global-not-found.tsx`: bilingual, and it must import `globals.css` and the fonts itself.
   - Delete the scaffold leftovers: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/favicon.ico` and `public/*.svg`.
3. **Site files.**
   - `sitemap.ts` (with `alternates.languages`), `robots.ts`, `manifest.ts`, `icon.svg`, `apple-icon.tsx`, and an `ads.txt/route.ts` built from `NEXT_PUBLIC_ADSENSE_CLIENT`.
   - Open Graph images through `next/og`, using the fonts in `src/assets/fonts`.
   - After the build, check that pages without their own OG image still get `og:image`.
4. Run `npm run typecheck`, `npm run lint` and `npm run build` until they are clean.
5. **Statistics tool UIs.**
   - Shared input and result components, APA sentence, SVG charts.
   - All 35 tools, registered in `src/components/tools/ToolRenderer.tsx`; call `trackToolComplete`.
6. **PDF.** Pure ops in `src/lib/pdf` (`Uint8Array` → `Uint8Array`, tested in Node), then the 20 tool UIs.
7. **Wrap-up.**
   - Rewrite `README.md` (setup, IDs, deploy).
   - Run the verification list in `docs/PLAN.md`.
