# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`, `f87e8bd`, `afe8571`). See
[roadmap](ROADMAP.md) and [architecture](docs/architecture.md).

## Current working preview (5 of 10 Phase 2 tools live · 3 standalone libraries)

- **Homepage & searchable tool directory (`/`)**: shared navigation, skip link,
  theme toggle syncing `<html>`, search input (`/` shortcut), category filters,
  empty state with reset, **5 ready tools**, 5 clearly marked `Planned` roadmap
  items (no dead links), and 3 reusable zero-dependency libraries.
- **Word & character counter (`/word-counter/`)**: `@privy-tools/text` `0.2.0`.
- **JSON formatter & validator (`/json-formatter/`)**: `@privy-tools/json` `0.1.0`.
- **Text cleanup (`/text-cleanup/`)**: `@privy-tools/text` `0.2.0`.
- **Text comparison (`/text-compare/`)**: `@privy-tools/text` `0.2.0`.
- **CSV converter (`/csv-converter/`)**: `@privy-tools/csv` `0.1.0` +
  `@privy-tools/json` `0.1.0` (RFC 4180 quoted fields, custom delimiters, BOM
  handling, duplicate-header & ragged-row warnings, lossless IDs/leading zeros,
  spreadsheet formula-injection warnings + optional `'` neutralization).
- **MIT license unchanged**. No deployment, npm publication, or release.
  Package names remain provisional.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (`src`, `packages/text/src`, `packages/json/src`, `packages/csv/src`, `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **31/31 PASS** (`text.test.ts` 16/16, `json.test.ts` 8/8, `csv.test.ts` 7/7).
  - `npm run build` (Vite 8.4.4 MPA + 3 standalone libraries): PASS in **378 ms**.
    Workers: `counter.worker` 0.62 kB, `cleanup.worker` 1.37 kB, `diff.worker`
    2.10 kB, `json.worker` 11.59 kB, `csv.worker` 16.86 kB.
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **14/14 PASS**
    (21.1 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    all 6 routes — zero external requests, zero CSP violations, zero
    horizontal overflow, empty `localStorage` + `sessionStorage`, zero axe
    violations.
  - Real screenshots visually inspected; desktop captures saved at
    `docs/home.png`, `docs/csv.png`, `docs/cleanup.png`, `docs/compare.png`,
    `docs/json.png`, and `docs/counter.png`.
  - **Prior verified checks (2026-12-27)**:
    - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all **PASS**.
    - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Median
      Perf 100, A11y 100, BP 100, SEO 92 (`robots.txt` deferred), LCP
      1,512 ms, CLS 0.0002, TBT 0 ms.
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `afe8571` (run `52109290268`) — **success**
  - `f87e8bd` (run `52108213542`) — **success**
  - `e2e6081` (run `52106548372`) — **success**
  - `97f1ea7` (run `52104329260`) — **success**
  - `b38c06b` (run `52102907211`) — **success**
  - `d6400e3` (run `50739781466`) — **success**
- React and React DOM remain the only direct runtime dependencies.

## Known limitations

- Firefox, WebKit/Safari (not installed locally), real mobile devices, and
  manual screen-reader testing remain pending.
- Lighthouse has only been run on the Word Counter baseline.
- `robots.txt`, `sitemap.xml`, and canonical URLs await public-origin selection.
- Offline reload is unsupported (loaded pages support offline editing only).
- Automated axe scans do not establish full WCAG 2.2 AA conformance.
- Confirm private vulnerability reporting before public launch.
- Local Node 26.15.1 vs CI Node 24.

## Next priorities

1. Build **Image Resizer** (`/image-resizer/`) and **Image Format Converter**
   (`/image-converter/`) with zero unnecessary runtime dependencies (native
   Canvas/createImageBitmap + size/dimension bounds + orientation handling).
2. Build **Metadata Inspector & Remover** (`/metadata-remover/`) and reusable
   image/metadata helpers (`@privy-tools/image` / `@privy-tools/metadata`).
3. Build **PDF Merger** and **PDF Splitter** after dependency/license review.
