# Changelog

## 0.2.0 — 2026-12-27

- Add `cleanupText` with composable line-ending normalization, per-line trimming,
  space collapsing, blank-line collapsing/removal, duplicate removal,
  deterministic sorting, outer trimming, and summary stats.
- Add `diffLines` bounded LCS line-by-line comparator with prefix/suffix
  trimming, `ignoreCase` / `ignoreWhitespace` options, and unified diff output.

## 0.1.0 — 2026-12-21

- Initial `countText` Unicode grapheme, word, line, code-point, and UTF-8 byte counter.
