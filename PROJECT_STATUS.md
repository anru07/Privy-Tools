# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`, `f87e8bd`). See
[roadmap](ROADMAP.md) and [architecture](docs/architecture.md).

## Current working preview (4 of 10 Phase 2 tools live)

- **Homepage & searchable tool directory (`/`)**: shared navigation, skip link,
  theme toggle syncing `<html>`, search input (`/` shortcut), category filters,
  empty state with reset, **4 ready tools**, 6 clearly marked `Planned` roadmap
  items (no dead links), and reusable libraries overview.
- **Word & character counter (`/word-counter/`)**: worker-backed Unicode
  counter powered by `@privy-tools/text` `0.2.0`.
- **JSON formatter & validator (`/json-formatter/`)**: worker-backed strict
  RFC 8259 validator/formatter/minifier powered by `@privy-tools/json` `0.1.0`
  with lossless raw number preservation, duplicate-key warnings, exact
  line/column/excerpt errors, `.json` upload/drag-and-drop bounds, and
  copy/download (`URL.revokeObjectURL`).
- **Text cleanup (`/text-cleanup/`)**: worker-backed text normalization,
  trimming, space collapsing, blank-line collapsing/removal, deduplication,
  deterministic sorting, file picker bounds, copy/download (`URL.revokeObjectURL`),
  powered by `@privy-tools/text` `0.2.0`.
- **Text comparison (`/text-compare/`)**: worker-backed bounded LCS
  line-by-line diff with accessible `+/−` markers, case/whitespace toggles,
  swap, copy unified diff, powered by `@privy-tools/text` `0.2.0`.
- **MIT license unchanged**. No deployment, npm publication, or release.
  Package names remain provisional.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (`src`, `packages/text/src`, `packages/json/src`, `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **24/24 PASS** (`tests/text.test.ts` 16/16, `tests/json.test.ts` 8/8).
  - `npm run build` (Vite 8.4.4 MPA + `@privy-tools/text` `0.2.0` + `@privy-tools/json` `0.1.0`):
    PASS in **323 ms**. Workers: `counter.worker.js` 0.62 kB,
    `cleanup.worker.js` 1.37 kB, `diff.worker.js` 2.10 kB,
    `json.worker.js` 11.59 kB. Page bundles: `wordCounter.js` 3.85 kB,
    `textCompare.js` 6.32 kB, `textCleanup.js` 7.62 kB, `jsonFormatter.js`
    7.95 kB, `home.js` 8.04 kB; shared `Layout.css` 12.02 kB (3.10 kB gzip) &
    `Layout.js` 225.73 kB (70.89 kB gzip).
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **12/12 PASS**
    (20.5 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    homepage, word counter, JSON formatter, text cleanup, and text compare —
    zero external requests, zero CSP violations, zero horizontal overflow,
    empty `localStorage` + `sessionStorage`, zero axe violations.
  - Real screenshots captured and inspected; desktop captures stored at
    `docs/home.png`, `docs/json.png`, `docs/cleanup.png`, `docs/compare.png`,
    and `docs/counter.png`.
  - **Prior verified checks (2026-12-27)**:
    - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all **PASS**.
    - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Median
      Perf 100, A11y 100, BP 100, SEO 92 (`robots.txt` deferred), LCP
      1,512 ms, CLS 0.0002, TBT 0 ms.
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `f87e8bd` (run `52108213542`) — **success**
  - `e2e6081` (run `52106548372`) — **success**
  - `97f1ea7` (run `52104329260`) — **success**
  - `b38c06b` (run `52102907211`) — **success**
  - `d6400e3` (run `50739781466`) — **success**
- React and React DOM remain the only direct runtime dependencies.

## Known limitations

- Firefox, WebKit/Safari (not installed locally), real mobile devices, and
  manual screen-reader testing remain pending.
- Lighthouse has only been run on the Word Counter baseline (re-run on `/`,
  `/json-formatter/`, `/text-cleanup/`, `/text-compare/` before launch).
- `robots.txt`, `sitemap.xml`, and canonical URLs await public-origin selection.
- Offline reload is unsupported (loaded pages support offline editing only).
- Automated axe scans do not establish full WCAG 2.2 AA conformance.
- Confirm private vulnerability reporting before public launch.
- Local Node 26.15.1 vs CI Node 24.

## Next priorities

1. Build **CSV Converter** (`@privy-tools/csv` + `/csv-converter/`) with RFC 4180
   quoted fields, CSV ↔ JSON conversion, and spreadsheet formula-injection
   warnings.
2. Build **Image Resizer**, **Image Format Converter**, and **Metadata Inspector
   & Remover** (`@privy-tools/image` / `@privy-tools/metadata`).
3. Build **PDF Merger** and **PDF Splitter** after dependency/license review.
