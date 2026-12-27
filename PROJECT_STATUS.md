# Verified checkpoint · 2026-12-27

Baseline `main` (`67dfce1`) had only README and MIT LICENSE. Active
development continues on `feature/local-text-tools` (previous checkpoints:
`d6400e3`, `b38c06b`, `97f1ea7`, `e2e6081`, `f87e8bd`, `afe8571`, `6c4c3d9`,
`d30c50c`, `fa1c08a`). See [roadmap](ROADMAP.md) and
[architecture](docs/architecture.md).

## Phase 2 Milestone Complete — 10 of 10 tools live · 6 standalone libraries

- **Homepage & searchable tool directory (`/`)**: streamlined navigation
  (`All tools`, `Text`, `JSON`, `Images`, `PDF`), skip link, theme toggle
  syncing `<html>`, search (`/` shortcut), category chips, **10 ready tools**,
  and **6 reusable libraries**.
1. **Word & character counter (`/word-counter/`)** — `@privy-tools/text` `0.2.0`
2. **JSON formatter & validator (`/json-formatter/`)** — `@privy-tools/json` `0.1.0`
3. **Text cleanup (`/text-cleanup/`)** — `@privy-tools/text` `0.2.0`
4. **Text comparison (`/text-compare/`)** — `@privy-tools/text` `0.2.0`
5. **CSV converter (`/csv-converter/`)** — `@privy-tools/csv` `0.1.0` + `@privy-tools/json` `0.1.0`
6. **Image resizer (`/image-resizer/`)** — `@privy-tools/image` `0.1.0`
7. **Image format converter (`/image-converter/`)** — `@privy-tools/image` `0.1.0`
8. **Metadata inspector & remover (`/metadata-remover/`)** — `@privy-tools/metadata` `0.1.0`
9. **PDF merger (`/pdf-merger/`)** — `@privy-tools/pdf` `0.1.0` (`pdf-lib` `1.17.1`, MIT)
10. **PDF splitter (`/pdf-splitter/`)** — `@privy-tools/pdf` `0.1.0` (`pdf-lib` `1.17.1`, MIT)

- **CSP**: `img-src 'self' blob:`, `connect-src 'none'`.
- **MIT license unchanged**. No deployment, npm publication, or release.
  Package names remain provisional.

## Dependency review note

- `react`, `react-dom`, and `pdf-lib` (`1.17.1`, MIT) are the only direct
  runtime dependencies (`npm audit`: **0 vulnerabilities** across 148 packages).
- `pdf-lib` `1.17.1` was last published on 2022-05-12; monitor advisories via
  Dependabot and `npm audit`. It is strictly lazy-isolated inside
  `pdf.worker.js` so non-PDF tools never download it.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS (all 6 packages + `src` + `tests`).
  - `npm run check` (`tsc --noEmit`): PASS.
  - `npm test` (Vitest 5.1.2): **43/43 PASS** (`text` 16, `json` 8, `csv` 7, `image` 5, `metadata` 4, `pdf` 3).
  - `npm run build` (Vite 8.4.4 MPA + 6 standalone libraries): PASS in **584 ms**.
    Lazy workers: `counter` 0.62 kB, `cleanup` 1.37 kB, `diff` 2.10 kB,
    `metadata` 6.79 kB, `json` 11.59 kB, `csv` 16.86 kB, `pdf` 425.66 kB.
  - `npm run e2e` (Playwright + Chromium `chromium-1260`): **20/20 PASS**
    (30.7 s) across desktop (`1366×900` light) and mobile (`360×800` dark):
    all 11 routes — zero external requests, zero CSP violations, zero
    horizontal overflow, empty `localStorage` + `sessionStorage`, zero axe
    violations, real offline processing for every tool.
  - Real screenshots captured and inspected in `docs/`.
  - **Prior verified checks (2026-12-27)**:
    - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all **PASS**.
    - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Median
      Perf 100, A11y 100, BP 100, SEO 92 (`robots.txt` deferred), LCP
      1,512 ms, CLS 0.0002, TBT 0 ms.
- **GitHub Actions CI** (verified via GitHub API on 2026-12-27):
  - `fa1c08a` (`52112376032`) through `d6400e3` (`50739781466`) — **9/9 success**.

## Known limitations

- Firefox, WebKit/Safari (not installed locally), real mobile devices, and
  manual screen-reader testing remain pending.
- Lighthouse has only been run on the Word Counter baseline (re-run across `/`,
  `/json-formatter/`, `/image-resizer/`, `/pdf-merger/`, etc. before launch).
- `robots.txt`, `sitemap.xml`, and canonical URLs await public-origin selection.
- Offline reload is unsupported (loaded pages support offline editing only).
- Automated axe scans do not establish full WCAG 2.2 AA conformance.
- Encrypted PDFs cannot be decrypted; digital signatures are not preserved
  when PDF pages are copied.
- Confirm private vulnerability reporting before public launch.
- Local Node 26.15.1 vs CI Node 24.

## Next priorities (Release Readiness & Phase 3)

1. Run Lighthouse audits across `/`, `/json-formatter/`, `/csv-converter/`,
   `/image-resizer/`, `/metadata-remover/`, and `/pdf-merger/`.
2. Finalize pre-launch QA: cross-browser (Firefox/WebKit), real device,
   manual keyboard/screen-reader pass, public origin selection, and
   `robots.txt`/`sitemap.xml`/canonical URLs.
3. Prepare first stable release notes/drafts (do **not** publish releases,
   npm packages, or deploy without explicit owner approval).
