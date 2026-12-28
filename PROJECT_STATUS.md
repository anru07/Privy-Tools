# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3` → `2275903`). See [roadmap](ROADMAP.md),
[architecture](docs/architecture.md), and the full
[pre-release audit & release plan](docs/release-readiness.md).

## Phase 2 Status — 23 verified tools · 7 MIT Libraries · Self-Hosted OCR Live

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
21. **PDF compressor (`/pdf-compressor/`)** — `@privy-tools/pdf` `0.5.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-compressor.png`; lossless + opt-in scanned mode, honest no-reduction warning, 10.38 kB chunk)
22. **Photo & signature resizer (`/photo-signature-resizer/`)** — `@privy-tools/image` `0.3.0` (`docs/photo-signature-resizer.png`; editable dimensions & max-KB limits, crop presets, zero hard-coded rules)
23. **Image to text OCR (`/image-to-text/`)** — self-hosted `tesseract.js` `7.0.0` + `eng`/`mal`/`hin` (`docs/image-to-text.png`; zero CDN, route-scoped CSP, 95% confidence verified)

## Local & CI Evidence (2026-12-28)

- **GitHub Actions CI**: **18/18 consecutive green runs**, latest `daa60a1` (run `52227701218`) — **success**.
- **Standalone `npm pack` consumer test (7/7 PASS)**: Fixed native Node.js ESM import extension in `@privy-tools/pdf` (`./pageRanges` → `./pageRanges.js`); all 7 tarballs (`text@0.2.0`, `json@0.1.0`, `csv@0.1.0`, `image@0.2.0`, `metadata@0.1.0`, `pdf@0.4.0`, `qr@0.1.0`) passed isolated install, `LICENSE`/`README.md`/`CHANGELOG.md`/`dist/index.{js,d.ts}`, `sideEffects: false`, and live API checks.
- **Static security scan (`src/`)**: **0 matches** for `style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML`.
- **`npm audit`**: **0 vulnerabilities** (180 packages; added `pdfjs-dist` `6.5.438` Apache-2.0 and `qrcode` `1.5.4` MIT).
- **Local verification suite**:
  - `npm run lint` / `npm run check`: **PASS**
  - `npm test` (Vitest 5.1.2): **54/54 PASS** (`text` 16, `json` 8, `csv` 7, `image` 7, `metadata` 5, `pdf` 9, `qr` 2)
  - `npm run build` (Vite 8.4.4 MPA): **PASS (850 ms)** — 7 standalone libraries + 30 HTML entries (29 routes + `404.html`).
  - `npm run e2e` (Playwright Chromium desktop & mobile): **30/30 PASS (1.7 m)** — zero axe violations, strict CSP (`worker-src 'self'`, `connect-src 'none'`, zero inline styles), offline processing across all 20 tools, empty storage by default.
- **Local Lighthouse 12 mobile (10 redesigned/new routes, `vite preview` + CSP, lab data only)**:
  - `/` : **100** Perf / **100** A11y / **100** BP / `92`* SEO | LCP `1,663 ms` | CLS `0` | TBT `0 ms`
  - `/tools/` : **100** / **100** / **100** / `92`* | LCP `1,661 ms` | CLS `0` | TBT `0 ms`
  - `/libraries/` : **100** / **100** / **100** / `92`* | LCP `1,664 ms` | CLS `0` | TBT `0 ms`
  - `/tools/pdf/` : **99** / **100** / **100** / `92`* | LCP `1,551 ms` | CLS `0` | TBT `0 ms`
  - `/tools/document/` : **100** / **100** / **100** / `92`* | LCP `1,662 ms` | CLS `0` | TBT `0 ms`
  - `/image-to-pdf/` : **99** / **100** / **100** / `92`* | LCP `1,812 ms` | CLS `0.0017` | TBT `0 ms`
  - `/pdf-to-image/` : **95** / **100** / **100** / `92`* | LCP `2,410 ms` | CLS `0` | TBT `0 ms`
  - `/pdf-text-extractor/` : **97** / **100** / **100** / `92`* | LCP `2,260 ms` | CLS `0` | TBT `0 ms`
  - `/pdf-page-numbers/` : **99** / **100** / **100** / `92`* | LCP `1,662 ms` | CLS `0.0014` | TBT `0 ms`
  - `/qr-code-generator/` : **98** / **100** / **100** / `92`* | LCP `1,659 ms` | CLS `0.0027` | TBT `151 ms`
  - \* `SEO: 92` is expected locally because `connect-src 'none'` blocks Lighthouse's in-page `robots.txt` probe (`dist/robots.txt` is valid).
- **Updated 7-day Firebase Hosting preview deploy (2026-12-28, Spark Free — `live` untouched)**:
  - **Preview URL**: **`https://privy-tools--preview-pr59yc1d.web.app`** (version **`cd432494b24c9004`**, expires **`2027-01-04T05:10:50Z`** / 7 days).
  - **Live HTTP verification (all 29 routes)**: `200`, strict `Content-Security-Policy` (`connect-src 'none'`, `frame-ancestors 'none'`), HSTS, **`X-Robots-Tag: noindex`** (excluded from search indexing), `/tools` → `301` → `/tools/`, `/this-route-does-not-exist/` → `404` custom page, `/sitemap.xml` = **29 URLs**.
  - **Live Playwright (10 redesigned/new routes, desktop light & mobile dark)**: **0 axe violations, 0 external requests, 0 non-GET requests, 0 horizontal overflow, 0 persistent storage**.
  - **Spark quota note**: CLI does not expose live byte-quota counters; check the Firebase Console **Usage and billing** tab directly. No billing account attached.
- **Prior 10-tool baseline checks (2026-12-27)**: Chromium + Firefox 162.0.1 + WebKit 27.2 all passed; local Lighthouse 12.8.2 mobile hit 99–100 Perf / 100 A11y / 100 BP across all 11 baseline routes; live HTTPS preview of baseline hit 100/100/100 across 5 key routes. See [`docs/release-readiness.md`](docs/release-readiness.md).
- **Firebase Hosting config (`privy-tools`, `https://privy-tools.web.app`)**: Firebase CLI `16.0.1` globally (**no Firebase JS SDK** or backend services in `package.json`). Manual-only `.github/workflows/firebase-hosting.yml`.
- **Node standardization**: `.nvmrc` (`24`), `.node-version` (`24`), `package.json` `engines: >=24.0.0 <27.0.0` (verified locally on Node 26.15.1 / npm 11.21.3).

## Remaining Roadmap Items (Unlisted Until Verified)

See [`docs/stage2-feasibility.md`](docs/stage2-feasibility.md) for honest browser-only evaluations and privacy-first alternatives:
1. **PDF Compressor**
2. **Image to Text (OCR)** — self-hosted `tesseract.js` WASM candidate with explicit download consent & route-scoped CSP
3. **PDF to Word (`.docx`)** — no fake image-in-DOCX output
4. **Word to PDF (`.docx`)**
5. **Excel to PDF (`.xlsx`)**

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
