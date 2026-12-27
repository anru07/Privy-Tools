# Changelog

## 0.1.0 — 2026-12-27

- Initial strict RFC 8259 JSON parser, validator, formatter, and minifier.
- Lossless raw number preservation (arbitrary-precision integers, high-precision decimals, exponents, and `-0`).
- Exact 1-based line, column, offset, and excerpt error reporting with configurable depth and size limits.
- Duplicate object key warnings and optional deterministic key sorting.
- Summary statistics including UTF-8 bytes, max depth, node counts, and precision-risk number count.
