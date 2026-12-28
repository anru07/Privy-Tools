# Handover Guide

- **Last Updated (UTC)**: 2026-12-28T05:36:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Previous Verified Checkpoint**: `3b13e63` (20 tools verified + live 7-day preview `https://privy-tools--preview-pr59yc1d.web.app`). **PDF Compressor (`/pdf-compressor/`, 21st verified tool)** committed in this checkpoint (`@privy-tools/pdf` `0.5.0`, 55/55 unit tests, 10.38 kB chunk, Playwright offline + axe PASS).
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`).

## Active 7-Day Firebase Hosting Preview (20-Tool Redesign)

- **Preview URL**: **`https://privy-tools--preview-pr59yc1d.web.app`**
- **Version**: `cd432494b24c9004`
- **Expires**: `2027-01-04T05:10:50Z` (7 days)
- **`live` URL (`https://privy-tools.web.app`)**: **Untouched**.

## Verified Results (2026-12-28)

- **Hosted CI**: **18/18** consecutive green runs (`daa60a1` = `52227701218` success).
- **`npm audit`**: **0 vulnerabilities** (180 packages).
- **Standalone `npm pack` consumer test**: **7/7 PASS** (fixed `./pageRanges` → `./pageRanges.js` in `@privy-tools/pdf` for native Node.js ESM).
- **Static security scan (`src/`)**: **0 matches** for `style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML`.
- **`npm run lint` / `npm run check` / `npm test`**: **PASS** (54/54 Vitest tests).
- **`npm run build`**: **PASS (850 ms)** — 7 MIT libraries + 30 HTML entries (29 routes + `404.html`).
- **`npm run e2e`**: **30/30 PASS** (zero axe violations, offline verified across all 20 tools, zero default storage).
- **Local Lighthouse 12 mobile (10 redesigned/new routes)**: **95–100 Perf / 100 A11y / 100 BP**, LCP **1,551–2,410 ms**, CLS **0–0.0027**, TBT **0–151 ms**.
- **Live preview HTTPS verification**: `200` + strict CSP + HSTS + `X-Robots-Tag: noindex` on all 29 routes, `301` redirect, custom `404`, `sitemap.xml` (29 URLs), live Playwright desktop/mobile (**0 axe, 0 external, 0 non-GET, 0 overflow, 0 storage**).

## Remaining 5 Advanced Tools on Roadmap

Documented honestly in [`docs/stage2-feasibility.md`](docs/stage2-feasibility.md) and kept unlisted on the site until reliable local/privacy-first implementations meet quality standards:
1. **PDF Compressor**
2. **Image to Text (OCR)** — candidate: self-hosted `tesseract.js` WASM with explicit download consent & route-scoped CSP
3. **PDF to Word (`.docx`)**
4. **Word to PDF (`.docx`)**
5. **Excel to PDF (`.xlsx`)**

## Pending Owner Actions

1. Test **`https://privy-tools--preview-pr59yc1d.web.app`** on your Android phone (redesigned homepage, mega/mobile menu, `/tools/`, `/libraries/`, PDF tools, QR Code Generator).
2. Explicit owner approval remains required before:
   - Merging `feature/local-text-tools` → `main`
   - Deploying to `live` Firebase Hosting (`https://privy-tools.web.app`)
   - Publishing npm packages or public GitHub releases
   - Prototyping any optional server-side conversion service or paid infrastructure.

## Exact Next Recommended Action

Owner reviews the live 20-tool preview on Android; address any feedback, then decide on either `live` release approval or an opt-in prototype for self-hosted local **Image to Text (OCR)** / **Scanned-mode PDF Compressor**.
