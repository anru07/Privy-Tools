# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T12:41:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Last Verified Code Checkpoint**: `@privy-tools/csv` `0.1.0` + `/csv-converter/` (**5/10 Phase 2 tools live**, 31/31 unit, 14/14 e2e, build 378 ms; previous `afe8571` CI green)
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`). Do not create separate cloud workspaces or parallel branches solely for device switching.

## Summary of Completed Changes in This Checkpoint

- Verified GitHub Actions CI run `52109290268` for `afe8571`: **success** (6 consecutive green runs).
- Built zero-dependency `@privy-tools/csv` (`packages/csv/`, `0.1.0`): RFC 4180 quoted fields, embedded newlines, escaped quotes, custom delimiters, BOM stripping, ragged-row & duplicate-header warnings, lossless string CSV → JSON, formula-injection detection (`isFormulaRisk`), optional `'` neutralization, and 7 unit tests (fixed `fieldStarted` reset after delimiter).
- Built `/csv-converter/` (`src/pages/csvConverter.tsx` + `src/csv.worker.ts` combining `@privy-tools/csv` and `@privy-tools/json` for lossless JSON → CSV) with drag-and-drop/file upload bounds, copy, download (`URL.revokeObjectURL`), and offline support.
- Updated `package.json`, `tsconfig.json`, `vite.config.ts`, `src/i18n/en.ts`, `src/data/tools.ts`, `src/components/Layout.tsx` (compact nav labels: `Tools`, `Counter`, `JSON`, `Cleanup`, `Compare`, `CSV`), and `tests/app.spec.ts` (**14/14 Playwright tests PASS**).
- Visually inspected screenshots; saved `docs/home.png` and `docs/csv.png`; updated `README.md`, `docs/architecture.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, and `HANDOVER.md`.

## Key Modified / Added Files

- `packages/csv/*`, `tests/csv.test.ts`
- `src/csv.worker.ts`, `src/pages/csvConverter.tsx`, `src/entries/csvConverter.tsx`, `csv-converter/index.html`
- `package.json`, `tsconfig.json`, `vite.config.ts`, `src/i18n/en.ts`, `src/data/tools.ts`, `src/components/Layout.tsx`, `tests/app.spec.ts`
- `docs/home.png`, `docs/csv.png`, `README.md`, `docs/architecture.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, `HANDOVER.md`

## Current Unfinished Tasks

- Build **Image Resizer** (`/image-resizer/`) and **Image Format Converter** (`/image-converter/`).
- Build **Metadata Inspector & Remover** (`/metadata-remover/`).
- Build **PDF Merger** and **PDF Splitter** after dependency/license review.
- Run Lighthouse across all routes; test Firefox/WebKit/real devices/screen readers before launch.
- Confirm private vulnerability reporting and public origin (`robots.txt`, `sitemap.xml`, canonical URLs).

## Known Blockers

- None blocking development.
- Firefox and WebKit are not installed locally; Chrome, Edge, and Playwright Chromium are available.
- Restricted sandbox teardown hangs Playwright `webServer` (`taskkill`); normal terminal runs `npm run e2e` cleanly in ~21.1 s.

## Latest Verified Test and Build Results

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS
  - `npm run check`: PASS
  - `npm test`: PASS (**31/31** — `text` 16/16, `json` 8/8, `csv` 7/7)
  - `npm run build`: PASS (**378 ms** — 3 libraries + 6-page Vite MPA)
  - `npm run e2e`: PASS (**14/14** in `21.1 s` — desktop light + mobile dark, axe, CSP, offline edits, zero external requests, empty storage)
- **GitHub Actions CI**: `afe8571` (`52109290268`) — **success**.

## Pending Approvals

- None blocking development.
- Explicit owner approval required before production deployment, npm publication, releases, license/visibility changes, or external communications.

## Exact Next Recommended Action

1. Build **Image Resizer** (`/image-resizer/`) and **Image Format Converter** (`/image-converter/`) using browser-native `createImageBitmap` + `<canvas>` (with strict file size/dimension guards, aspect-ratio lock, orientation handling, transparency warning when converting PNG/WebP → JPEG, and `URL.revokeObjectURL` cleanup).
2. Add Playwright tests covering valid image processing, invalid/oversized files, offline conversion, and axe scans (**7/10 Phase 2 tools live**).
