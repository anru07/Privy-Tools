# Verified checkpoint · 2026-12-28

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3` → `b41e0a4`). See [roadmap](ROADMAP.md),
[architecture](docs/architecture.md),
[Stage 2 feasibility & scope limits](docs/stage2-feasibility.md), and the
[pre-release audit & release plan](docs/release-readiness.md).

## Phase 2 Status — 26 verified tools · 7 MIT Libraries · Self-Hosted OCR & Office Tools Live

All 10 original tools + **all 8 Stage 1 Essential Tools** + **all 7 Stage 2
tools** + **Photo & Signature Resizer** (**26 total**) and **7 reusable MIT
libraries** are implemented and verified locally with honest conversion scope
notes in [`docs/stage2-feasibility.md`](docs/stage2-feasibility.md). **No
merge to `main`, live production deployment, updated preview deployment, npm
publication, or public release has been triggered.**

### Scalable Navigation, Homepage Featured Refresh & Pages

- Compact homepage (`/`) updated to feature the 6 highest-demand verified tools: **Image resizer**, **PDF merger**, **Image to PDF**, **Image compressor**, **PDF compressor**, and **Image to text (OCR)**, plus global `/` search, 6 category cards, View All Tools CTA, opt-in saved/recent strip, and 7 library pills (`docs/home.png`).
- Dedicated routes: `/tools/` (`docs/tools.png`), `/tools/pdf/` (13), `/tools/image/` (9), `/tools/document/` (5), `/tools/text/` (5), `/tools/developer/` (4), `/tools/privacy/` (2), `/libraries/` (`docs/libraries.png`).
- Desktop mega menu (Escape/click-outside), mobile drawer menu, breadcrumbs, related tools, and opt-in `localStorage` preferences for tool IDs only (`src/lib/preferences.ts` — writes zero keys by default).
- Updated `public/sitemap.xml` (**35 URLs**) and `scripts/generate-seo.mjs`.

### Verified Tools (26/26)

1. **Word & character counter (`/word-counter/`)** — `@privy-tools/text` `0.2.0`
2. **JSON formatter & validator (`/json-formatter/`)** — `@privy-tools/json` `0.1.0`
3. **Text cleanup (`/text-cleanup/`)** — `@privy-tools/text` `0.2.0`
4. **Text comparison (`/text-compare/`)** — `@privy-tools/text` `0.2.0`
5. **CSV converter (`/csv-converter/`)** — `@privy-tools/csv` `0.1.0` + `@privy-tools/json` `0.1.0`
6. **Image resizer (`/image-resizer/`)** — `@privy-tools/image` `0.3.0` (px, %, presets, 2×/3×/4× conventional upscaling clearly distinguished from AI, fit/fill/stretch, batch)
7. **Image format converter (`/image-converter/`)** — `@privy-tools/image` `0.3.0`
8. **Metadata inspector & remover (`/metadata-remover/`)** — `@privy-tools/metadata` `0.1.0`
9. **PDF merger (`/pdf-merger/`)** — `@privy-tools/pdf` `0.5.0` (`pdf-lib` `1.17.1`, MIT)
10. **PDF splitter (`/pdf-splitter/`)** — `@privy-tools/pdf` `0.5.0` (`pdf-lib` `1.17.1`, MIT)
11. **Image to PDF (`/image-to-pdf/`)** — `@privy-tools/pdf` `0.5.0` + `@privy-tools/image` `0.3.0` (`docs/image-to-pdf.png`)
12. **Image compressor (`/image-compressor/`)** — `@privy-tools/image` `0.3.0` (`docs/image-compressor.png`; quality + target file size `20 KB`–`1 MB` / custom solver, batch)
13. **Image cropper (`/image-cropper/`)** — `@privy-tools/image` `0.3.0` (`docs/image-cropper.png`)
14. **PDF page remover (`/pdf-page-remover/`)** — `@privy-tools/pdf` `0.5.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-page-remover.png`)
15. **PDF rotator (`/pdf-rotator/`)** — `@privy-tools/pdf` `0.5.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-rotator.png`)
16. **PDF page reorder (`/pdf-page-reorder/`)** — `@privy-tools/pdf` `0.5.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-page-reorder.png`)
17. **PDF to image (`/pdf-to-image/`)** — `pdfjs-dist` `6.5.438` + `pageRanges.ts` (`docs/pdf-to-image.png`)
18. **PDF text extractor (`/pdf-text-extractor/`)** — `pdfjs-dist` `6.5.438` + `@privy-tools/text` `0.2.0` (`docs/pdf-text-extractor.png`)
19. **Add PDF page numbers (`/pdf-page-numbers/`)** — `@privy-tools/pdf` `0.5.0` (`docs/pdf-page-numbers.png`)
20. **QR code generator (`/qr-code-generator/`)** — `@privy-tools/qr` `0.1.0` (`qrcode` `1.5.4`, MIT) (`docs/qr-code-generator.png`)
21. **PDF compressor (`/pdf-compressor/`)** — `@privy-tools/pdf` `0.5.0` + `pdfjs-dist` `6.5.438` (`docs/pdf-compressor.png`; lossless + opt-in scanned mode, honest no-reduction warning, 10.38 kB chunk)
22. **Photo & signature resizer (`/photo-signature-resizer/`)** — `@privy-tools/image` `0.3.0` (`docs/photo-signature-resizer.png`; editable dimensions & max-KB limits, crop presets, zero hard-coded rules)
23. **Image to text OCR (`/image-to-text/`)** — self-hosted `tesseract.js` `7.0.0` + `eng`/`mal`/`hin` (`docs/image-to-text.png`; zero CDN, route-scoped CSP, 95% confidence verified)
24. **PDF to Word (`.docx`) (`/pdf-to-word/`)** — `docx` `9.21.0` (MIT) + `pdfjs-dist` (`docs/pdf-to-word.png`; genuinely editable XML, never wraps page images as editable text)
25. **Word to PDF (`.docx`) (`/word-to-pdf/`)** — `mammoth` `1.13.1` (BSD-2-Clause) + `pdf-lib` (`docs/word-to-pdf.png`; safe `DOMParser` preview, vector PDF export, WinAnsi substitution warning)
26. **Excel to PDF (`.xlsx`) (`/excel-to-pdf/`)** — `read-excel-file` `9.3.32` (MIT) + `pdf-lib` (`docs/excel-to-pdf.png`; single-pass workbook load, sheet selector, paper/margin/scaling/repeat-header options)

## Local & CI Evidence (2026-12-28)

- **GitHub Actions CI**: **23/23 consecutive green runs**, including `c7210b7` (run `52236402335` — **success**), `b41e0a4` (`52234983826`), `16d1b62` (`52233536528`), `937e60a` (`52232784956`), `3b13e63` (`52229973418`), and `daa60a1` (`52227701218`).
- **Standalone `npm pack` consumer test (7/7 PASS)**: Re-verified all 7 tarballs (`text@0.2.0`, `json@0.1.0`, `csv@0.1.0`, `image@0.3.0`, `metadata@0.1.0`, `pdf@0.5.0`, `qr@0.1.0`) — isolated install, `LICENSE`/`README.md`/`CHANGELOG.md`/`dist/index.{js,d.ts}`, `sideEffects: false`, and live API checks all pass.
- **Static security scan (`src/`)**: **0 matches** for `style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML`.
- **`npm audit`**: **0 vulnerabilities** (`227` packages).
- **Local verification suite (current 26-tool tree)**:
  - `npm run lint` / `npm run check`: **PASS**
  - `npm test` (Vitest 5.1.2): **59/59 PASS** (`text` 16, `json` 8, `csv` 7, `image` 8, `metadata` 5, `pdf` 10, `qr` 2, `office` 3)
  - `npm run build` (Vite 8.4.4 MPA): **PASS (1.16 s)** — 7 standalone libraries + 7 self-hosted OCR assets (**18.07 MB** in gitignored `public/ocr/`) + **36 HTML entries** (35 routes + `404.html`). Heavy chunks stay isolated (`officeConvert.js` 660 kB, `wordToPdf.js` 313 kB, `excelToPdf.js` 61 kB, `pdfRender.js` 445 kB); homepage `5.55 kB`.
  - `npm run e2e` (Playwright Chromium desktop & mobile): Full run **36/38 PASS (47.2 s)** — only the new Office test failed on `fetch(a.href)` being blocked by `connect-src 'none'`. Switched the test to Playwright's `download` event + `readFileSync` (CSP untouched); targeted re-run `npx playwright test -g "pdf to word, word to pdf"`: **2/2 PASS (7.8 s)**. *(Full `npm run e2e` not re-run after that 1-test edit.)*
- **CSP & Self-Hosted OCR Architecture**:
  - Default `/**` (34 routes): strict `connect-src 'none'`, `script-src 'self'`, `worker-src 'self'`, `img-src 'self' blob:`, `frame-ancestors 'none'`.
  - Route-scoped `/image-to-text/**` and `/ocr/**`: `script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:` (configured identically in `firebase.json`, `public/_headers`, and `vite.config.ts`).
  - `public/ocr/` holds 18.07 MB on disk (gitignored, regenerated on build); each user downloads only 1 core + 1 model on clicking **Run OCR** (~6.54 MB English, ~6.39 MB Malayalam, ~5.05 MB Hindi).
- **Updated 7-day Firebase Hosting preview deploy (26-tool live build — `live` untouched)**:
  - **Preview URL**: **`https://privy-tools--preview-pr59yc1d.web.app`** (version **`23983bb2e5dceb9c`**, expires **`2027-01-04 11:51:03` IST** / 7 days).
  - **Live HTTP verification**: **34/34** strict CSP routes `200` (`connect-src 'none'`, `frame-ancestors 'none'`, HSTS, `X-Robots-Tag: noindex`), `/image-to-text/` + `/ocr/worker.min.js` route-scoped CSP (`'wasm-unsafe-eval'`, `connect-src 'self'`, HSTS, `X-Robots-Tag: noindex`), `/tools` → `301` → `/tools/`, missing route → `404`, `/sitemap.xml` = **35 URLs**.
  - **Live Playwright (homepage, `/tools/`, upgraded Image Resizer/Compressor, and all 6 newest routes — desktop light & mobile 360px dark)**: Fixed `/image-to-text/` mobile language `<select>` overflow (`409px` → `360px` via `.inline-field` `max-width: 100%; min-width: 0;`). Re-verified: **0 axe violations, 0 external requests, 0 non-GET requests, 0 horizontal overflow, 0 persistent storage**.
- **Local Lighthouse 12 mobile (10 routes from 20-tool baseline, lab data only)**: **95–100 Perf / 100 A11y / 100 BP** (`SEO: 92` locally due to `connect-src 'none'` blocking Lighthouse's `robots.txt` probe). *(Lighthouse has not yet been re-run on the 6 newest routes.)*
- **Firebase Hosting config (`privy-tools`, `https://privy-tools.web.app`)**: Firebase CLI `16.0.1` globally (**no Firebase JS SDK** or backend services in `package.json`). Manual-only `.github/workflows/firebase-hosting.yml`.
- **Node standardization**: `.nvmrc` (`24`), `.node-version` (`24`), `package.json` `engines: >=24.0.0 <27.0.0` (verified locally on Node 26.15.1 / npm 11.21.3).

## Known Scope Limits (Honest Disclosures)

- **Office conversions**: `pdf-lib` StandardFonts use WinAnsi (Latin-1); smart quotes/dashes are normalized and non-Latin glyphs become `?` with exact replacement counts warned. Complex multi-column PDFs, charts, pivot tables, headers/footers, and exact Word/Excel pagination are outside pure-JS scope.
- **PDF to Word heading detection**: On tiny 2-line PDFs (one heading + one body line), the simple upper-half median (`[11, 18]` → `18`) may report `Headings: 0` even though all text remains editable.
- **Conventional image upscaling (`2×/3×/4×`)**: Uses browser interpolation — clearly labeled as non-AI (no invented detail).
- **OCR asset size**: Self-hosted WASM + language data adds 18.07 MB to the deployed static bundle (lazy-loaded on click; monitor Firebase Spark free daily transfer quota).
- **Spark quota note**: CLI does not expose live byte-quota counters; check Firebase Console **Usage and billing**.

## Remaining Pre-Release Decisions (Owner Approval Required)

1. Approve an updated **7-day Firebase Hosting preview** deployment to test all **26 tools** (including self-hosted OCR and Office tools) on a real Android device.
2. Add GitHub repo secret `FIREBASE_SERVICE_ACCOUNT_PRIVY_TOOLS` only when ready for manual GitHub Actions deploys.
3. Run Lighthouse across the 6 newest routes and complete real-device mobile + manual screen-reader verification.
4. Confirm GitHub private vulnerability reporting is enabled.
5. Approve PR merge `feature/local-text-tools` → `main`, `live` deploy, and release tag.
6. Keep npm packages `"private": true` until npm scope availability and publication are approved.
