# Handover Guide

- **Last Updated (UTC)**: 2026-12-28T06:03:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Previous Verified Checkpoint**: `b41e0a4` (23 tools pushed, self-hosted OCR live). This commit adds **Milestone D (PDF to Word, Word to PDF, Excel to PDF)** + **Homepage Featured Tools refresh** (**26 verified tools, 7 MIT libraries**).
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`).

## Key Modified & Added Files (This Milestone)

- `src/lib/officeConvert.ts`, `src/types/mammoth.d.ts`, `tests/office.test.ts`
- `src/lib/pdfRender.ts` (added `extractPdfStructuredLines`)
- `pdf-to-word/index.html`, `word-to-pdf/index.html`, `excel-to-pdf/index.html`
- `src/entries/{pdfToWord,wordToPdf,excelToPdf}.tsx`, `src/pages/{pdfToWord,wordToPdf,excelToPdf}.tsx`
- `src/components/Layout.tsx`, `src/data/tools.ts` (26 tools + 6 featured tools refresh)
- `vite.config.ts`, `public/sitemap.xml` (35 URLs), `scripts/generate-seo.mjs`, `package.json`, `package-lock.json`, `tests/app.spec.ts`
- `docs/{home,pdf-to-word,word-to-pdf,excel-to-pdf}.png`
- `README.md`, `ROADMAP.md`, `CHANGELOG.md`, `docs/stage2-feasibility.md`, `PROJECT_STATUS.md`, `HANDOVER.md`

## Active 7-Day Firebase Hosting Preview (Still Serves 20-Tool `3b13e63`)

- **Preview URL**: **`https://privy-tools--preview-pr59yc1d.web.app`**
- **Version**: `cd432494b24c9004`
- **Expires**: `2027-01-04T05:10:50Z` (7 days)
- **`live` URL (`https://privy-tools.web.app`)**: **Untouched**.
- **Updated 26-tool preview**: **Pending explicit owner approval** before deploying.

## Verified Results (2026-12-28)

- **Hosted CI**: **18/18** consecutive green runs through `daa60a1` (`52227701218` success).
- **`npm audit`**: **0 vulnerabilities** (`227` packages).
- **Standalone `npm pack` consumer test**: **7/7 PASS** (`text@0.2.0`, `json@0.1.0`, `csv@0.1.0`, `image@0.3.0`, `metadata@0.1.0`, `pdf@0.5.0`, `qr@0.1.0`).
- **Static security scan (`src/`)**: **0 matches** for `style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML`.
- **`npm run lint` / `npm run check`**: **PASS**.
- **`npm test` (Vitest 5.1.2)**: **59/59 PASS** (`text` 16, `json` 8, `csv` 7, `image` 8, `metadata` 5, `pdf` 10, `qr` 2, `office` 3).
- **`npm run build`**: **PASS (1.28 s)** — 7 MIT libraries + 7 OCR assets (**18.07 MB** in gitignored `public/ocr/`) + **36 HTML entries** (35 routes + `404.html`).
- **`npm run e2e`**: Full run **36/38 PASS (47.2 s)**; Office test fixed to use Playwright `download` event (avoiding `fetch(a.href)` under `connect-src 'none'`); targeted re-run `npx playwright test -g "pdf to word, word to pdf"`: **2/2 PASS (7.8 s)**. *(Full `npm run e2e` not re-run after that 1-test edit.)*
- **Local Lighthouse 12 mobile**: Verified **95–100 Perf / 100 A11y / 100 BP** on 10 baseline/Stage 1–2 routes; **not yet re-run on the 6 newest routes**.

## Setup / Start / Test Commands

```sh
npm ci
npm run dev
npm run lint
npm run check
npm test
npm run build
npm run e2e
```

## Unfinished Tasks / Pending Owner Approvals

1. **Owner approval requested**: Deploy an updated **7-day Firebase Hosting preview** (Spark Free) with all **26 tools** (including PDF Compressor, Image Suite upgrades, Photo & Signature Resizer, self-hosted OCR, and 3 Office tools) for real-device Android testing.
2. Run Lighthouse on the 6 newest routes and inspect hosted GitHub Actions CI after this push.
3. Explicit owner approval remains required before:
   - Deploying an updated preview or `live` Firebase Hosting (`https://privy-tools.web.app`)
   - Merging `feature/local-text-tools` → `main`
   - Publishing npm packages or public GitHub releases
   - Spending money or adding paid/backend services.

## Exact Next Recommended Action

After owner approval, deploy the 26-tool build to a 7-day Firebase Hosting preview channel, verify live route-scoped CSP headers on `/image-to-text/**` and `/ocr/**`, verify all 35 routes, and run Lighthouse on the 6 newest routes.
