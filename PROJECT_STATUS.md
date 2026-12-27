# Verified checkpoint · 2026-12-27

Baseline main `67dfce1` had only README and MIT LICENSE. Active development
continues on `feature/local-text-tools` (code baseline `d6400e3`; persistent
rules configured in `b38c06b`). See [gap analysis and plan](ROADMAP.md).

## First working preview

React, strict TypeScript, Vite, CSS themes and a worker-backed Unicode
counter. Framework-independent @privy-tools/text builds as ESM with types.
The MIT license is unchanged. No deployment, release, application or npm
publication. The package name is provisional.

## Local evidence

- **2026-12-27 (Windows 11 desktop, Node v26.15.1, npm 11.21.3)**: Clean
  `npm ci` (142 packages installed, 0 known vulnerabilities reported by npm
  audit), ESLint (`npm run lint`), TypeScript (`npm run check`), 8/8 Vitest
  unit tests (`npm test`, 17 ms), production builds (`npm run build`:
  `@privy-tools/text` ESM + declarations; Vite 8.4.4 app built in 203 ms:
  `dist/assets/counter.worker-Ddty-ZSb.js` 0.62 kB, `dist/index.html` 0.83 kB,
  `dist/assets/index-DzxBHvSj.css` 2.29 kB, `dist/assets/index-Bkmufjqv.js`
  222.45 kB / 69.97 kB gzip), and **4/4 Playwright e2e tests** (`npm run e2e`,
  10.7 s, desktop 1366×900 light + mobile 360×800 dark using installed
  Playwright Chromium `chromium-1260`) all passed. Two cross-platform test
  fixes were applied: CRLF-compatible clipboard regex (`\r?\n`) in
  `tests/app.spec.ts` (Windows Chromium normalizes clipboard newlines) and
  direct `node node_modules/vite/bin/vite.js preview` in
  `playwright.config.ts`. Note: `.github/workflows/checks.yml` targets Node 24
  while this local environment uses Node 26.15.1.
- **2026-12-21 (`d6400e3`, Node 24.24.0, npm 11.21.3)**: Clean `npm ci`,
  ESLint, `tsc`, 8 Vitest tests, production builds, `npm audit` (0 known
  vulnerabilities), and a local `npm pack` consumer test passed. Playwright
  passed 4 cases against Vite production preview with CSP using headless
  Chromium 158 via a temporary `@sparticuz/chromium` executable (desktop
  1366×900 light and 360×800 dark viewports inspected, no axe violations in
  example state, keyboard clear, clipboard success/denial, theme switch,
  500,000-unit boundary, no post-ready network requests, offline edits, empty
  local/session storage).
- React and React DOM are the only direct runtime dependencies. Review
  maintainer activity and third-party notices again before release.
- No real device, Firefox, Safari, screen reader, Lighthouse, field metrics,
  hosted CI or production verification yet. Offline reload is unsupported.
  Automated scans do not establish WCAG conformance.

Next re-run Playwright e2e and profiling on desktop (plus cross-browser and
Lighthouse checks), then build the JSON Formatter & Validator with shared
navigation and tool directory. Confirm private reporting before public launch.
