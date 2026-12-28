export interface ZipSafetyResult {
  ok: boolean;
  entryCount: number;
  uncompressedBytes: number;
  reason?: string;
}

const MAX_ZIP_ENTRIES = 2_000;
const MAX_ZIP_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_COMPRESSION_RATIO = 120;

/**
 * Inspects the ZIP central directory of OOXML files (.docx / .xlsx) BEFORE
 * handing bytes to decompression libraries, defending against ZIP bombs.
 */
export function inspectZipSafety(
  bytes: Uint8Array,
  options: {
    maxEntries?: number;
    maxUncompressedBytes?: number;
    maxRatio?: number;
  } = {},
): ZipSafetyResult {
  const maxEntries = options.maxEntries ?? MAX_ZIP_ENTRIES;
  const maxUncompressed = options.maxUncompressedBytes ?? MAX_ZIP_UNCOMPRESSED_BYTES;
  const maxRatio = options.maxRatio ?? MAX_COMPRESSION_RATIO;

  if (bytes.byteLength < 22) {
    return {
      ok: false,
      entryCount: 0,
      uncompressedBytes: 0,
      reason: "File is too small to be a valid Office (.docx / .xlsx) archive.",
    };
  }
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    return {
      ok: false,
      entryCount: 0,
      uncompressedBytes: 0,
      reason: "Invalid archive signature. Only valid OOXML (.docx / .xlsx) files are supported.",
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Search backwards up to 65 KB for End of Central Directory (0x06054b50)
  const searchStart = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let i = bytes.byteLength - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    return {
      ok: false,
      entryCount: 0,
      uncompressedBytes: 0,
      reason: "Archive directory missing or corrupted.",
    };
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (entryCount > maxEntries) {
    return {
      ok: false,
      entryCount,
      uncompressedBytes: 0,
      reason: `Archive contains too many internal files (${entryCount} > ${maxEntries} safety limit).`,
    };
  }

  let offset = cdOffset;
  let totalUncompressed = 0;
  let seen = 0;
  while (seen < entryCount && offset + 46 <= bytes.byteLength) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    if (uncompressedSize === 0xffffffff) {
      return {
        ok: false,
        entryCount,
        uncompressedBytes: totalUncompressed,
        reason: "ZIP64 archives exceeding browser safety limits are blocked.",
      };
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > maxUncompressed) {
      return {
        ok: false,
        entryCount,
        uncompressedBytes: totalUncompressed,
        reason: `Decompressed archive exceeds the ${Math.round(maxUncompressed / (1024 * 1024))} MB browser safety limit.`,
      };
    }
    offset += 46 + nameLen + extraLen + commentLen;
    seen++;
  }

  const compressedTotal = Math.max(1, bytes.byteLength);
  if (totalUncompressed > 2 * 1024 * 1024 && totalUncompressed / compressedTotal > maxRatio) {
    return {
      ok: false,
      entryCount,
      uncompressedBytes: totalUncompressed,
      reason: "Suspicious compression ratio detected (potential ZIP bomb blocked).",
    };
  }

  return { ok: true, entryCount, uncompressedBytes: totalUncompressed };
}
