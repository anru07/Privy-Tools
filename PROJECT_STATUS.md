# Verified checkpoint · 2026-12-28 (Phase 3 Final Release Readiness)

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3` → `3238077`). See [roadmap](ROADMAP.md),
[architecture](docs/architecture.md),
[Stage 2 feasibility & scope limits](docs/stage2-feasibility.md),
[launch & SEO guide](docs/launch-seo-guide.md), and the
[pre-release audit & release plan](docs/release-readiness.md).

## Phase 3 Status — Release-Ready Locally · 26 Verified Tools · 37 Static Routes · 7 MIT Libraries

All **26 tools**, **7 standalone MIT libraries**, dedicated **`/about/`** &
**`/privacy/`** pages, Unicode shaping for Word/Excel → PDF, ZIP-bomb guards,
lazy-loaded Office bundles, cross-browser checks, 3-language OCR verification,
SEO metadata audit, and Lighthouse 12 mobile audits are complete and verified.
The approved **7-day Phase 3 preview** (`noindex`, Spark Free) is deployed;
**no merge to `main`, live production deployment, release tag, or npm
publication has been triggered.**

### Scalable Navigation, Homepage Featured Refresh & Pages

- Compact homepage (`/`) features the 6 highest-demand verified tools: **Image resizer**, **PDF merger**, **Image to PDF**, **Image compressor**, **PDF compressor**, and **Image to text (OCR)**, plus global `/` search, 6 category cards, View All Tools CTA, opt-in saved/recent strip, and 7 library pills (`docs/home.png`).
- **37 static HTML routes** (`dist/*/index.html` + `404.html`): `/tools/`, `/tools/pdf/` (13), `/tools/image/` (9), `/tools/document/` (5), `/tools/text/` (5), `/tools/developer/` (4), `/tools/privacy/` (2), `/libraries/`, **`/about/`**, **`/privacy/`**, and all 26 tool routes.
- Desktop mega menu (Escape/click-outside), mobile drawer menu, breadcrumbs, related tools, and opt-in `localStorage` preferences for tool IDs only (`src/lib/preferences.ts` — writes zero keys by default).
- Updated `public/sitemap.xml` (**37 URLs**) and `scripts/generate-seo.mjs`.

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
24. **PDF to Word (`.docx`) (`/pdf-to-word/`)** — `docx` `9.21.0` (MIT) + `pdfjs-dist` (`docs/pdf-to-word.png`; genuinely editable XML, even-length median heading fix, numbered lists, smart paragraph merging, never wraps page images as editable text)
25. **Word to PDF (`.docx`) (`/word-to-pdf/`)** — `mammoth` `1.13.1` (BSD-2-Clause) + `pdf-lib` (`docs/word-to-pdf.png`; safe `DOMParser` preview, ZIP-bomb guard, lazy-loaded bundle `8.93 kB`, vector PDF for Latin + zero-`?` shaped Unicode options)
26. **Excel to PDF (`.xlsx`) (`/excel-to-pdf/`)** — `read-excel-file` `9.3.32` (MIT) + `pdf-lib` (`docs/excel-to-pdf.png`; single-pass workbook load, ZIP-bomb guard, lazy-loaded bundle `10.17 kB`, sheet selector, vector PDF for Latin + zero-`?` shaped Unicode options)

## Local & CI Evidence (2026-12-28 — Phase 3 Final Release Readiness)

- **GitHub Actions CI**: **26/26 consecutive green runs**, including `fee8b1b` (`52251541722`), `3d1536b` (`52244995580`), `3238077` (`52238951290`), `c7210b7` (`52236402335`), `b41e0a4` (`52234983826`), `16d1b62` (`52233536528`), `937e60a` (`52232784956`), `3b13e63` (`52229973418`), and `daa60a1` (`52227701218`) — all **success**.
- **Standalone `npm pack` consumer test (7/7 PASS)**: Re-verified all 7 tarballs (`text@0.2.0`, `json@0.1.0`, `csv@0.1.0`, `image@0.3.0`, `metadata@0.1.0`, `pdf@0.5.0`, `qr@0.1.0`) — isolated install, `LICENSE`/`README.md`/`CHANGELOG.md`/`dist/index.{js,d.ts}`, `sideEffects: false`, and live API checks all pass.
- **Static security scan (`src/`)**: **0 unsafe matches** (`style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, `innerHTML`).
- **`npm audit`**: **0 vulnerabilities** (`227` packages).
- **Local verification suite (Phase 3 tree)**:
  - `npm run lint` / `npm run check`: **PASS**
  - `npm test` (Vitest 5.1.2): **61/61 PASS** (`text` 16, `json` 8, `csv` 7, `image` 8, `metadata` 5, `pdf` 10, `qr` 2, `office` 5 — includes Malayalam/Hindi/Arabic/Emoji detection, even-length heading fix, and ZIP-bomb guard).
  - `npm run build` (Vite 8.4.4 MPA): **PASS (1.64 s)** — 7 standalone libraries + 7 OCR assets (**18.07 MB** in gitignored `public/ocr/`) + **38 HTML entries** (`37` routes + `404.html`). Lazy chunks: `wordToPdf.js` `315.25 → 8.93 kB`, `excelToPdf.js` `63.75 → 10.17 kB`, `pdfToWord.js` `5.93 kB`, `about.js` `2.77 kB`, `privacy.js` `3.91 kB`, `home.js` `5.60 kB`.
  - **Playwright Chromium (desktop & mobile)**: Full suite **38/38 PASS (42.6 s)** against latest `3d1536b` code (zero axe violations, zero external requests, zero storage, including lazy Office round-trip).
  - **Cross-browser verification (10 key/new routes)**: **Chromium PASS, Firefox PASS, WebKit PASS** (`0` errors, `0` external requests, `0` overflow, `0` storage).
  - **Self-hosted OCR 3-language exact verification** (clean synthetic PNGs, `0` CDN calls):
    - English (`eng`): `"PRIVY TOOLS 2026"` (**95%**, `2,536 ms`)
    - Malayalam (`mal`): `"കേരളം മലയാളം"` (**94%**, `1,961 ms`)
    - Hindi (`hin`): `"नमस्ते भारत"` (**92%**, `2,015 ms`)
  - **SEO audit (`dist/`)**: **37/37 unique titles & descriptions**, exact canonicals & OG tags, `sitemap.xml` (37 URLs), `robots.txt`, `404.html` (`noindex`), **0 issues**.
- **Lighthouse 12 mobile (11 Phase 3 routes, `vite preview` + CSP, lab data only)**:
  - `/` : **99** Perf / **100** A11y / **100** BP / `92`* SEO | LCP `1,721 ms` | CLS `0` | TBT `32 ms`
  - `/about/` : **98** / **100** / **100** / `92`* | LCP `1,884 ms` | CLS `0` | TBT `98 ms`
  - `/privacy/` : **96** / **100** / **100** / `92`* | LCP `1,828 ms` | CLS `0` | TBT `184 ms`
  - `/image-resizer/` : **99** / **100** / **100** / `92`* | LCP `1,727 ms` | CLS `0` | TBT `0 ms`
  - `/image-compressor/` : **99** / **100** / **100** / `92`* | LCP `1,752 ms` | CLS `0` | TBT `0 ms`
  - `/pdf-compressor/` : **95** / **100** / **100** / `92`* | LCP `2,316 ms` | CLS `0.0398` | TBT `0 ms`
  - `/photo-signature-resizer/` : **99** / **100** / **100** / `92`* | LCP `1,711 ms` | CLS `0` | TBT `0 ms`
  - `/image-to-text/` : **99** / **100** / **100** / **100** SEO | LCP `1,719 ms` | CLS `0` | TBT `0 ms`
  - `/pdf-to-word/` : `82` → **99** / **100** / **100** / `92`* | LCP `3,619 → 1,709 ms` | CLS `0` | TBT `0 ms`
  - `/word-to-pdf/` : `84` → **99** / **100** / **100** / `92`* | LCP `3,461 → 1,887 ms` | CLS `0` | TBT `15 ms`
  - `/excel-to-pdf/` : `89` → **99** / **100** / **100** / `92`* | LCP `3,021 → 1,898 ms` | CLS `0` | TBT `7 ms`
  - \* `SEO: 92` locally on `connect-src 'none'` routes is expected because Lighthouse's in-page `robots.txt` probe is blocked by `connect-src 'none'` (`dist/robots.txt` is valid; `/image-to-text/` scores `100`).
- **CSP & Self-Hosted OCR Architecture**:
  - Default `/**` (**36 routes**, including `/about/` and `/privacy/`): strict `connect-src 'none'`, `script-src 'self'`, `worker-src 'self'`, `img-src 'self' blob:`, `frame-ancestors 'none'`.
  - Route-scoped `/image-to-text/**` and `/ocr/**`: `script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:` (configured identically in `firebase.json`, `public/_headers`, and `vite.config.ts`). `/ocr/**` serves `Cache-Control: public, max-age=31536000, immutable`.
  - `public/ocr/` holds 18.07 MB on disk (gitignored, regenerated on build); each user downloads only 1 core + 1 model on clicking **Run OCR** (~6.54 MB English, ~6.39 MB Malayalam, ~5.05 MB Hindi).
- **Final Phase 3 7-day Firebase Hosting preview deploy (`live` untouched)**:
  - **Preview URL**: **`https://privy-tools--preview-pr59yc1d.web.app`** (version **`d1d08da0b49e485b`**, expires **`2027-01-09 19:48:40` IST** / 7 days, `X-Robots-Tag: noindex`, Spark Free).
  - **Live HTTP verification**: **36/36** strict CSP routes `200`, `/image-to-text/` + `/ocr/worker.min.js` route-scoped CSP + `immutable` cache `200`, `/tools` → `301` → `/tools/`, missing route → `404`, `/sitemap.xml` = **37 URLs**.
  - **Live Playwright (11 key/new/about/privacy routes — desktop light & mobile `360px` dark)**: Verified zero axe violations, zero external requests, zero non-GET requests, zero horizontal overflow, zero persistent storage, plus live PDF→DOCX (`headings=1`)→PDF (`Vector PDF ready` + Print button), ZIP-guard rejection, and OCR recognition.
- **Firebase Hosting config (`privy-tools`, `https://privy-tools.web.app`)**: Firebase CLI `16.0.1` globally (**no Firebase JS SDK** or backend services in `package.json`). Manual-only `.github/workflows/firebase-hosting.yml`.
- **Node standardization**: `.nvmrc` (`24`), `.node-version` (`24`), `package.json` `engines: >=24.0.0 <27.0.0` (verified locally on Node 26.15.1 / npm 11.21.3).

## Known Scope Limits (Honest Disclosures)

- **Unicode PDF export modes in Word to PDF & Excel to PDF (ZERO `?` replacement)**:
  - **Pure Latin / WinAnsi documents**: Export directly as crisp **selectable vector PDFs** via `pdf-lib` (`StandardFonts.Helvetica`).
  - **Non-Latin Unicode documents (Malayalam, Hindi, Tamil, Telugu, Kannada, Bengali, Arabic, Cyrillic, Greek, CJK, Emoji)** — two explicit user choices, **neither** silently replaces characters with `?`:
    1. **Selectable-text Unicode PDF (recommended)**: **Print / Save as PDF** (`@media print` + `window.print()`) uses the browser/OS native shaping engine so complex scripts are **both accurately shaped AND selectable/searchable vector text**.
    2. **Direct shaped Unicode `.pdf` download (image-based)**: `docxBlocksToShapedPdf` / `rowsToShapedPdf` renders pages at 2× DPI via native browser Canvas shaping (`ctx.fillText`). Characters render accurately with zero `?` substitutions, **but output pages are image-based (non-selectable text)**.
- **Office complex layouts**: Multi-column PDFs, merged tables, floating images, charts, pivot tables, macros, custom Excel print areas, headers/footers, and exact Microsoft Word/Excel pagination remain outside pure-JS scope.
- **OCR accuracy**: Verified exact matches on clean synthetic high-contrast PNGs (`eng` 95%, `mal` 94%, `hin` 92%); noisy or skewed phone photos may score lower.
- **Conventional image upscaling (`2×/3×/4×`)**: Uses browser interpolation — clearly labeled as non-AI (no invented detail).
- **OCR asset size & Spark quota**: Self-hosted WASM + language data adds 18.07 MB to the deployed static bundle (lazy-loaded per click, cached immutably). On Firebase Spark Free (`360 MB/day` transfer), monitor the Console **Usage and billing** tab directly (CLI does not expose live byte-quota counters).

## Remaining Pre-Release Decisions (Owner Approval Required)

1. Test the **final Phase 3 preview** (`https://privy-tools--preview-pr59yc1d.web.app`) on a real Android device and perform manual screen-reader checks (TalkBack / NVDA).
2. Confirm GitHub private vulnerability reporting is enabled.
3. Approve PR merge `feature/local-text-tools` → `main`, `live` deploy (`https://privy-tools.web.app`), and release tag (`v1.0.0`).
4. Add GitHub repo secret `FIREBASE_SERVICE_ACCOUNT_PRIVY_TOOLS` only when ready for manual GitHub Actions deploys.
5. Keep npm packages `"private": true` until npm scope availability and publication are approved.
