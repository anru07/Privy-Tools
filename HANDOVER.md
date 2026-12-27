# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T12:52:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Last Verified Code Checkpoint**: `@privy-tools/image` `0.1.0` + `/image-resizer/` + `/image-converter/` (**7/10 Phase 2 tools live**, 36/36 unit, 16/16 e2e, build 519 ms; previous `6c4c3d9` CI green)
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`). Do not create separate cloud workspaces or parallel branches solely for device switching.

## Summary of Completed Changes in This Checkpoint

- Verified GitHub Actions CI run `52110110967` for `6c4c3d9`: **success** (7 consecutive green runs).
- Built zero-dependency `@privy-tools/image` (`packages/image/`, `0.1.0`): PNG/JPEG/WebP magic-byte detection, file/size/MIME validation, bounded aspect-ratio resize math, filename sanitization, byte formatting, and 5 unit tests.
- Built shared browser helper `src/lib/imageCanvas.ts` (`createImageBitmap` with `imageOrientation: "from-image"`, transparency sampling, Canvas encode, `bitmap.close()`), `/image-resizer/`, and `/image-converter/`.
- Updated `public/_headers` CSP to `img-src 'self' blob:` for strictly local in-memory previews (`connect-src 'none'` preserved).
- Updated `package.json`, `tsconfig.json`, `vite.config.ts`, `src/i18n/en.ts`, `src/data/tools.ts`, `src/components/Layout.tsx`, `src/styles/app.css`, and `tests/app.spec.ts` (**16/16 Playwright tests PASS**).
- Saved screenshots (`docs/home.png`, `docs/resizer.png`, `docs/converter.png`); updated `README.md`, `docs/architecture.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, and `HANDOVER.md`.

## Key Modified / Added Files

- `packages/image/*`, `tests/image.test.ts`
- `src/lib/imageCanvas.ts`, `src/pages/{imageResizer,imageConverter}.tsx`, `src/entries/{imageResizer,imageConverter}.tsx`, `image-resizer/index.html`, `image-converter/index.html`
- `public/_headers`, `package.json`, `tsconfig.json`, `vite.config.ts`, `src/i18n/en.ts`, `src/data/tools.ts`, `src/components/Layout.tsx`, `src/styles/app.css`, `tests/app.spec.ts`
- `docs/{home,resizer,converter}.png`, `README.md`, `docs/architecture.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, `HANDOVER.md`

## Current Unfinished Tasks

- Build **Metadata Inspector & Remover** (`@privy-tools/metadata` + `/metadata-remover/`).
- Build **PDF Merger** and **PDF Splitter** after dependency/license review.
- Run Lighthouse across all routes; test Firefox/WebKit/real devices/screen readers before launch.
- Confirm private vulnerability reporting and public origin (`robots.txt`, `sitemap.xml`, canonical URLs).

## Known Blockers

- None blocking development.
- Firefox and WebKit are not installed locally; Chrome, Edge, and Playwright Chromium are available.

## Latest Verified Test and Build Results

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS
  - `npm run check`: PASS
  - `npm test`: PASS (**36/36** — `text` 16, `json` 8, `csv` 7, `image` 5)
  - `npm run build`: PASS (**519 ms** — 4 libraries + 8-page Vite MPA)
  - `npm run e2e`: PASS (**16/16** in `25.5 s` — desktop light + mobile dark, axe, CSP, offline edits, zero external requests, empty storage)
- **GitHub Actions CI**: `6c4c3d9` (`52110110967`) — **success**.

## Pending Approvals

- None blocking development.
- Explicit owner approval required before production deployment, npm publication, releases, license/visibility changes, or external communications.

## Exact Next Recommended Action

1. Build zero-dependency **`@privy-tools/metadata`** (`packages/metadata/`) with pure binary JPEG (`APP1` Exif/XMP, `APP2` ICC, `APP13` IPTC, `COM`), PNG (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `pHYs`), and WebP (`EXIF`, `XMP `) chunk inspection and lossless stripping + unit tests.
2. Add `/metadata-remover/` route, UI, Playwright tests (**8/10 Phase 2 tools live**).
