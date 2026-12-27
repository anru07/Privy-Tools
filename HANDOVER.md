# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T12:25:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Last Verified Code Checkpoint**: Milestone A/B/C (Word Counter QA + `@privy-tools/json` + Homepage/Directory/Design System + JSON Formatter UI — all lint/check/16 unit/build/8 e2e PASS)
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`). Do not create separate cloud workspaces or parallel branches solely for device switching.

## Summary of Completed Changes in This Checkpoint

- Completed Word Counter quality checks: verified 4 consecutive green GitHub Actions runs (`d6400e3` through `e2e6081`), ran 3 cold mobile Lighthouse 12.8.2 audits (median Perf 100, A11y 100, BP 100, SEO 92 due to pending `robots.txt`, LCP 1,512 ms, CLS 0.0002, TBT 0 ms), ran Chrome/Edge/Chromium cross-browser smoke tests (all PASS), and captured/inspected desktop and mobile screenshots.
- Built zero-dependency `@privy-tools/json` library (`packages/json/`) with strict RFC 8259 parser/validator/formatter/minifier, lossless arbitrary-precision number preservation, exact line/column/excerpt errors, duplicate-key warnings, depth/length bounds, docs, license, changelog, and 8 unit tests.
- Built static Vite MPA architecture (`/`, `/word-counter/`, `/json-formatter/`), shared `Layout`, CSS custom-property design system (`src/styles/`), structured English strings (`src/i18n/en.ts`), searchable tool directory (`src/data/tools.ts`, `/` shortcut, category chips, empty state), and zero inline styles for strict `style-src 'self'`.
- Built JSON Formatter & Validator UI (`src/pages/jsonFormatter.tsx` + `src/json.worker.ts`) with format/minify/validate, indent/sort keys, file upload/drag-and-drop bounds, error callout, duplicate-key warnings, stats summary, copy, and download (`URL.revokeObjectURL`).
- Fixed `hasText` ref-render bug in Word Counter, fixed `sortKeys` + `minify` forwarding in `src/json.worker.ts`, polished toolbar label sizing, card footer wrapping, and emerald aside alignment after inspecting real screenshots.
- Saved real screenshots to `docs/home.png` and `docs/json.png`; updated `README.md`, `docs/architecture.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, and `HANDOVER.md`.

## Key Modified / Added Files

- `packages/json/*`, `tests/json.test.ts` (new library + tests)
- `src/i18n/en.ts`, `src/data/tools.ts`, `src/components/Layout.tsx` (shared architecture)
- `src/styles/tokens.css`, `src/styles/app.css` (design system)
- `src/pages/home.tsx`, `src/pages/wordCounter.tsx`, `src/pages/jsonFormatter.tsx`
- `src/entries/*`, `src/json.worker.ts`
- `index.html`, `word-counter/index.html`, `json-formatter/index.html`, `vite.config.ts`
- `tests/app.spec.ts`, `package.json`, `tsconfig.json`
- `docs/home.png`, `docs/json.png`, `docs/architecture.md`, `README.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, `HANDOVER.md`
- Removed replaced legacy `src/main.tsx` and `src/style.css`.

## Current Unfinished Tasks

- Build **Text Cleanup** tool + pure helpers in `@privy-tools/text` (with live preview).
- Build **Text Comparison** and **CSV Converter** (`@privy-tools/csv`).
- Add `Image Resizer`, `Image Format Converter`, `Metadata Inspector & Remover`, `PDF Merger`, and `PDF Splitter` in subsequent milestones.
- Re-run Lighthouse across `/`, `/word-counter/`, and `/json-formatter/`, and test Firefox/WebKit/real devices/screen readers before launch.
- Confirm private vulnerability reporting and public origin (for `robots.txt`, `sitemap.xml`, canonical URLs).

## Known Blockers

- None blocking development.
- Firefox and WebKit are not installed on this desktop machine (Chrome, Edge, and Playwright Chromium are available).
- Restricted sandbox teardown hangs Playwright `webServer` (`taskkill`); normal terminal runs `npm run e2e` cleanly in ~13.5 s.

## Required Setup & Verification Commands

```sh
git fetch origin
git checkout feature/local-text-tools
npm ci
npm run dev      # Start local Vite dev server
npm run lint     # ESLint across src, packages/*/src, tests
npm run check    # TypeScript strict check
npm test         # Vitest unit tests (16 tests)
npm run build    # Build both libraries + Vite MPA
npm run e2e      # Playwright e2e + axe (8 tests)
```

## Latest Verified Test and Build Results

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**:
  - `npm run lint`: PASS
  - `npm run check`: PASS
  - `npm test`: PASS (`16/16` — `text.test.ts` 8/8, `json.test.ts` 8/8)
  - `npm run build`: PASS (`182 ms` — `@privy-tools/text`, `@privy-tools/json`, Vite MPA)
  - `npm run e2e`: PASS (`8/8` in `13.5 s` — Chromium `chromium-1260`, desktop light + mobile dark, axe, CSP, offline edits, zero external requests, empty storage)
  - Lighthouse 12.8.2 (Word Counter baseline, 3 cold mobile runs): Perf 100, A11y 100, BP 100, SEO 92, LCP 1,512 ms, CLS 0.0002, TBT 0 ms.
  - Cross-browser smoke (Word Counter): Chromium, Chrome, Edge all PASS.

## Pending Approvals

- None blocking development.
- Explicit owner approval required before production deployment, npm publication, releases, license/visibility changes, or external communications.

## Exact Next Recommended Action

1. Add pure text-cleanup utilities (trim, normalize line endings, collapse blank lines, deduplicate lines, remove extra spaces) with tests to `@privy-tools/text` and build the `/text-cleanup/` route + UI with live diff/preview.
2. Add the new route to `vite.config.ts`, `src/data/tools.ts` (`status: "ready"`), `src/components/Layout.tsx` (or keep nav tidy and highlight via homepage directory), and Playwright tests.
