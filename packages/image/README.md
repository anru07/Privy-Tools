# @privy-tools/image

Zero-dependency, framework-independent TypeScript utilities for safe image
format sniffing (magic bytes), dimension/size bounds, aspect-ratio resize math,
and output naming.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import {
  computeResizeDimensions,
  detectImageFormat,
  formatBytes,
  makeOutputFilename,
} from "@privy-tools/image";

const next = computeResizeDimensions(
  { width: 2400, height: 1600 },
  { width: 1200, lockAspectRatio: true },
);
// { width: 1200, height: 800, upscaled: false, clamped: false }

const format = detectImageFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
// "image/png"

const name = makeOutputFilename("photo.jpg", "image/webp", "converted");
// "photo-converted.webp"
formatBytes(153600); // "150.0 KB"
```

## API

- `detectImageFormat(bytes)` — sniffs PNG, JPEG, and WebP magic bytes.
- `validateImageCandidate(fileInfo, options?)` — checks MIME/extension and max byte limits (default 25 MB).
- `computeResizeDimensions(source, target)` — computes bounded integer dimensions respecting aspect ratio, upscale prevention, and max side/pixel guards.
- `makeOutputFilename(originalName, mimeType, suffix)` — builds a safe download filename.
- `formatBytes(bytes)` — formats byte counts cleanly (`B`, `KB`, `MB`).

MIT licensed.
