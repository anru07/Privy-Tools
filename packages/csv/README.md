# @privy-tools/csv

Zero-dependency, framework-independent TypeScript library for RFC 4180 CSV
parsing, CSV ↔ JSON conversion, and spreadsheet formula-injection detection.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import { csvToJson, jsonRowsToCsv, parseCsv } from "@privy-tools/csv";

const csv = 'name,note\n"Alice","hello, world"\n"Bob","=SUM(A1:A2)"';
const parsed = parseCsv(csv);
if (parsed.ok) {
  console.log(parsed.stats.formulaRisks); // 1
}

const json = csvToJson(csv, { indent: 2 });
const safeCsv = jsonRowsToCsv(
  [{ name: "Bob", note: "=SUM(A1:A2)" }],
  { neutralizeFormulas: true },
);
// safeCsv.output -> "name,note\nBob,'=SUM(A1:A2)"
```

## API

- `parseCsv(input, options?)` — parses RFC 4180 CSV into `rows: string[][]` with
  `stats` and `warnings` (formula risk, ragged rows, BOM stripped).
- `csvToJson(input, options?)` — converts CSV to formatted JSON while preserving
  all cells as strings (preventing leading-zero or large-ID loss).
- `jsonRowsToCsv(rows, options?)` — serializes an array of objects or arrays to
  RFC 4180 CSV with optional `neutralizeFormulas`.
- `isFormulaRisk(value)` — checks whether a cell value starts with a risky
  spreadsheet formula prefix (`=`, `+`, `-`, `@`, `\t`, `\r`), excluding plain
  numeric literals like `-42`.

MIT licensed.
