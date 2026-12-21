# @privy-tools/text

MIT, ESM, no runtime dependencies. Requires Intl.Segmenter and TextEncoder.
Build from the repository root with `npm ci && npm run build`, then run
`npm pack ./packages/text`. Install the resulting .tgz in another project with npm.
The package is private to prevent accidental registry publication.

```ts
import { countText, type TextStats } from '@privy-tools/text'
const result: TextStats = countText('Hello 👍🏽', 'en')
// words 1, characters 7, nonSpace 6, codePoints 8, bytes 14, lines 1
```

The optional locale defaults to English. Words use isWordLike. Characters are
extended grapheme clusters. nonSpace excludes all-whitespace clusters. Empty
input has zero lines. CRLF counts as one break. Passing a non-string throws
TypeError. Invalid locale tags can throw RangeError. Unicode data varies by
runtime. No normalization, DOM, persistence or network access. Bound inputs
and call in a worker for long strings.
