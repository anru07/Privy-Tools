# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`, `f87e8bd`, `afe8571`, `6c4c3d9`,
`d30c50c`). See [roadmap](ROADMAP.md) and [architecture](docs/architecture.md).

## Current working preview (8 of 10 Phase 2 tools live · 5 standalone libraries)

- **Homepage & searchable tool directory (`/`)**: **8 ready tools**, 2
  clearly marked `Planned` items (**PDF Merger**, **PDF Splitter**), 5
  reusable zero-dependency MIT libraries.
- **Word & character counter (`/word-counter/`)**: `@privy-tools/text` `0.2.0`.
- **JSON formatter & validator (`/json-formatter/`)**: `@privy-tools/json` `0.1.0`.
- **Text cleanup (`/text-cleanup/`)**: `@privy-tools/text` `0.2.0`.
- **Text comparison (`/text-compare/`)**: `@privy-tools/text` `0.2.0`.
- **CSV converter (`/csv-converter/`)**: `@privy-tools/csv` `0.1.0` + `@privy-tools/json` `0.1.0`.
- **Image resizer (`/image-resizer/`)**: `@privy-tools/image` `0.1.0`.
- **Image format converter (`/image-converter/`)**: `@privy-tools/image` `0.1.0`.
- **Metadata inspector & remover (`/metadata-remover/`)**:
  `@privy-tools/metadata` `0.1.0` (JPEG `APP1` Exif/XMP + GPS pointer, `APP2`
  ICC, `APP13` IPTC, `COM`; PNG `eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `pHYs`,
  `iCCP`; WebP `EXIF`, `XMP `, `ICCP` with `RIFF` size & `VP8X` flag updates).
- **CSP**: `img-src 'self' blob:`, `connect-src 'none'`.
- **MIT license unchanged**. No deployment, npm publication, or release.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (all 5 packages + `src` + `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **40/40 PASS** (`text` 16, `json` 8, `csv` 7, `image` 5, `metadata` 4).
  - `npm run build` (Vite 8.4.4 MPA + 5 standalone libraries): PASS in **337 ms**.
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **18/18 PASS**
    (27.4 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    all 9 routes — zero external requests, zero CSP violations, zero
    horizontal overflow, empty `localStorage` + `sessionStorage`, zero axe
    violations (including `heading-order` fix in Metadata Remover).
  - Real screenshots saved at
    `docs/{home,metadata,resizer,converter,csv,cleanup,compare,json,counter}.png`.
  - **Prior verified checks (2026-12-27)**:
    - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all **PASS**.
    - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Median
      Perf 100, A11y 100, BP 100, SEO 92 (`robots.txt` deferred), LCP
      1,512 ms, CLS 0.0002, TBT 0 ms.
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `d30c50c` (`52111438410`) through `d6400e3` (`50739781466`) — **8/8 success**.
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

1. Review dependency security/license/maintenance of **`pdf-lib`** (MIT) for
   **PDF Merger** (`/pdf-merger/`) and **PDF Splitter** (`/pdf-splitter/`),
   completing all **10/10 Phase 2 tools**!
2. Re-run Lighthouse across homepage and key tool routes, then prepare the
   first Phase 2 milestone summary (do not publish release/deploy without owner
   approval).
