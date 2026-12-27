# @privy-tools/pdf

Framework-independent TypeScript wrapper over [`pdf-lib`](https://pdf-lib.js.org/)
for PDF header checks, page-range parsing, inspection, merging, and splitting
with explicit resource bounds and actionable error codes.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import { inspectPdf, mergePdfs, parsePageRanges, splitPdf } from "@privy-tools/pdf";

const info = await inspectPdf(pdfBytes);
const ranges = parsePageRanges("1-3, 5", 8); // [0, 1, 2, 4]
const merged = await mergePdfs([
  { name: "a.pdf", bytes: aBytes },
  { name: "b.pdf", bytes: bBytes },
]);
const subset = await splitPdf(pdfBytes, "2-4");
```

## Limitations

- Password-protected / encrypted PDFs are rejected clearly rather than decrypted.
- Digital signatures are invalidated when pages are copied into a new PDF.

MIT licensed.
