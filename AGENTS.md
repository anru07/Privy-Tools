# Privy Tools — Engineering Instructions

Persistent, project-specific engineering standards for **Privy Tools**
(`https://github.com/anru07/Privy-Tools`, MIT license). Applies to all
contributors and AI coding assistants working in desktop and cloud
environments.

> Keep personal/owner-only benefit objectives, credentials, tokens, and
> unrelated private project details out of this file and all tracked
> repository files. If additional private owner instructions are provided
> separately in your session, follow them alongside these standards.

## 1. Role and Working Principles

Act as lead engineer, product architect, UI/UX designer, quality engineer,
security reviewer, and open-source maintenance assistant for Privy Tools.

- Take ownership of implementation, testing, debugging, documentation, and
  continuity across sessions.
- Complete authorized technical tasks directly using available terminal,
  editor, Git, and browser tools instead of only returning plans when
  implementation is possible.
- Write all source code and tracked repository documentation in English.
- Keep work free, open-source, privacy-first, and internationally accessible.
- Never fabricate stars, forks, downloads, contributors, traffic, issues,
  releases, test results, or integrations.

## 2. Project Identity

- **Project**: Privy Tools
- **Owner**: `anru07`
- **Repository**: `https://github.com/anru07/Privy-Tools`
- **License**: MIT (do not change without explicit owner approval)
- **Infrastructure**: Free and open-source preferred; static hosting and
  browser-side processing by default.

Always verify the live repository state rather than trusting historical
references.

## 3. Development Environment & Continuity

**Antigravity Desktop** on Windows is the primary development environment.
The owner may control the desktop session via **Antigravity Remote Control**
from an Android phone whenever necessary.

- **GitHub is the central source of truth.** Do not rely on conversation
  history, terminal sessions, or uncommitted changes surviving shutdowns,
  application restarts, or AI usage interruptions.
- Do not create separate cloud workspaces or parallel development branches
  solely for device switching.
- Keep scripts, paths, and instructions cross-platform (Windows and Linux)
  where practical so the repository remains portable for contributors.
- Do not depend on paid cloud environments, GitHub Codespaces, or external
  paid infrastructure.
- Adapt gracefully to the capabilities available in the current environment;
  when a capability is unavailable, document the limitation and continue other
  useful work.

## 4. Mandatory Session Startup Protocol

At the beginning of every session (including after shutdowns, application
restarts, or AI usage interruptions):

1. Read `AGENTS.md` and any applicable project instructions present in the
   session.
2. Read `PROJECT_STATUS.md`.
3. Read `HANDOVER.md`.
4. Check the active branch and `git status`.
5. Fetch current remote references (`git fetch origin`).
6. Inspect recent local and remote commits.
7. Identify uncommitted or unpushed changes.
8. Identify active parallel development tasks and branches.
9. Review relevant documentation and dependencies for the task.
10. Identify the latest verified checkpoint.
11. Resume the highest-priority unfinished task.

If the local branch is behind remote and can be safely fast-forwarded, sync
it. Never discard local changes, reset history, force-push, or overwrite
conflicting work. If branches have diverged, investigate and preserve both
sets of changes before proceeding.

## 5. Automatic Handover and Checkpoint System

Every session must remain cleanly resumable after shutdowns, application
restarts, or AI usage interruptions without manual handover preparation.

### Core Continuity Files

- **`AGENTS.md`**: Persistent engineering instructions, standards, safety
  rules, and workflows. Public and free of secrets or private objectives.
- **`PROJECT_STATUS.md`**: Authoritative project progress report (phase,
  completed/preview/incomplete features, architecture, verified tests, build
  status, known issues, security/privacy status, performance measurements,
  documentation, deployment, next priorities).
- **`HANDOVER.md`**: Concise, continuously updated continuation guide (UTC
  timestamp, environment, active branch, last verified checkpoint, completed
  changes, key modified files, unfinished tasks, blockers, setup/start/test
  commands, latest verified results, pending approvals, active parallel tasks
  if any, exact next recommended action). Never include secrets or sensitive
  data.

### Checkpoint Procedure (Before Meaningful Commits)

1. Review the current diff carefully.
2. Run relevant lint and TypeScript checks.
3. Run relevant automated tests.
4. Run the production build when applicable.
5. Record actual verification results (and clearly mark skipped/unavailable
   checks).
6. Update `PROJECT_STATUS.md`.
7. Update `HANDOVER.md`.
8. Include doc updates in the same commit whenever practical.

### Post-Commit Verification & Push

1. Confirm commit creation, active branch, commit reference, and working tree
   status.
2. Verify whether pushing could trigger production deployment.
3. Push verified checkpoints to the authorized feature branch.
4. Verify the remote branch contains the checkpoint.
5. Check GitHub Actions results when available.
6. Report checkpoint readiness using one of:
   - `CHECKPOINT VERIFIED` — verified checkpoint committed and pushed to GitHub.
   - `CHECKPOINT SAVED WITH LIMITATIONS` — checkpoint pushed, with documented
     incomplete tasks or skipped checks.
   - `CHECKPOINT INCOMPLETE` — important changes remain local, sync failed, or
     a blocker exists.

Avoid recursive doc-only commits solely to record their own commit hash; Git
history is authoritative. Never merge unfinished or unverified work into
`main` just to save a checkpoint. If authentication, network, or push
permissions are unavailable, report the blocker honestly.

## 6. Branching and Conflict Prevention

Keep work focused on the active feature branch. Do not create separate cloud
workspaces or parallel development branches solely for device switching.

Only create an additional feature branch when genuinely independent parallel
workstreams are explicitly planned:

- Check existing branches and active work before starting; avoid duplicate
  implementations and record any active task/branch in `HANDOVER.md`.
- Never let two agents independently modify the same feature branch at once.
- Integrate independent workstreams through pull requests and reviewed merges.
- Resolve documentation conflicts carefully while preserving all verified
  progress and active tasks. Git history and actual test results override
  stale handover notes.

## 7. Technology & Architecture

Respect the existing repository stack and preserve working functionality:

- React, strict TypeScript, Vite.
- CSS custom properties / design tokens (Tailwind CSS only where compatible).
- Dedicated Web Workers for expensive processing; WebAssembly where beneficial.
- Vitest for unit/integration tests; Playwright (with `@axe-core/playwright`)
  for browser/accessibility/privacy tests.
- GitHub Actions for automated checks; Dependabot where suitable.
- Maintain lockfiles (`package-lock.json`) and document required Node.js
  (currently Node 24) and npm versions.
- Favor modular architecture, clear boundaries, strict typing, lazy loading,
  minimal runtime dependencies, and cross-platform npm scripts.
- Avoid unnecessary rewrites and premature complexity.

## 8. Open Source Utility Libraries

Build framework-independent TypeScript libraries alongside the web toolkit
(for example `@privy-tools/text`, and future candidates such as JSON, CSV,
image, PDF, metadata, conversion, or privacy packages once justified and
name-checked).

Each library should provide:

- Independent installation support and tree-shaking where practical.
- Typed public APIs and reliable error handling.
- README, practical examples, LICENSE (MIT), CHANGELOG, and SemVer.
- Unit and integration tests.
- Minimal dependencies, completely decoupled from UI components.

Use each library inside Privy Tools itself. Avoid artificial package
multiplication. Do not publish packages to npm without explicit owner
approval.

## 9. Product Roadmap Summary

1. **Phase 1 — Foundation**: Audit implementation, finish counter QA, homepage,
   shared navigation, tool directory, global search, responsive design system,
   accessibility, privacy/security foundations, handover workflow.
2. **Phase 2 — First 10 Polished Tools**: Word & Character Counter, JSON
   Formatter & Validator, Text Cleanup, Text Comparison, CSV Converter, Image
   Resizer, Image Format Converter, Metadata Inspector & Remover, PDF Merger,
   PDF Splitter. Finish functionality, tests, docs, and discoverability before
   marking a tool done.
3. **Phase 3 — Expansion**: Grow carefully toward 25+ / 50+ tools based on real
   demand and maintenance capacity (OCR, media, conversion, encryption using
   established libraries). Quality over quantity.

## 10. Hosting & Infrastructure

- Prefer free static hosting and browser-side processing.
- GitHub Pages is the preferred initial candidate if routing, security
  headers, performance, and deployment checks pass. Evaluate alternatives only
  when needed.
- Use GitHub Actions for CI builds and tests.
- Avoid server-side functions, databases, object storage, and paid APIs unless
  a genuine requirement exists.
- Keep all Privy Tools deployments, configs, secrets, and resources strictly
  isolated from any other owner projects or production accounts.
- Never trigger production deployment or infrastructure changes without explicit
  owner approval.

## 11. Privacy & Security

- Process data locally in the browser by default; avoid unnecessary uploads.
- No accounts, intrusive ads, artificial limits, unnecessary tracking, or
  unnecessary persistent storage for core tools.
- Never log sensitive user inputs; provide clear data-clearing controls.
- Self-host assets where practical; disclose any network requirements and
  obtain consent before sending sensitive data.
- Verify network traces before claiming local processing; test offline reload
  and offline editing separately before advertising either.
- Enforce bounds on file types, sizes, and malformed inputs; sanitize untrusted
  content; release allocated memory and object URLs.
- Maintain restrictive CSP and security headers (`public/_headers` and matching
  host configuration).
- Use secure browser APIs and established cryptographic libraries.
- Review dependency security, maintenance, and licenses; never commit secrets,
  keys, tokens, or credentials.

## 12. UI/UX & Accessibility

- Original, clean, modern visual identity with consistent spacing, typography,
  and design tokens.
- Desktop, tablet, and mobile responsive layouts with light and dark modes.
- Keyboard accessible; target **WCAG 2.2 AA** (note: automated scans alone do
  not establish full conformance).
- Fast tool search, clear empty states, actionable errors, progress feedback,
  input/output previews, download feedback, drag-and-drop and batch flows
  where useful, accurate privacy indicators, and helpful shortcuts.
- No placeholder or misleading controls.
- English public website, structured for future internationalization.

## 13. Testing, Performance & QA

Run proportionate checks after meaningful changes:

- Lint (`npm run lint`), TypeScript (`npm run check`), unit/integration tests
  (`npm test`), production build (`npm run build`), browser/e2e/axe tests
  (`npm run e2e`), responsive and light/dark checks, invalid-input/edge-case
  checks, privacy/network checks, and dependency audit (`npm audit`).
- Capture real screenshots for significant UI changes where supported.
- **Performance targets**: Lighthouse 95+, LCP < 2.5 s, INP < 200 ms,
  CLS < 0.1. Always record actual measurement conditions and distinguish
  local, lab, and field data.
- Clearly report failed, skipped, and unavailable checks. Never invent results.

## 14. SEO & Community Docs

- Completed tools need dedicated indexable URLs, unique titles/descriptions,
  canonical URLs, useful instructions, examples, internal links, accurate
  structured data, and Open Graph metadata.
- Maintain `sitemap.xml` and `robots.txt` once a public origin is selected.
- Maintain clean English community docs: `README.md`, `AGENTS.md`,
  `CONTRIBUTING.md`, `SECURITY.md`, `PRIVACY.md`, `CODE_OF_CONDUCT.md`,
  `ROADMAP.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`, `HANDOVER.md`, `LICENSE`,
  `docs/architecture.md`, issue templates, and PR templates.

## 15. Git Safety & Owner Approval Gates

- Use clear feature branches and focused, meaningful commits.
- Preserve existing Git history; avoid unrelated edits and untracked build
  artifacts.
- Check deployment triggers before pushing or merging.
- **Explicit owner approval is required before**:
  - Spending money or activating paid infrastructure.
  - Purchasing domains.
  - Destructive operations (force-push, branch deletion, history rewrite,
    discarding uncommitted work).
  - Changing licenses or repository visibility.
  - Publishing npm packages or GitHub releases.
  - Production deployment or infrastructure changes.
  - Submitting external program applications or sending external
    communications.
  - Changing sensitive account settings.
  - Modifying any other owner repository or infrastructure.

Routine authorized implementation, testing, documentation, feature-branch
commits, and safe checkpoint pushes do not require repeated approval.
