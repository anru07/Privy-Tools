# @privy-tools/metadata

Zero-dependency, framework-independent TypeScript library for inspecting and
losslessly stripping metadata segments/chunks from **JPEG**, **PNG**, and
**WebP** images without re-encoding pixels.

> Provisional package name. Kept private until publication is approved.

## Example

```ts
import { inspectMetadata, stripMetadata } from "@privy-tools/metadata";

const info = inspectMetadata(bytes);
if (info.ok) {
  console.log(info.format, info.entries, info.hasGps);
}

const stripped = stripMetadata(bytes, { keepColorProfile: true });
if (stripped.ok) {
  console.log("Removed bytes:", stripped.removedBytes);
  // stripped.bytes contains the cleaned image
}
```

## API

- `inspectMetadata(bytes)` — inspects JPEG, PNG, or WebP binary headers and
  returns `{ ok: true, format, entries, hasGps, totalMetadataBytes }` or
  `{ ok: false, error }`.
- `stripMetadata(bytes, options?)` — losslessly removes metadata chunks
  (`keepColorProfile` defaults to `true`) and returns the cleaned `Uint8Array`
  plus removed/remaining counts.

MIT licensed.
