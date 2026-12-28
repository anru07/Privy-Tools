# Unreleased

- **Phase 3 — Final Release Readiness Audit & Hardening (26 verified tools · 37 static routes · 7 MIT libraries)**:
  - **Zero-`?` Unicode support in Word to PDF & Excel to PDF**: Added `detectUnicodeScripts`, `detectBlocksUnicode`, `detectRowsUnicode`, `docxBlocksToShapedPdf`, and `rowsToShapedPdf` (2× DPI native browser Canvas shaping via HarfBuzz/DirectWrite/CoreText) plus clean `@media print` Print-to-PDF target (`window.print()`) for selectable shaped Malayalam, Hindi, Tamil, Telugu, Kannada, Bengali, Arabic, Cyrillic, Greek, CJK, and Emoji text. Pure Latin/WinAnsi exports remain instant selectable vector PDFs.
  - **ZIP-bomb / decompression guard (`src/lib/zipGuard.ts`)**: Inspects OOXML ZIP central directories before calling `mammoth` or `read-excel-file` (blocks >2,000 entries, >100 MB decompressed, ZIP64 overflows, or >120× compression ratio bombs).
  - **PDF to Word reconstruction improvements**: Fixed even-length font-size median calculation (2-line heading+body regression fixed), lowered Heading 1 ratio to `1.2`, added numbered-list detection and smart continuation-line paragraph merging.
  - **WCAG `heading-order` fix in Word to PDF preview**: Rendered heading level 1/2 blocks as `<h2>` (not `<h3>`) directly under page `<h1>`.
  - **On-demand lazy loading for Office tools**: Switched `mammoth`, `read-excel-file/browser`, `officeConvert`, and `pdfRender` to dynamic `import()` on user action (`wordToPdf.js`: `315.25 → 8.93 kB`, `excelToPdf.js`: `63.75 → 10.17 kB`), boosting Lighthouse 12 mobile Performance from `82–89` → **`99`** across all 3 Office routes.
  - **Dedicated `/about/` and `/privacy/` static routes** + honest privacy copy update (`src/i18n/en.ts`, `src/pages/home.tsx`, `PRIVACY.md`, `Layout.tsx` footer) distinguishing 25 `connect-src 'none'` routes from self-hosted OCR's same-origin `connect-src 'self'`.
  - **SEO & launch prep**: Verified **37/37 unique `<title>`, `<meta name="description">`, canonical, and Open Graph tags**, valid `sitemap.xml` (37 URLs), `robots.txt`, `404.html` (`noindex`), and added [`docs/launch-seo-guide.md`](docs/launch-seo-guide.md).
  - **Mobile overflow fix (`3238077`)**: Fixed `/image-to-text/` language `<select>` overflow at `360px` (`409px → 360px`) verified live on preview.
  - **OCR 3-language exact verification**: Verified English (`95%`), Malayalam (`94%`), and Hindi (`92%`) exact recognition locally with zero third-party CDN requests.

- **Office Conversion Suite + Homepage Featured Refresh (26 verified tools total)**:
  - Added audited dependencies: `docx` `9.21.0` (MIT), `read-excel-file` `9.3.32` (MIT), `mammoth` `1.13.1` (BSD-2-Clause) — `npm audit`: **0 vulnerabilities** (`227` packages).
  - Created `src/lib/officeConvert.ts` (`sanitizeWinAnsi`, `pdfLinesToDocx`, `parseSafeDocxBlocks` via `DOMParser` with zero `dangerouslySetInnerHTML`, `rowsToPdf`, `docxBlocksToPdf`) and added baseline-grouped `extractPdfStructuredLines` in `src/lib/pdfRender.ts`.
  - **PDF to Word (`/pdf-to-word/`)**: generates genuinely editable `.docx` XML (headings, paragraphs, lists, page breaks — never embeds raster images as fake editable output); warns on scanned PDFs and links to `/image-to-text/` (`docs/pdf-to-word.png`).
  - **Word to PDF (`/word-to-pdf/`)**: safe DOM-parsed `.docx` preview and paginated vector PDF export via `pdf-lib`, disclosing WinAnsi non-Latin substitution counts and layout limits (`docs/word-to-pdf.png`).
  - **Excel to PDF (`/excel-to-pdf/`)**: single-pass `.xlsx` import, instant sheet switcher, A4/Letter, Portrait/Landscape, margins, font size, repeated header row, live table preview, and honest scope note (`docs/excel-to-pdf.png`).
  - Updated homepage featured tools (`src/data/tools.ts`) to the 6 highest-demand verified tools: **Image resizer**, **PDF merger**, **Image to PDF**, **Image compressor**, **PDF compressor**, and **Image to text (OCR)** (`docs/home.png`).
  - Updated `public/sitemap.xml` (35 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, `tests/office.test.ts` (**59/59** Vitest tests pass), and Playwright round-trip download/axe test (`36/38` full run + `2/2` targeted re-run after CSP-safe `download` event fix).
  - Re-verified standalone `npm pack` consumer installation across all **7/7 MIT libraries** (including `@privy-tools/image@0.3.0` and `@privy-tools/pdf@0.5.0`).

- **Self-Hosted Image to Text (OCR) (`/image-to-text/`, 23rd verified tool)**:
  - Added self-hosted `tesseract.js` `7.0.0` (Apache-2.0) + MIT language models (`@tesseract.js-data/{eng,mal,hin}`, **0 audit vulnerabilities**).
  - `scripts/copy-ocr-assets.mjs` copies minimal worker, 3 LSTM WASM core wrappers (`lstm`, `simd-lstm`, `relaxedsimd-lstm`), and `eng`/`mal`/`hin` `.traineddata.gz` into gitignored `public/ocr/` (**18.07 MB** on disk; browser downloads only 1 core + 1 model on user click: ~6.54 MB English, ~6.39 MB Malayalam, ~5.05 MB Hindi).
  - Route-scoped CSP (`'wasm-unsafe-eval'`, `connect-src 'self'`) applied strictly to `/image-to-text/**` and `/ocr/**` in `firebase.json`, `public/_headers`, and `vite.config.ts`; all other routes remain strictly `connect-src 'none'`.
  - Progress bar, cancellation, editable output, Copy, Download `.txt`, zero CDN requests verified via Playwright (`docs/image-to-text.png` — 95% confidence on test PNG in 3.4 s).

- **Image Suite Upgrades + Photo & Signature Resizer (22nd verified tool)**:
  - Extended `@privy-tools/image` to `0.3.0` (`computeScaledDimensions`, `computeFitPlacement`, `parseTargetBytes`, `TARGET_SIZE_PRESETS_KB`, `COMMON_DIMENSION_PRESETS`).
  - Upgraded **Image Resizer (`/image-resizer/`)**: percentage scaling, `2×/3×/4×` conventional upscaling (clearly distinguished from AI super-resolution), common dimension presets, `fit`/`fill`/`stretch` modes with clear explanations, batch resizing, removed duplicate status announcement.
  - Upgraded **Image Compressor (`/image-compressor/`)**: target file size mode (`20 KB`–`1 MB` presets + custom KB/MB) using iterative binary-search quality + optional dimension downscaling solver with honest unreachable-target messages; fixed mobile `.queue-lead` flex wrapping.
  - Added **Photo & Signature Resizer (`/photo-signature-resizer/`)**: fully editable width/height/max-KB/format limits, editable starting templates (`Passport-style 3.5×4.5`, `Square 1:1`, `Signature 3:1`), drag crop canvas, limit compliance check (`docs/photo-signature-resizer.png`).

- **PDF Compressor (`/pdf-compressor/`, 21st verified tool)**:
  - Extended `@privy-tools/pdf` to `0.5.0` (`optimizePdfLossless`, `computePdfCompressionStats` in zero-dep `stats.ts`). `pdfCompressor` chunk optimized from **428 kB → 10.38 kB**.
  - Lossless object-stream optimization (preserves text, links & vectors, optional metadata strip) and explicit opt-in Scanned-PDF mode (JPEG quality slider, 1×–2× scale, cancellation, explicit warning before rasterizing text/links).
  - Side-by-side original vs output page-1 preview, honest reporting whenever output is larger than or equal to original (`docs/pdf-compressor.png`), 55/55 unit tests, offline Playwright + axe pass.

- **Stage 2 Expansion — 2 new tools + `@privy-tools/qr` + honest feasibility report (20 total verified)**:
  - Created standalone MIT library **`@privy-tools/qr` `0.1.0`** (`packages/qr/`, peer: `qrcode` `1.5.4` MIT, **0 audit vulnerabilities**): `generateQrSvg`, `buildWifiPayload`, `isHexColor`, README, LICENSE, CHANGELOG, unit tests.
  - Extended **`@privy-tools/pdf` to `0.4.0`**: `addPdfPageNumbers` (vector Helvetica, 6 positions, 4 formats, start number, skip first page).
  - **Add PDF Page Numbers (`/pdf-page-numbers/`)**: isolated Web Worker processing (`docs/pdf-page-numbers.png`).
  - **QR Code Generator (`/qr-code-generator/`)**: URL/Text + Wi-Fi network modes, error correction, size, margin, foreground/background colors, strict CSP `<canvas>` preview, PNG + vector SVG downloads (`docs/qr-code-generator.png`).
  - Published **`docs/stage2-feasibility.md`** honestly documenting browser-only trade-offs and blockers for PDF Compressor, Image to Text (OCR), PDF to Word, Word to PDF, and Excel to PDF (explicitly rejecting fake image-in-DOCX conversion).
  - Updated `public/sitemap.xml` (29 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, `package.json`, unit tests (**54/54 pass**), and Playwright e2e + axe suite (**30/30 pass**).

- **Stage 1 Expansion COMPLETE — Batch 3 (2 new tools, 18 total verified)**:
  - Extracted zero-dependency `packages/pdf/src/pageRanges.ts` (re-exported from `@privy-tools/pdf`), shrinking `pdfToImage` chunk from **427 kB → 8.96 kB** (**98% smaller!**).
  - **PDF to Image (`/pdf-to-image/`)**: selected/all pages via `parsePageRanges`, PNG or JPEG (quality slider), 1×–3× resolution presets, progress & cancellation, preview grid, individual and batch downloads (`docs/pdf-to-image.png`).
  - **PDF Text Extractor (`/pdf-text-extractor/`)**: populates `/tools/document/` category! Extracts selectable text with optional page headers, word/char count via `@privy-tools/text`, Copy + Download `.txt`, and honest scanned-PDF detection flagging OCR need (`docs/pdf-text-extractor.png`).
  - Updated `public/sitemap.xml` (27 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, and Playwright e2e + axe suite (**28/28 pass**).

- **Stage 1 Expansion — Batch 2 (3 new PDF tools, 16 total verified)**:
  - Added `pdfjs-dist` (`6.5.438`, Apache-2.0, **0 audit vulnerabilities**) via lazy-isolated `src/lib/pdfRender.ts` with preloaded local same-origin worker (`GlobalWorkerOptions.workerPort`, `blob:` thumbnails, zero CDN fetches, strict CSP intact).
  - Extended `@privy-tools/pdf` to `0.3.0` (`removePdfPages`, `rotatePdfPages`, `reorderPdfPages`).
  - **PDF Page Remover (`/pdf-page-remover/`)**: live thumbnails, multi-select deletion with Undo, prevents removing every page, `docs/pdf-page-remover.png`.
  - **PDF Rotator (`/pdf-rotator/`)**: individual & bulk `-90°`/`+90°` rotation with live CSS-rotated previews, `docs/pdf-rotator.png`.
  - **PDF Page Reorder (`/pdf-page-reorder/`)**: drag-and-drop + keyboard `Prev`/`Next` + Reverse/Reset controls with live thumbnails, `docs/pdf-page-reorder.png`.
  - Updated `public/sitemap.xml` (25 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, unit tests (51/51 pass), and Playwright e2e + axe suite (26/26 pass, WCAG 2.5.3 label-in-name verified).

- **Stage 1 Expansion — Batch 1 (3 new tools, 13 total verified)**:
  - **Image to PDF (`/image-to-pdf/`)** — `@privy-tools/pdf` `0.2.0` (`computeImagePdfLayout`, `imagesToPdf`): multiple images (WebP converted to PNG locally), Up/Down reordering, A4 / US Letter / Fit-to-image, orientation, margins, Web Worker processing.
  - **Image Compressor (`/image-compressor/`)** — `@privy-tools/image` `0.2.0` (`computeCompressionStats`): batch compression, WebP/JPEG/PNG/Auto, adjustable quality slider, before/after sizes and percentage delta badges.
  - **Image Cropper (`/image-cropper/`)** — `@privy-tools/image` `0.2.0` (`clampCropRect`, `computePresetCrop`): interactive drag-selection canvas (zero inline styles, strict CSP), aspect-ratio presets (`Free`, `1:1`, `4:3`, `3:2`, `16:9`, `9:16`), keyboard-accessible X/Y/W/H inputs, live preview.
  - Updated `public/sitemap.xml` (22 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, `src/data/tools.ts`, unit tests (50/50 pass), Playwright e2e + axe suite (24/24 pass), and screenshots (`docs/image-to-pdf.png`, `docs/image-compressor.png`, `docs/image-cropper.png`).

- **Scalable Architecture, Homepage & Navigation Redesign (Phase 2 Expansion, Milestone 1)**:
  - Compact homepage (`src/pages/home.tsx`) with privacy-first hero, global `/` keyword search panel, opt-in saved/recent strip, 6 category cards, 6 featured tools, View All Tools CTA, and open-source library pills.
  - Added dedicated routes (`/tools/`, `/tools/pdf/`, `/tools/image/`, `/tools/document/`, `/tools/text/`, `/tools/developer/`, `/tools/privacy/`, `/libraries/`) and updated `public/sitemap.xml` (19 URLs) and `scripts/generate-seo.mjs`.
  - Added centralized typed registry (`src/data/tools.ts`), inline CSP-safe SVG icon set (`src/components/Icons.tsx`), desktop mega menu & mobile drawer (`src/components/Layout.tsx`), breadcrumbs, related tools (`src/components/RelatedTools.tsx`), and opt-in tool-ID-only local favorites/recent history (`src/lib/preferences.ts`, writes nothing unless the user opts in).
  - Updated screenshots (`docs/home.png`, `docs/tools.png`, `docs/libraries.png`) and expanded Playwright e2e/axe suite to 22/22 passing tests (zero inline styles, WCAG 2.5.3 label-in-name, heading order, focusable mobile code snippets).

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
