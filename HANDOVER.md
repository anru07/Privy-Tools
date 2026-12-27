# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T20:51:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Previous Verified Checkpoint**: `498f75a` (Stage 1 Batch 1 pushed; **Stage 1 Batch 2 — 3 PDF organization tools** verified locally in this commit).
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`).

## Completed in This Checkpoint (Stage 1 Batch 2 — 16 Total Verified Tools)

- Added **`pdfjs-dist` `6.5.438`** (Apache-2.0, **0 audit vulnerabilities**, 3 packages total) via lazy-isolated `src/lib/pdfRender.ts` with preloaded local same-origin worker (`GlobalWorkerOptions.workerPort`, `blob:` thumbnails, zero CDN fetches, single worker bundle after removing duplicate `.toString()` fallback).
- Extended `@privy-tools/pdf` to `0.3.0`: `removePdfPages`, `rotatePdfPages`, `reorderPdfPages`.
- **PDF Page Remover (`/pdf-page-remover/`)** — live thumbnails, multi-select deletion with Undo, prevents removing every page (`docs/pdf-page-remover.png`).
- **PDF Rotator (`/pdf-rotator/`)** — individual & bulk `-90°`/`+90°` rotation with live CSS-rotated previews (`docs/pdf-rotator.png`).
- **PDF Page Reorder (`/pdf-page-reorder/`)** — drag-and-drop + keyboard `Prev`/`Next` + Reverse/Reset controls (`docs/pdf-page-reorder.png`).
- Updated `public/sitemap.xml` (25 URLs), `scripts/generate-seo.mjs`, `vite.config.ts`, `src/data/tools.ts`, `src/components/Layout.tsx`, and `.chip-row-spaced` polish on Image Cropper.

## Latest Verified Results (2026-12-27)

- `npm audit`: **0 vulnerabilities** (151 packages).
- `npm run lint` / `npm run check`: **PASS**
- `npm test` (Vitest 5.1.2): **51/51 PASS** (`text` 16, `json` 8, `csv` 7, `image` 7, `metadata` 5, `pdf` 8)
- `npm run build` (Vite 8.4.4 MPA): **PASS** — 6 standalone libraries + 26 HTML entries (25 routes + `404.html`).
- `npm run e2e` (Playwright Chromium desktop & mobile): **26/26 PASS (28.2 s)** — zero axe violations (WCAG 2.5.3 label-in-name verified), zero external requests, zero persistent storage by default, **offline PDF.js thumbnail rendering verified**.

## Active Preview Channel (Previous `1f83717` Snapshot, 7-Day Expiry)

- **Preview URL**: `https://privy-tools--preview-pr59yc1d.web.app` (version `a598922dbb8bd0b6`, expires `2027-01-03T19:47:49Z`).
- **`live` URL (`https://privy-tools.web.app`)**: **Untouched**.

## Next Expansion Plan

1. **Stage 1 Batch 3 (reusing `src/lib/pdfRender.ts` — 2 tools → 18 total)**: **PDF to Image** (selected/all pages, JPG/PNG, resolution/scale, batch download) & **PDF Text Extractor** (selectable text, copy/download, clearly detect/flag scanned PDFs needing OCR — populates `/tools/document/`!).
2. **Stage 2 (7 Advanced Tools)**: **QR Code Generator** (`qrcode` MIT / standalone `@privy-tools/qr`), **Add PDF Page Numbers** (`@privy-tools/pdf`), plus feasibility investigation & honest implementation/blocker docs for **PDF Compressor**, **Image to Text (OCR)**, **PDF to Word**, **Word to PDF**, **Excel to PDF**.

## Pending Owner Actions

- None blocking Stage 1 Batch 3 local development. Explicit owner approval remains required before `live` Firebase Hosting deploy, PR merge to `main`, npm publishing, public GitHub releases, paid services, or external program applications.

## Exact Next Recommended Action

Implement **Stage 1 Batch 3** (**PDF to Image** and **PDF Text Extractor**) reusing `src/lib/pdfRender.ts` (`openPdfForRender`, `renderPdfPageToBlob`, `extractPdfText`), add unit + Playwright e2e + axe tests, update screenshots & sitemap, and push the verified checkpoint.
