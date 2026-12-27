# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T11:33:00Z
- **Environment Used**: Windows desktop (Antigravity Desktop)
- **Active Development Branch**: `feature/local-text-tools`
- **Last Verified Code Checkpoint**: `d6400e3` (2026-12-21 — code, tests, and build verified at that commit; not re-run in this documentation-only session)
- **Active Parallel Tasks / Branches**: None recorded (`main` remains at `67dfce1`).

## Summary of Completed Changes in This Checkpoint

- Checked out `feature/local-text-tools` tracking `origin/feature/local-text-tools` (baseline `d6400e3`).
- Added persistent project-specific shared engineering instructions in `AGENTS.md` (compatible with both desktop and cloud environments).
- Added this `HANDOVER.md` continuity guide.
- Kept all existing application code, tests, workflows, `README.md`, `LICENSE`, `ROADMAP.md`, and `PROJECT_STATUS.md` untouched.

## Important Modified / Added Files

- `AGENTS.md` (new)
- `HANDOVER.md` (new)

## Current Unfinished Tasks

- Re-verify the existing counter test suite, Playwright browser tests, and build in the current environment before starting feature work.
- Complete cross-browser (Firefox, WebKit/Safari), real-device, assistive-technology, and Lighthouse (3 cold mobile runs) verification for the Unicode counter.
- Confirm private vulnerability reporting configuration before any public launch.
- Begin Phase 1/2 next priority: JSON Formatter & Validator, shared layout/navigation, tool directory, and translatable strings extraction.

## Known Blockers

- None for documentation/code work.
- Note from `PROJECT_STATUS.md` (`d6400e3`): Playwright previously needed a fallback Chromium binary when browser download returned 403; verify Playwright setup before running `npm run e2e`.
- Offline reload is not yet supported (loaded counter supports offline edits only).

## Required Setup Commands

Requires Node.js 24 and npm:

```sh
git fetch origin
git checkout feature/local-text-tools
npm ci
```

## Commands to Start and Verify

```sh
npm run dev      # Start local Vite dev server
npm run lint     # ESLint on src, packages/text/src, tests
npm run check    # TypeScript type check (tsc --noEmit)
npm test         # Vitest unit tests (tests/text.test.ts)
npm run build    # Build @privy-tools/text and Vite production app
npm run e2e      # Playwright browser & accessibility tests
```

## Latest Verified Test and Build Results

- **From `d6400e3` (2026-12-21, recorded in `PROJECT_STATUS.md`)**: Clean `npm ci`, ESLint, `tsc`, 8 Vitest tests, production build, `npm audit` (0 known vulnerabilities), local `npm pack` consumer test, and 4 Playwright tests (including axe on example state, keyboard clear, clipboard success/denial, theme switch, 500,000-unit boundary, no post-ready network requests, offline edit, empty storage) passed on Node 24.24.0 / npm 11.21.3.
- **This session (2026-12-27)**: Documentation-only configuration checkpoint. Application tests, lint, type checks, and production build were **not** re-run because no source code or dependencies changed.

## Pending Approvals

- None currently blocking development.
- Explicit approval required before production deployment, npm publication, releases, license/visibility changes, or external communications.

## Exact Next Recommended Action

1. Read `AGENTS.md`, `PROJECT_STATUS.md`, and this `HANDOVER.md`.
2. Run `npm ci`, `npm run lint`, `npm run check`, `npm test`, and `npm run build` to re-verify `d6400e3` on the active environment.
3. Proceed with the remaining Unicode counter quality checks (cross-browser, profiling, Lighthouse) or plan/implement the JSON Formatter & Validator with shared navigation on an appropriate feature branch.
