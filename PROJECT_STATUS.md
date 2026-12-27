# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`, `f87e8bd`, `afe8571`, `6c4c3d9`).
See [roadmap](ROADMAP.md) and [architecture](docs/architecture.md).

## Current working preview (7 of 10 Phase 2 tools live · 4 standalone libraries)

- **Homepage & searchable tool directory (`/`)**: **7 ready tools**, 3
  clearly marked `Planned` items (Metadata Inspector & Remover, PDF Merger, PDF
  Splitter), 4 reusable zero-dependency libraries.
- **Word & character counter (`/word-counter/`)**: `@privy-tools/text` `0.2.0`.
- **JSON formatter & validator (`/json-formatter/`)**: `@privy-tools/json` `0.1.0`.
- **Text cleanup (`/text-cleanup/`)**: `@privy-tools/text` `0.2.0`.
- **Text comparison (`/text-compare/`)**: `@privy-tools/text` `0.2.0`.
- **CSV converter (`/csv-converter/`)**: `@privy-tools/csv` `0.1.0` + `@privy-tools/json` `0.1.0`.
- **Image resizer (`/image-resizer/`)**: `@privy-tools/image` `0.1.0` + native
  `createImageBitmap` / `<canvas>`, magic-byte sniffing, aspect-ratio lock,
  upscale toggle, pixel/size bounds, `blob:` preview + `URL.revokeObjectURL`.
- **Image format converter (`/image-converter/`)**: `@privy-tools/image` `0.1.0`
  + PNG/JPEG/WebP conversion, quality slider, transparency warning for JPEG.
- **CSP**: `img-src 'self' blob:` (zero external origins, `connect-src 'none'`).
- **MIT license unchanged**. No deployment, npm publication, or release.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (all 4 packages + `src` + `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **36/36 PASS** (`text` 16, `json` 8, `csv` 7, `image` 5).
  - `npm run build` (Vite 8.4.4 MPA + 4 standalone libraries): PASS in **519 ms**.
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **16/16 PASS**
    (25.5 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    all 8 routes — zero external requests, zero CSP violations, zero
    horizontal overflow, empty `localStorage` + `sessionStorage`, zero axe
    violations, real PNG decode/resize/convert offline, SVG rejected safely.
  - Real screenshots saved at `docs/{home,resizer,converter,csv,cleanup,compare,json,counter}.png`.
  - **Prior verified checks (2026-12-27)**:
    - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all **PASS**.
    - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Median
      Perf 100, A11y 100, BP 100, SEO 92 (`robots.txt` deferred), LCP
      1,512 ms, CLS 0.0002, TBT 0 ms.
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `6c4c3d9` (`52110110967`), `afe8571` (`52109290268`), `f87e8bd`
    (`52108213542`), `e2e6081` (`52106548372`), `97f1ea7` (`52104329260`),
    `b38c06b` (`52102907211`), `d6400e3` (`50739781466`) — **7/7 success**.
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

1. Build **Metadata Inspector & Remover** (`@privy-tools/metadata` +
   `/metadata-remover/`) — zero-dependency binary JPEG/PNG/WebP chunk
   inspector & lossless metadata stripper (EXIF/XMP/IPTC/COM/tEXt/iTXt/zTXt/eXIf).
2. Build **PDF Merger** and **PDF Splitter** after dependency/license review
   (e.g., `pdf-lib` MIT) to complete all 10 Phase 2 tools!
