export type ImageContainerFormat = "jpeg" | "png" | "webp";

export interface MetadataEntry {
  kind: string;
  label: string;
  bytes: number;
  offset: number;
  removable: boolean;
  isColorProfile: boolean;
  detail?: string;
}

export interface StripOptions {
  /** Keep ICC color profile chunks when stripping. Default: true. */
  keepColorProfile?: boolean;
}

export type MetadataInspectionResult =
  | {
      ok: true;
      format: ImageContainerFormat;
      entries: MetadataEntry[];
      hasGps: boolean;
      totalMetadataBytes: number;
    }
  | { ok: false; error: string };

export type StripMetadataResult =
  | {
      ok: true;
      format: ImageContainerFormat;
      bytes: Uint8Array;
      removedCount: number;
      removedBytes: number;
      remainingEntries: MetadataEntry[];
    }
  | { ok: false; error: string };

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_METADATA_INPUT_BYTES = 50 * 1024 * 1024;
const ASCII_DECODER = new TextDecoder("latin1");
const UTF8_DECODER = new TextDecoder("utf-8", { fatal: false });

function readUint16BE(b: Uint8Array, off: number): number {
  return (b[off] << 8) | b[off + 1];
}

function readUint16LE(b: Uint8Array, off: number): number {
  return b[off] | (b[off + 1] << 8);
}

function readUint32BE(b: Uint8Array, off: number): number {
  return (
    ((b[off] << 24) >>> 0) + (b[off + 1] << 16) + (b[off + 2] << 8) + b[off + 3]
  );
}

function readUint32LE(b: Uint8Array, off: number): number {
  return (
    b[off] + (b[off + 1] << 8) + (b[off + 2] << 16) + ((b[off + 3] << 24) >>> 0)
  );
}

function writeUint32LE(b: Uint8Array, off: number, val: number): void {
  b[off] = val & 0xff;
  b[off + 1] = (val >>> 8) & 0xff;
  b[off + 2] = (val >>> 16) & 0xff;
  b[off + 3] = (val >>> 24) & 0xff;
}

function ascii(b: Uint8Array, start: number, end: number): string {
  return ASCII_DECODER.decode(b.subarray(start, Math.min(end, b.length)));
}

function sanitizePreview(text: string): string {
  return text.replace(/[^\x20-\x7e]+/g, " ").trim().slice(0, 120);
}

function detectFormat(bytes: Uint8Array): ImageContainerFormat | null {
  if (
    bytes.length >= 8 &&
    PNG_SIG.every((val, idx) => bytes[idx] === val)
  ) {
    return "png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

/** Checks whether a TIFF header payload inside an Exif segment references GPS IFD tag 0x8825. */
function detectExifGps(tiff: Uint8Array): boolean {
  if (tiff.length < 8) return false;
  const order = ascii(tiff, 0, 2);
  const le = order === "II";
  if (!le && order !== "MM") return false;
  const read16 = (o: number) => (le ? readUint16LE(tiff, o) : readUint16BE(tiff, o));
  const read32 = (o: number) => (le ? readUint32LE(tiff, o) : readUint32BE(tiff, o));
  if (read16(2) !== 42) return false;
  const ifd0 = read32(4);
  if (ifd0 + 2 > tiff.length) return false;
  const count = read16(ifd0);
  if (count > 512) return false;
  for (let i = 0; i < count; i++) {
    const entry = ifd0 + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    if (read16(entry) === 0x8825) return true;
  }
  return false;
}

function parseJpeg(
  bytes: Uint8Array,
  strip: boolean,
  keepColorProfile: boolean,
): {
  ok: true;
  entries: MetadataEntry[];
  hasGps: boolean;
  kept: Uint8Array[];
  removedCount: number;
  removedBytes: number;
} | { ok: false; error: string } {
  const entries: MetadataEntry[] = [];
  const kept: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI
  let hasGps = false;
  let removedCount = 0;
  let removedBytes = 0;
  let pos = 2;

  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) {
      return { ok: false, error: "Malformed JPEG segment marker." };
    }
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;
    const marker = bytes[pos++];
    const segStart = pos - 2;

    // EOI or SOS (entropy-coded image data continues until EOI)
    if (marker === 0xd9) {
      kept.push(bytes.subarray(segStart, pos));
      break;
    }
    if (marker === 0xda) {
      kept.push(bytes.subarray(segStart));
      break;
    }
    // Standalone markers (TEM, RST0-RST7)
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(bytes.subarray(segStart, pos));
      continue;
    }

    if (pos + 2 > bytes.length) {
      return { ok: false, error: "Truncated JPEG segment length." };
    }
    const segLen = readUint16BE(bytes, pos);
    if (segLen < 2 || pos + segLen > bytes.length) {
      return { ok: false, error: "Invalid JPEG segment length." };
    }
    const payloadStart = pos + 2;
    const segEnd = pos + segLen;
    const payload = bytes.subarray(payloadStart, segEnd);
    const fullSeg = bytes.subarray(segStart, segEnd);

    let entry: MetadataEntry | null = null;
    if (marker === 0xe1) {
      const head = ascii(payload, 0, 29);
      if (head.startsWith("Exif\0\0")) {
        const gps = detectExifGps(payload.subarray(6));
        if (gps) hasGps = true;
        entry = {
          kind: "APP1/Exif",
          label: gps ? "Exif metadata (contains GPS pointer)" : "Exif metadata",
          bytes: fullSeg.length,
          offset: segStart,
          removable: true,
          isColorProfile: false,
        };
      } else if (head.startsWith("http://ns.adobe.com/xap/1.0/")) {
        entry = {
          kind: "APP1/XMP",
          label: "XMP metadata",
          bytes: fullSeg.length,
          offset: segStart,
          removable: true,
          isColorProfile: false,
        };
      } else {
        entry = {
          kind: "APP1",
          label: "Application metadata (APP1)",
          bytes: fullSeg.length,
          offset: segStart,
          removable: true,
          isColorProfile: false,
        };
      }
    } else if (marker === 0xe2 && ascii(payload, 0, 12).startsWith("ICC_PROFILE")) {
      entry = {
        kind: "APP2/ICC",
        label: "ICC color profile",
        bytes: fullSeg.length,
        offset: segStart,
        removable: true,
        isColorProfile: true,
      };
    } else if (marker === 0xed) {
      entry = {
        kind: "APP13/IPTC",
        label: "Photoshop / IPTC metadata",
        bytes: fullSeg.length,
        offset: segStart,
        removable: true,
        isColorProfile: false,
      };
    } else if (marker === 0xfe) {
      entry = {
        kind: "COM",
        label: "JPEG comment",
        bytes: fullSeg.length,
        offset: segStart,
        removable: true,
        isColorProfile: false,
        detail: sanitizePreview(UTF8_DECODER.decode(payload)),
      };
    } else if (marker >= 0xe2 && marker <= 0xef && marker !== 0xee) {
      // Preserve APP0 (JFIF) and APP14 (Adobe color transform).
      entry = {
        kind: `APP${marker - 0xe0}`,
        label: `Application metadata (APP${marker - 0xe0})`,
        bytes: fullSeg.length,
        offset: segStart,
        removable: true,
        isColorProfile: false,
      };
    }

    if (entry) {
      entries.push(entry);
      const shouldDrop =
        strip && entry.removable && (!entry.isColorProfile || !keepColorProfile);
      if (shouldDrop) {
        removedCount++;
        removedBytes += fullSeg.length;
      } else {
        kept.push(fullSeg);
      }
    } else {
      kept.push(fullSeg);
    }

    pos = segEnd;
  }

  return { ok: true, entries, hasGps, kept, removedCount, removedBytes };
}

function parsePng(
  bytes: Uint8Array,
  strip: boolean,
  keepColorProfile: boolean,
): {
  ok: true;
  entries: MetadataEntry[];
  hasGps: boolean;
  kept: Uint8Array[];
  removedCount: number;
  removedBytes: number;
} | { ok: false; error: string } {
  const entries: MetadataEntry[] = [];
  const kept: Uint8Array[] = [bytes.subarray(0, 8)];
  let hasGps = false;
  let removedCount = 0;
  let removedBytes = 0;
  let seenIend = false;
  let pos = 8;

  while (pos + 12 <= bytes.length) {
    const length = readUint32BE(bytes, pos);
    const type = ascii(bytes, pos + 4, pos + 8);
    const chunkEnd = pos + 12 + length;
    if (chunkEnd > bytes.length) {
      return { ok: false, error: `Truncated PNG chunk "${type}".` };
    }
    const payload = bytes.subarray(pos + 8, pos + 8 + length);
    const fullChunk = bytes.subarray(pos, chunkEnd);

    let entry: MetadataEntry | null = null;
    if (type === "eXIf") {
      if (detectExifGps(payload)) hasGps = true;
      entry = {
        kind: "eXIf",
        label: hasGps ? "Exif metadata (contains GPS pointer)" : "Exif metadata",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
      };
    } else if (type === "tEXt") {
      const nul = payload.indexOf(0);
      const preview =
        nul >= 0
          ? `${sanitizePreview(ascii(payload, 0, nul))}: ${sanitizePreview(UTF8_DECODER.decode(payload.subarray(nul + 1)))}`
          : sanitizePreview(UTF8_DECODER.decode(payload));
      entry = {
        kind: "tEXt",
        label: "Text metadata (tEXt)",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
        detail: preview,
      };
    } else if (type === "zTXt" || type === "iTXt") {
      const nul = payload.indexOf(0);
      const key = nul >= 0 ? sanitizePreview(ascii(payload, 0, nul)) : "";
      entry = {
        kind: type,
        label: type === "zTXt" ? "Compressed text (zTXt)" : "International text (iTXt)",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
        detail: key || undefined,
      };
    } else if (type === "tIME") {
      entry = {
        kind: "tIME",
        label: "Last modification timestamp",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
      };
    } else if (type === "pHYs") {
      entry = {
        kind: "pHYs",
        label: "Physical pixel dimensions (DPI)",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
      };
    } else if (type === "iCCP") {
      entry = {
        kind: "iCCP",
        label: "ICC color profile",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: true,
      };
    }

    if (entry) {
      entries.push(entry);
      const shouldDrop =
        strip && entry.removable && (!entry.isColorProfile || !keepColorProfile);
      if (shouldDrop) {
        removedCount++;
        removedBytes += fullChunk.length;
      } else {
        kept.push(fullChunk);
      }
    } else {
      kept.push(fullChunk);
    }

    pos = chunkEnd;
    if (type === "IEND") {
      seenIend = true;
      break;
    }
  }

  if (!seenIend) {
    return {
      ok: false,
      error: "Truncated or malformed PNG file (missing IEND chunk).",
    };
  }

  return { ok: true, entries, hasGps, kept, removedCount, removedBytes };
}

function parseWebp(
  bytes: Uint8Array,
  strip: boolean,
  keepColorProfile: boolean,
): {
  ok: true;
  entries: MetadataEntry[];
  hasGps: boolean;
  output: Uint8Array;
  removedCount: number;
  removedBytes: number;
} | { ok: false; error: string } {
  const entries: MetadataEntry[] = [];
  const kept: Uint8Array[] = [];
  let hasGps = false;
  let removedCount = 0;
  let removedBytes = 0;
  let vp8xChunkIndex = -1;
  let droppedExif = false;
  let droppedXmp = false;
  let droppedIcc = false;

  let pos = 12;
  while (pos + 8 <= bytes.length) {
    const fourCC = ascii(bytes, pos, pos + 4);
    const size = readUint32LE(bytes, pos + 4);
    const paddedSize = size + (size & 1);
    const chunkEnd = pos + 8 + paddedSize;
    if (chunkEnd > bytes.length) {
      return { ok: false, error: `Truncated WebP chunk "${fourCC}".` };
    }
    const payload = bytes.subarray(pos + 8, pos + 8 + size);
    const fullChunk = bytes.subarray(pos, chunkEnd);

    let entry: MetadataEntry | null = null;
    if (fourCC === "EXIF") {
      if (detectExifGps(payload)) hasGps = true;
      entry = {
        kind: "EXIF",
        label: hasGps ? "Exif metadata (contains GPS pointer)" : "Exif metadata",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
      };
    } else if (fourCC === "XMP ") {
      entry = {
        kind: "XMP",
        label: "XMP metadata",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: false,
      };
    } else if (fourCC === "ICCP") {
      entry = {
        kind: "ICCP",
        label: "ICC color profile",
        bytes: fullChunk.length,
        offset: pos,
        removable: true,
        isColorProfile: true,
      };
    }

    if (entry) {
      entries.push(entry);
      const shouldDrop =
        strip && entry.removable && (!entry.isColorProfile || !keepColorProfile);
      if (shouldDrop) {
        removedCount++;
        removedBytes += fullChunk.length;
        if (fourCC === "EXIF") droppedExif = true;
        if (fourCC === "XMP ") droppedXmp = true;
        if (fourCC === "ICCP") droppedIcc = true;
      } else {
        kept.push(fullChunk);
      }
    } else {
      if (fourCC === "VP8X") {
        vp8xChunkIndex = kept.length;
        kept.push(fullChunk.slice()); // clone so flag updates never mutate caller input
      } else {
        kept.push(fullChunk);
      }
    }
    pos = chunkEnd;
  }

  if (vp8xChunkIndex >= 0 && kept[vp8xChunkIndex].length >= 9) {
    let flags = kept[vp8xChunkIndex][8];
    if (droppedExif) flags &= ~0x08;
    if (droppedXmp) flags &= ~0x04;
    if (droppedIcc) flags &= ~0x20;
    kept[vp8xChunkIndex][8] = flags;
  }

  if (!strip) {
    return { ok: true, entries, hasGps, output: bytes, removedCount: 0, removedBytes: 0 };
  }

  const header = new Uint8Array(12);
  header.set(bytes.subarray(0, 4), 0); // "RIFF"
  header.set(bytes.subarray(8, 12), 8); // "WEBP"
  const body = concatChunks(kept);
  writeUint32LE(header, 4, 4 + body.length);
  return {
    ok: true,
    entries,
    hasGps,
    output: concatChunks([header, body]),
    removedCount,
    removedBytes,
  };
}

/** Inspects binary metadata chunks inside JPEG, PNG, and WebP files. */
export function inspectMetadata(bytes: Uint8Array): MetadataInspectionResult {
  if (!(bytes instanceof Uint8Array)) {
    return { ok: false, error: "Expected a Uint8Array." };
  }
  if (bytes.length > MAX_METADATA_INPUT_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 50 MB metadata inspection limit.",
    };
  }
  const format = detectFormat(bytes);
  if (!format) {
    return {
      ok: false,
      error: "Unsupported or invalid file format. Choose a PNG, JPEG, or WebP image.",
    };
  }
  const parsed =
    format === "jpeg"
      ? parseJpeg(bytes, false, true)
      : format === "png"
        ? parsePng(bytes, false, true)
        : parseWebp(bytes, false, true);
  if (!parsed.ok) return parsed;
  const totalMetadataBytes = parsed.entries.reduce((sum, e) => sum + e.bytes, 0);
  return {
    ok: true,
    format,
    entries: parsed.entries,
    hasGps: parsed.hasGps,
    totalMetadataBytes,
  };
}

/** Losslessly strips metadata chunks from JPEG, PNG, and WebP files without re-encoding pixels. */
export function stripMetadata(
  bytes: Uint8Array,
  options: StripOptions = {},
): StripMetadataResult {
  if (!(bytes instanceof Uint8Array)) {
    return { ok: false, error: "Expected a Uint8Array." };
  }
  if (bytes.length > MAX_METADATA_INPUT_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 50 MB metadata stripping limit.",
    };
  }
  const keepColorProfile = options.keepColorProfile ?? true;
  const format = detectFormat(bytes);
  if (!format) {
    return {
      ok: false,
      error: "Unsupported or invalid file format. Choose a PNG, JPEG, or WebP image.",
    };
  }

  let output: Uint8Array;
  let removedCount: number;
  let removedBytes: number;

  if (format === "jpeg") {
    const res = parseJpeg(bytes, true, keepColorProfile);
    if (!res.ok) return res;
    output = concatChunks(res.kept);
    removedCount = res.removedCount;
    removedBytes = res.removedBytes;
  } else if (format === "png") {
    const res = parsePng(bytes, true, keepColorProfile);
    if (!res.ok) return res;
    output = concatChunks(res.kept);
    removedCount = res.removedCount;
    removedBytes = res.removedBytes;
  } else {
    const res = parseWebp(bytes, true, keepColorProfile);
    if (!res.ok) return res;
    output = res.output;
    removedCount = res.removedCount;
    removedBytes = res.removedBytes;
  }

  const recheck = inspectMetadata(output);
  return {
    ok: true,
    format,
    bytes: output,
    removedCount,
    removedBytes,
    remainingEntries: recheck.ok ? recheck.entries : [],
  };
}
