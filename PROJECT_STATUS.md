# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3` → `2275903`). See [roadmap](ROADMAP.md),
[architecture](docs/architecture.md), and the full
[pre-release audit & release plan](docs/release-readiness.md).

## Phase 2 Status — 20 verified tools · 7 MIT Libraries · Stage 2 Feasibility Documented

All 10 original tools + **all 8 Stage 1 Essential Tools** + **2 Stage 2
local tools** (**20 total**) and **7 reusable MIT libraries** are live locally
and verified with zero regressions. Remaining 5 Stage 2 tools (**PDF
Compressor**, **Image to Text OCR**, **PDF to Word**, **Word to PDF**, **Excel
to PDF**) are honestly assessed in
[`docs/stage2-feasibility.md`](docs/stage2-feasibility.md) — **no misleading
or fake conversions are listed.** **No merge to `main`, live production
deployment, npm publication, or public release has been triggered.**

### New Scalable Navigation & Pages (Milestone 1)

- Compact homepage (`/`) with global `/` search, 6 category cards, 6 featured tools, View All Tools CTA, opt-in saved/recent strip, and library pills (`docs/home.png`).
- Dedicated routes: `/tools/` (`docs/tools.png`), `/tools/pdf/`, `/tools/image/`, `/tools/document/`, `/tools/text/`, `/tools/developer/`, `/tools/privacy/`, `/libraries/` (`docs/libraries.png`).
- Desktop mega menu (Escape/click-outside), mobile drawer menu, breadcrumbs, related tools, and opt-in `localStorage` preferences for tool IDs only (`src/lib/preferences.ts` — writes zero keys by default).
- Updated `public/sitemap.xml` (29 URLs) and `scripts/generate-seo.mjs`.

### Verified Tools (20/20)

1. **Word & character counter (`/word-counter/`)** — `@privy-tools/text` `0.2.0`
2. **JSON formatter & validator (`/json-formatter/`)** — `@privy-tools/json` `0.1.0`
3. **Text cleanup (`/text-cleanup/`)** — `@privy-tools/text` `0.2.0`
4. **Text comparison (`/text-compare/`)** — `@privy-tools/text` `0.2.0`
5. **CSV converter (`/csv-converter/`)** — `@privy-tools/csv` `0.1.0` + `@privy-tools/json` `0.1.0`
6. **Image resizer (`/image-resizer/`)** — `@privy-tools/image` `0.2.0`
7. **Image format converter (`/image-converter/`)** — `@privy-tools/image` `0.2.0`
8. **Metadata inspector & remover (`/metadata-remover/`)** — `@privy-tools/metadata` `0.1.0`
9. **PDF merger (`/pdf-merger/`)** — `@privy-tools/pdf` `0.4.0` (`pdf-lib` `1.17.1`, MIT)
10. **PDF splitter (`/pdf-splitter/`)** — `@privy-tools/pdf` `0.4.0` (`pdf-lib` `1.17.1`, MIT)
11. **Image to PDF (`/image-to-pdf/`)** — `@privy-tools/pdf` `0.4.0` + `@privy-tools/image` `0.2.0` (`docs/image-to-pdf.png`)
12. **Image compressor (`/image-compressor/`)** — `@privy-tools/image` `0.2.0` (`docs/image-compressor.png`)
13. **Image cropper (`/image-cropper/`)** — `@privy-tools/image` `0.2.0` (`docs/image-cropper.png`)
14. **PDF page remover (`/pdf-page-remover/`)** — `@privy-tools/pdf` `0.4.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-page-remover.png`)
15. **PDF rotator (`/pdf-rotator/`)** — `@privy-tools/pdf` `0.4.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-rotator.png`)
16. **PDF page reorder (`/pdf-page-reorder/`)** — `@privy-tools/pdf` `0.4.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-page-reorder.png`)
17. **PDF to image (`/pdf-to-image/`)** — `pdfjs-dist` `6.5.438` + `pageRanges.ts` (`docs/pdf-to-image.png`)
18. **PDF text extractor (`/pdf-text-extractor/`)** — `pdfjs-dist` `6.5.438` + `@privy-tools/text` `0.2.0` (`docs/pdf-text-extractor.png`)
19. **Add PDF page numbers (`/pdf-page-numbers/`)** — `@privy-tools/pdf` `0.4.0` (`docs/pdf-page-numbers.png`)
20. **QR code generator (`/qr-code-generator/`)** — `@privy-tools/qr` `0.1.0` (`qrcode` `1.5.4`, MIT) (`docs/qr-code-generator.png`)

## Local & CI Evidence (2026-12-28)

- **`npm audit`**: **0 vulnerabilities** (180 packages; added `pdfjs-dist` `6.5.438` Apache-2.0 and `qrcode` `1.5.4` MIT).
- **Stage 2 Batch 1 verification (local)**:
  - `npm run lint` / `npm run check`: **PASS**
  - `npm test` (Vitest 5.1.2): **54/54 PASS** (`text` 16, `json` 8, `csv` 7, `image` 7, `metadata` 5, `pdf` 9, `qr` 2)
  - `npm run build` (Vite 8.4.4 MPA): **PASS (4.49 s)** — 7 standalone libraries + 30 HTML entries (29 routes + `404.html`).
  - `npm run e2e` (Playwright Chromium desktop & mobile): **30/30 PASS (1.7 m)** — zero axe violations, strict CSP (`worker-src 'self'`, `connect-src 'none'`, zero inline styles), offline processing across all 20 tools, empty storage by default.
- **GitHub Actions CI**: `1f83717` (run `52163075350`) — **success** (**14/14** consecutive green runs through `1f83717`; `529c179`, `498f75a`, `601e322`, `0768078` pushed cleanly).
- **Temporary Firebase Hosting preview deploy (previous `1f83717` snapshot, Spark Free — `live` untouched)**:
  - **Preview URL**: `https://privy-tools--preview-pr59yc1d.web.app` (version `a598922dbb8bd0b6`, expires **`2027-01-03T19:47:49Z`** / 7 days).
  - **Live HTTP headers verified**: `200` on all 11 routes, `Content-Security-Policy` (`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`), `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security: max-age=31556926; includeSubDomains; preload`, **`X-Robots-Tag: noindex`** (not indexed by search engines!), `Cache-Control: public, max-age=0, must-revalidate` (HTML) & `public, max-age=31536000, immutable` (`/assets/**`).
  - **Routing & SEO files verified**: `/word-counter` → `301` → `/word-counter/`, `/this-route-does-not-exist/` → `404` serving custom `404.html` with CSP + `noindex`, `/robots.txt` & `/sitemap.xml` (`11` URLs) → `200`.
  - **Live Playwright verification (all 10 tools + 11 routes)**: desktop (`1366×900` light) & mobile (`360×800` dark) — direct URLs, page refresh, navigation, 404, empty storage, zero horizontal overflow, **zero axe violations**, `POST_LOAD_NETWORK_REQUESTS []`, `EXTERNAL_REQUESTS []`, `NON_GET_REQUESTS []`, `PAGE_ERRORS []`. (Only expected console message was the single `404` from the deliberate `/missing-path/` check.)
  - **Live Lighthouse 12.8.2 mobile (5 key HTTPS preview routes)**:
    - `/` : **100** Perf / **100** A11y / **100** BP / `61`* SEO | LCP `1,318 ms` | CLS `0` | TBT `22 ms`
    - `/word-counter/` : **100** / **100** / **100** / `61`* | LCP `1,246 ms` | CLS `0` | TBT `55 ms`
    - `/json-formatter/` : **100** / **100** / **100** / `61`* | LCP `1,293 ms` | CLS `0` | TBT `1 ms`
    - `/image-resizer/` : **100** / **100** / **100** / `61`* | LCP `1,287 ms` | CLS `0` | TBT `0 ms`
    - `/pdf-merger/` : **100** / **100** / **100** / `61`* | LCP `1,344 ms` | CLS `0` | TBT `0 ms`
    - \* `SEO: 61` is expected on the **preview** channel because Firebase sends `X-Robots-Tag: noindex` to block indexing (plus `connect-src 'none'` blocks Lighthouse's in-page `robots.txt` probe).
  - **Spark quota note**: CLI does not expose live byte-quota counters; check the Firebase Console **Usage and billing** tab directly. Built `dist/` payload is lightweight (~0.7 MB total, `pdf.worker.js` lazy-loaded strictly on PDF routes). No billing account attached.
- **Firebase Hosting preparation (`privy-tools`, `https://privy-tools.web.app`)**:
  - Installed official Firebase CLI `16.0.1` globally (**no Firebase JS SDK** or backend services added to `package.json`).
  - `firebase.json`, `.firebaserc`, `.gitignore`, custom `404.html`, `public/robots.txt`, `public/sitemap.xml`, canonical/`og:url` on all 11 HTML pages, manual-only `.github/workflows/firebase-hosting.yml`.
  - Remote project access verified (`privy-tools`, project number `713786779658`, single isolated project, `live` channel untouched).
- **Node standardization**: `.nvmrc` (`24`), `.node-version` (`24`), `package.json` `engines: >=24.0.0 <27.0.0` (CI baseline: Node 24 LTS; local desktop verified on Node 26.15.1 / npm 11.21.3).
- **`npm audit`**: **0 vulnerabilities** (148 packages). Note: `pdf-lib` `1.17.1` was last published on `2022-05-12`; monitor advisories via Dependabot and `npm audit`.
- **`npm run lint` / `npm run check`**: **PASS** (strict TS, ESLint across `src`, all 6 packages, `tests`).
- **`npm test` (Vitest 5.1.2)**: **47/47 PASS** (`text` 16, `json` 8, `csv` 7, `image` 5, `metadata` 5, `pdf` 6).
- **`npm run build` (Vite 8.4.4 MPA)**: **PASS (743 ms)** — 6 standalone libraries + 12 HTML entries (11 routes + `404.html`).
- **`npm run e2e` (Playwright Chromium)**: **20/20 PASS (21.9 s)** — axe, CSP (`connect-src 'none'`, `img-src 'self' blob:`), zero external requests, offline edits/processing, empty storage.
- **Cross-browser (all 11 routes)**: **Chromium**, **Firefox 162.0.1**, **WebKit 27.2** — all **PASS**. Note: Firefox `Intl.Segmenter` (`"en"`) counts `5` words vs `6` in Chromium/WebKit on the multilingual example (`34` chars / `60` bytes identical on all 3).
- **Standalone `npm pack` consumer test**: **6/6 PASS** (all 6 libraries installed as tarballs in isolated ESM project, `sideEffects: false`, `LICENSE`, `README.md`, `CHANGELOG.md`, `dist/index.{js,d.ts}`).
- **Lighthouse 12.8.2 mobile (all 11 routes, local `vite preview` + CSP, no field/CrUX data)**:
  - Performance: **99–100** across all 11 routes (`/` 100, `/json-formatter/` 100, `/text-cleanup/` 100, `/text-compare/` 100; remaining 7 routes 99).
  - Accessibility: **100** across all 11 routes.
  - Best Practices: **100** across all 11 routes.
  - LCP: **1,550–1,670 ms** (< 2.5 s target). CLS: **0–0.0002** (< 0.1 target). TBT: **0–3 ms**.
  - SEO: **92** across all 11 routes — sole deduction is `robots-txt` because Lighthouse's in-page fetch was blocked by our own `connect-src 'none'` CSP (`dist/robots.txt` is present and valid).

## Security & Robustness Fixes in This Audit

- Prevented excessive allocation in `parsePageRanges()` before `maxPages` checks (`packages/pdf`).
- Caught `pdf-lib` `getPageCount()` / `getPageIndices()` failures on truncated `%PDF-` headers (`packages/pdf`).
- Enforced 50 MB / 100 MB / 50-file guards **before** `file.arrayBuffer()` in PDF Merger & Splitter.
- Required `IEND` chunk in PNG metadata parsing + 50 MB input cap (`packages/metadata`).
- Released Canvas backing stores eagerly in `finally` blocks and caught decode errors (`src/lib/imageCanvas.ts`).
- Added subpath-safe `appUrl()` (`src/lib/paths.ts`) and build-time SEO script (`scripts/generate-seo.mjs`).

## Remaining Pre-Release Decisions (Owner Approval Required)

1. Approve first Firebase Hosting deployment (recommended: temporary `preview` channel first to inspect live HTTP headers via `curl -I`, then `live`).
2. Add GitHub repo secret `FIREBASE_SERVICE_ACCOUNT_PRIVY_TOOLS` only when ready to trigger manual GitHub Actions deployments.
3. Complete real-device mobile + manual screen-reader verification.
4. Confirm GitHub private vulnerability reporting is enabled.
5. Approve PR merge `feature/local-text-tools` → `main` and release tag (`v1.0.0` or `v0.2.0`).
6. Keep npm packages `"private": true` until npm scope availability and publication are approved.
