# @privy-tools/json

Zero-dependency, framework-independent TypeScript library for strict RFC 8259
JSON validation, formatting, and minifying with **lossless number precision**
and **exact error locations**. Never uses `eval` or `new Function`.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import { formatJson, minifyJson, validateJson } from "@privy-tools/json";

const raw = '{"id":90071992547409931234567890,"ratio":1.2300,"ok":true}';
const formatted = formatJson(raw, { indent: 2, sortKeys: true });

if (formatted.ok) {
  console.log(formatted.output);
  // Preserves exact number lexemes: 90071992547409931234567890 and 1.2300
  console.log(formatted.stats.largeNumbers); // 1
}

const check = validateJson('{\n  "a": 1,\n}');
if (!check.ok) {
  console.log(check.error.line, check.error.column, check.error.message);
}

const compact = minifyJson(raw);
```

## API

- `parseJson(input, options?)` — returns `{ ok: true, value, stats, warnings }`
  or `{ ok: false, error }`.
- `validateJson(input, options?)` — returns `{ ok: true, stats, warnings }` or
  `{ ok: false, error }`.
- `formatJson(input, options?)` — formats valid JSON with `indent` (`0..8` or
  `"\t"`, default `2`), optional `sortKeys` (`false`), and optional
  `trailingNewline` (`false`).
- `minifyJson(input, options?)` — removes insignificant whitespace while
  preserving exact string escapes and number lexemes.

## Options & Resource Bounds

- `maxLength` (default `2_000_000` UTF-16 code units)
- `maxDepth` (default `256` nested containers)

## Build

```sh
npm run build
```

MIT licensed.
