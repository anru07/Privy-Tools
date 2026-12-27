# Unreleased

- Prepare Firebase Hosting (Spark Free, `privy-tools`, `https://privy-tools.web.app`)
  without installing Firebase JS SDK or enabling any paid/backend services:
  - Add `firebase.json` (strict CSP, security headers, caching rules,
    `trailingSlash: true`, `dist/` output), `.firebaserc`, and `.firebase/`
    in `.gitignore`.
  - Add custom `404.html` (`src/pages/notFound.tsx`, `src/entries/notFound.tsx`,
    `noindex`) to Vite MPA build.
  - Configure `public/robots.txt`, `public/sitemap.xml`, canonical URLs, and
    `og:url` across all 11 routes for `https://privy-tools.web.app`.
  - Add manual-only `.github/workflows/firebase-hosting.yml`
    (`workflow_dispatch`, requires typing `DEPLOY`, full CI gate before deploy).
  - Verified locally in Firebase Hosting emulator (`firebase-tools` `16.0.1`).
- Release-readiness QA audit (`docs/release-readiness.md`):
  - Guard `parsePageRanges` against excessive allocation before enforcing
    `maxPages`, cap spec length, catch `pdf-lib` `getPageCount()` failures on
    truncated PDFs, and enforce PDF file size limits before `arrayBuffer()`.
  - Require `IEND` chunk in PNG parser (`@privy-tools/metadata`), add 50 MB
    input cap, and eagerly release Canvas backing stores (`imageCanvas.ts`).
  - Add `.nvmrc`, `.node-version`, root `engines`, `sideEffects: false` and
    repository metadata across all 6 packages.
  - Add subpath-safe `appUrl()` helper (`PRIVY_TOOLS_BASE`), `public/robots.txt`,
    and build-time `scripts/generate-seo.mjs` (`PRIVY_TOOLS_ORIGIN`).
  - Verify standalone `npm pack` install of all 6 libraries, Chromium +
    Firefox 162.0.1 + WebKit 27.2 across all 11 routes, Lighthouse 12.8.2 across
    all 11 routes (99–100 Perf, 100 A11y, 100 BP), and GitHub Actions
    `52113492103` (`2275903`).
- Complete all 10 Phase 2 tools! Add `@privy-tools/pdf` (`0.1.0`, peer dep
  `pdf-lib` `1.17.1` MIT, 0 audit vulnerabilities), `/pdf-merger/`,
  `/pdf-splitter/`, shared `src/pdf.worker.ts` (lazy-isolated strictly to PDF
  routes), 3 PDF unit tests (43/43 total), and Playwright e2e + axe tests
  (20/20 total) with real screenshots (`docs/pdf-merger.png`,
  `docs/pdf-splitter.png`).
- Streamline shared header navigation to `All tools`, `Text`, `JSON`, `Images`,
  and `PDF` so all links stay crisp on desktop and mobile.
- Fix library metadata badge on the homepage so `@privy-tools/pdf` accurately
  displays `MIT · peer: pdf-lib`.
- Add standalone zero-dependency `@privy-tools/metadata` library (`0.1.0`) with
  binary JPEG/PNG/WebP metadata inspection (including Exif GPS pointer
  detection), lossless stripping with optional ICC profile preservation,
  WebP `RIFF`/`VP8X` updates, and 4 unit tests (40/40 total).
- Add `/metadata-remover/` static route, Web Worker, UI, Playwright e2e + axe
  tests (18/18 total, fixed heading-order & size column wrap), and screenshot
  (`docs/metadata.png`).
- Add standalone zero-dependency `@privy-tools/image` library (`0.1.0`) with
  PNG/JPEG/WebP magic-byte detection, file/dimension bounds, aspect-ratio
  resize math, filename sanitization, byte formatting, and 5 unit tests (36/36
  total).
- Add `/image-resizer/` and `/image-converter/` static routes using
  browser-native `createImageBitmap` + `<canvas>`, EXIF orientation support,
  transparency detection/warnings, and strict `URL.revokeObjectURL` cleanup.
- Update CSP in `public/_headers` from `img-src 'self'` to `img-src 'self' blob:`
  for strictly local in-memory image previews.
- Add standalone zero-dependency `@privy-tools/csv` library (`0.1.0`) with
  RFC 4180 parsing, lossless CSV ↔ JSON conversion, duplicate-header and
  ragged-row warnings, and spreadsheet formula-injection detection /
  neutralization, plus 7 unit tests (31/31 total).
- Add `/csv-converter/` static route, Web Worker (combining `@privy-tools/csv`
  and `@privy-tools/json` for lossless JSON → CSV), UI, Playwright e2e + axe
  tests (14/14 total), and screenshot (`docs/csv.png`).
- Bump `@privy-tools/text` to `0.2.0` with composable `cleanupText` utilities
  and bounded LCS `diffLines` comparator, plus unit tests (16/16 total).
- Add `/text-cleanup/` and `/text-compare/` static routes, Web Workers, UIs,
  Playwright e2e + axe tests, and real desktop screenshots (`docs/cleanup.png`,
  `docs/compare.png`, updated `docs/home.png`).
- Add professional homepage, shared navigation, skip link, footer, structured
  English strings (`src/i18n/en.ts`), responsive design tokens, and searchable
  tool directory with category chips and `/` keyboard shortcut.
- Switch to Vite multi-page static routes (`/`, `/word-counter/`,
  `/json-formatter/`) for SEO metadata, static hosting compatibility, and
  per-tool bundle isolation.
- Add standalone zero-dependency `@privy-tools/json` library with strict
  RFC 8259 parsing, exact line/column/excerpt errors, duplicate-key warnings,
  lossless arbitrary-precision number preservation, formatting, minifying, and
  unit tests.
- Add JSON Formatter & Validator UI backed by `src/json.worker.ts` with file
  picker/drag-and-drop bounds, indent/sort/minify controls, copy/download with
  object URL cleanup, and offline support.
- Fix cross-platform CRLF clipboard assertion in `tests/app.spec.ts`, simplify
  Playwright `webServer` command for Windows, fix `hasText` ref-render bug in
  the counter, and remove inline styles for strict `style-src 'self'` CSP.
- Add real desktop screenshots for homepage and JSON formatter; verify 3 cold
  mobile Lighthouse runs, Chrome/Edge/Chromium smoke tests, and GitHub Actions.
- Add the Unicode counter, typed text library, example and self-hosting guide.
- Add local privacy checks, accessibility scans, CI configuration and dependency updates.
