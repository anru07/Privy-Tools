# Verified checkpoint · 2026-12-21

Baseline main 67dfce1 had only README and MIT LICENSE. A fresh checkout
was clean and no other remote branches were visible. Other local workspaces
were not inspected. See [gap analysis and plan](ROADMAP.md).

## First working preview

React, strict TypeScript, Vite, CSS themes and a worker-backed Unicode
counter. Framework-independent @privy-tools/text builds as ESM with types.
The MIT license is unchanged. No deployment, release, application or npm
publication. The package name is provisional.

## Local evidence

- Node 24.24.0, npm 11.21.3. Clean npm ci, ESLint, tsc, eight Vitest tests
  and production builds passed. npm audit reported zero known vulnerabilities.
  React and React DOM are the only direct runtime dependencies. Review
  maintainer activity and third-party notices again before release.
- A local npm pack tarball installed and ran in a separate Node consumer.
- Playwright passed four cases against Vite production preview with CSP.
  Headless Chromium 158 via a temporary @sparticuz/chromium executable was
  used because the system executable was missing and the browser download
  returned 403. Desktop 1366×900 light and 360×800 dark viewports were
  inspected. No axe violations in the example state. Tests covered keyboard
  clear, clipboard success and denial, theme switching and the 500,000-unit
  boundary. No requests observed after readiness during tested edits.
  Offline edits worked and local/session storage stayed empty.
- No real device, Firefox, Safari, screen reader, Lighthouse, field metrics,
  hosted CI or production verification at this checkpoint. Offline reload
  is unsupported. Automated scans do not establish WCAG conformance.

Next verify cross-browser behavior and profiling, then build the JSON tool
and shared navigation. Confirm private reporting before public launch.
