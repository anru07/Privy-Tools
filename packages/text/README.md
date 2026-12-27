# @privy-tools/text

Zero-dependency, framework-independent TypeScript utilities for Unicode text
counting, cleanup, and bounded line-by-line comparison.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import { cleanupText, countText, diffLines } from "@privy-tools/text";

const stats = countText("Hello, world! 👍🏽");
// { words: 2, characters: 15, codePoints: 16, bytes: 22, lines: 1, nonSpace: 13 }

const cleaned = cleanupText("  alpha  \r\n\r\n\r\nalpha\n  beta  ", {
  trimLines: true,
  collapseBlankLines: true,
  deduplicateLines: true,
});
// cleaned.output -> "alpha\n\nbeta"

const diff = diffLines("alpha\nbeta", "alpha\ngamma\nbeta");
// diff.ok -> true, diff.stats -> { added: 1, removed: 0, unchanged: 2, totalLines: 3 }
```

## API

- `countText(input, locale = "en")` — counts words, extended grapheme clusters,
  non-whitespace characters, lines, UTF-8 bytes, and Unicode code points.
- `cleanupText(input, options?)` — returns `{ output, stats }` with
  configurable normalization, trimming, space collapsing, blank-line handling,
  deduplication, and sorting.
- `diffLines(original, modified, options?)` — returns `{ ok: true, lines, stats, unified }`
  or `{ ok: false, error }` with `maxLines` (default `5000`) and DP matrix
  bounds.

MIT licensed.
