# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`). See [roadmap](ROADMAP.md) and
[architecture](docs/architecture.md).

## Current working preview

- **Homepage & searchable tool directory (`/`)**: shared navigation, skip link,
  theme toggle syncing `<html>`, search input (`/` shortcut), category filters,
  empty state with reset, 2 ready tools, 8 clearly marked `Planned` roadmap
  items (no dead links), and reusable libraries overview.
- **Word & character counter (`/word-counter/`)**: worker-backed Unicode
  counter powered by `@privy-tools/text`. Fixed `hasText` state handling (no
  ref read during render).
- **JSON formatter & validator (`/json-formatter/`)**: worker-backed strict
  RFC 8259 validator/formatter/minifier powered by `@privy-tools/json` with
  lossless raw number preservation, duplicate-key warnings, exact
  line/column/excerpt errors, `.json` file picker/drag-and-drop bounds,
  indent/sort/minify options, and copy/download (`URL.revokeObjectURL`).
- **MIT license unchanged**. No deployment, npm publication, or release.
  Package names remain provisional.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (`src`, `packages/text/src`, `packages/json/src`, `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **16/16 PASS** (`tests/text.test.ts` 8/8, `tests/json.test.ts` 8/8).
  - `npm run build` (Vite 8.4.4 MPA + `@privy-tools/text` + `@privy-tools/json`):
    PASS in **182 ms**. Per-route bundles: `home.js` 7.91 kB (2.59 kB gzip),
    `wordCounter.js` 3.85 kB (1.72 kB gzip) + `counter.worker.js` 0.62 kB,
    `jsonFormatter.js` 7.95 kB (3.08 kB gzip) + `json.worker.js` 11.59 kB,
    shared `Layout.css` 10.69 kB (2.84 kB gzip), shared `Layout.js` 223.94 kB
    (70.53 kB gzip).
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **8/8 PASS**
    (13.5 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    homepage search/filters/axe/navigation, word counter full suite, and JSON
    formatter lossless numbers/sort+minify/warnings/error line+col/offline/axe.
    Zero external requests, zero CSP violations, zero horizontal overflow,
    empty `localStorage` + `sessionStorage`.
  - Real screenshots captured and visually inspected for `/`, `/word-counter/`,
    and `/json-formatter/` (desktop light and mobile dark); desktop captures
    saved in `docs/home.png` and `docs/json.png` alongside `docs/counter.png`.
  - **Cross-browser smoke test (Word Counter baseline)**: Playwright Chromium,
    Google Chrome, and Microsoft Edge all **PASS** (CSP, 6-word example, offline
    emoji 8 UTF-8 bytes, clear, empty storage, zero post-ready requests).
  - **Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs against
    `vite preview` with CSP, simulated Moto G Power Android 11)**:
    Median **Performance 100**, **Accessibility 100**, **Best Practices 100**,
    **SEO 92** (only failed audit: missing `robots.txt`, intentionally deferred
    until public origin is selected), **LCP 1,512 ms** (1,555 / 1,512 / 1,508),
    **CLS 0.0002**, **TBT 0 ms**. Local lab data only (no field/CrUX data).
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `e2e6081` (run `52106548372`) — **success**
  - `97f1ea7` (run `52104329260`) — **success**
  - `b38c06b` (run `52102907211`) — **success**
  - `d6400e3` (run `50739781466`) — **success**
- React and React DOM remain the only direct runtime dependencies. `npm ci`
  reported 0 vulnerabilities on 2026-12-27.

## Known limitations

- Firefox, WebKit/Safari, real mobile devices, and screen-reader manual testing
  have not been run yet (Firefox and WebKit are not installed on this machine).
- Lighthouse has been measured on the Word Counter baseline; re-run on the new
  homepage (`/`) and JSON formatter (`/json-formatter/`) when convenient.
- `robots.txt`, `sitemap.xml`, and canonical URLs await public-origin selection.
- Offline reload is unsupported (loaded pages support offline editing only).
- Automated axe scans do not establish full WCAG 2.2 AA conformance.
- Confirm private vulnerability reporting before public launch.
- This local machine runs Node 26.15.1 while `.github/workflows/checks.yml`
  targets Node 24.

## Next priorities

1. Build **Text Cleanup** tool + reusable text-cleanup functions in
   `@privy-tools/text` (trim, normalize line endings, collapse blank lines,
   deduplicate lines with preview).
2. Build **Text Comparison** and **CSV Converter** (`@privy-tools/csv`).
3. Run Lighthouse on `/`, `/word-counter/`, and `/json-formatter/`, plus add
   Firefox/WebKit and real-device checks before public launch.
