# Changelog

## 0.1.0 — 2026-12-27

- Initial zero-dependency RFC 4180 CSV parser and serializer.
- Quoted fields, embedded newlines, escaped double quotes (`""`), delimiter selection, and BOM stripping warning.
- Lossless string-preserving CSV ↔ JSON conversion with duplicate-header disambiguation and ragged-row warnings.
- Spreadsheet formula-injection detection (`=`, `+`, `-`, `@`, `\t`, `\r`) and optional `neutralizeFormulas` export escaping.
