import { describe, expect, it } from "vitest";
import { inspectMetadata, stripMetadata } from "../packages/metadata/src";

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  // Zero CRC is sufficient for structural header/chunk tests.
  return out;
}

function makePngWithMetadata(): Uint8Array {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = makePngChunk("IHDR", new Uint8Array(13));
  const text = makePngChunk(
    "tEXt",
    new TextEncoder().encode("Author\0Secret Camera User"),
  );
  const iccp = makePngChunk("iCCP", new Uint8Array([0x69, 0x63, 0x63, 0x00, 0x00]));
  const idat = makePngChunk("IDAT", new Uint8Array([1, 2, 3, 4]));
  const iend = makePngChunk("IEND", new Uint8Array(0));
  const out = new Uint8Array(
    sig.length + ihdr.length + text.length + iccp.length + idat.length + iend.length,
  );
  let p = 0;
  for (const part of [sig, ihdr, text, iccp, idat, iend]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

function makeJpegWithExifAndComment(): Uint8Array {
  const soi = [0xff, 0xd8];
  // Minimal APP1 Exif header with TIFF LE IFD0 containing GPS pointer tag 0x8825
  const exifPayload = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
    0x49, 0x49, // "II" little-endian
    0x2a, 0x00, // 42
    0x08, 0x00, 0x00, 0x00, // IFD0 offset = 8
    0x01, 0x00, // 1 entry
    0x25, 0x88, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, // GPS tag 0x8825
  ];
  const app1Len = exifPayload.length + 2;
  const app1 = [0xff, 0xe1, (app1Len >> 8) & 0xff, app1Len & 0xff, ...exifPayload];
  const comment = Array.from(new TextEncoder().encode("shot on demo"));
  const comLen = comment.length + 2;
  const com = [0xff, 0xfe, (comLen >> 8) & 0xff, comLen & 0xff, ...comment];
  const sos = [0xff, 0xda, 0x00, 0x03, 0x00, 0xaa, 0xbb, 0xff, 0xd9];
  return new Uint8Array([...soi, ...app1, ...com, ...sos]);
}

function makeWebpWithExif(): Uint8Array {
  const vp8xPayload = new Uint8Array(10);
  vp8xPayload[0] = 0x08 | 0x04; // EXIF + XMP flags
  const exifPayload = new Uint8Array([1, 2, 3, 4]);
  const xmpPayload = new Uint8Array([5, 6, 7]); // odd length -> padded
  const total = 12 + (8 + 10) + (8 + 4) + (8 + 4);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  out.set(new TextEncoder().encode("RIFF"), 0);
  view.setUint32(4, total - 8, true);
  out.set(new TextEncoder().encode("WEBP"), 8);
  let p = 12;
  out.set(new TextEncoder().encode("VP8X"), p);
  view.setUint32(p + 4, 10, true);
  out.set(vp8xPayload, p + 8);
  p += 18;
  out.set(new TextEncoder().encode("EXIF"), p);
  view.setUint32(p + 4, 4, true);
  out.set(exifPayload, p + 8);
  p += 12;
  out.set(new TextEncoder().encode("XMP "), p);
  view.setUint32(p + 4, 3, true);
  out.set(xmpPayload, p + 8);
  return out;
}

describe("@privy-tools/metadata", () => {
  it("inspects and losslessly strips JPEG Exif (with GPS pointer) and comments", () => {
    const jpg = makeJpegWithExifAndComment();
    const info = inspectMetadata(jpg);
    expect(info.ok).toBe(true);
    if (!info.ok) return;
    expect(info.format).toBe("jpeg");
    expect(info.hasGps).toBe(true);
    expect(info.entries.map((e) => e.kind)).toEqual(["APP1/Exif", "COM"]);

    const stripped = stripMetadata(jpg);
    expect(stripped.ok).toBe(true);
    if (!stripped.ok) return;
    expect(stripped.removedCount).toBe(2);
    expect(stripped.remainingEntries).toEqual([]);
    expect(stripped.bytes.length).toBeLessThan(jpg.length);
  });

  it("inspects and strips PNG text chunks while keeping ICC profile by default", () => {
    const png = makePngWithMetadata();
    const info = inspectMetadata(png);
    expect(info.ok).toBe(true);
    if (!info.ok) return;
    expect(info.format).toBe("png");
    expect(info.entries.map((e) => e.kind)).toEqual(["tEXt", "iCCP"]);
    expect(info.entries[0].detail).toContain("Author: Secret Camera User");

    const keepIcc = stripMetadata(png, { keepColorProfile: true });
    expect(keepIcc.ok).toBe(true);
    if (!keepIcc.ok) return;
    expect(keepIcc.removedCount).toBe(1);
    expect(keepIcc.remainingEntries.map((e) => e.kind)).toEqual(["iCCP"]);

    const stripAll = stripMetadata(png, { keepColorProfile: false });
    expect(stripAll.ok).toBe(true);
    if (!stripAll.ok) return;
    expect(stripAll.removedCount).toBe(2);
    expect(stripAll.remainingEntries).toEqual([]);
  });

  it("strips WebP EXIF/XMP chunks, clears VP8X flags, and updates RIFF length", () => {
    const webp = makeWebpWithExif();
    const info = inspectMetadata(webp);
    expect(info.ok).toBe(true);
    if (!info.ok) return;
    expect(info.format).toBe("webp");
    expect(info.entries.map((e) => e.kind)).toEqual(["EXIF", "XMP"]);

    const stripped = stripMetadata(webp);
    expect(stripped.ok).toBe(true);
    if (!stripped.ok) return;
    expect(stripped.removedCount).toBe(2);
    expect(stripped.remainingEntries).toEqual([]);
    const riffSize = new DataView(stripped.bytes.buffer).getUint32(4, true);
    expect(riffSize).toBe(stripped.bytes.length - 8);
    expect(stripped.bytes[20] & (0x08 | 0x04)).toBe(0);
  });

  it("rejects unsupported binary data cleanly", () => {
    const res = inspectMetadata(new Uint8Array([1, 2, 3, 4]));
    expect(res.ok).toBe(false);
  });

  it("handles truncated JPEG, PNG, and WebP containers without throwing", () => {
    // Truncated JPEG segment length
    expect(
      inspectMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x50])).ok,
    ).toBe(false);
    // Truncated PNG chunk length
    expect(
      inspectMetadata(
        new Uint8Array([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
          0x00, 0x00, 0x10, 0x00, 0x74, 0x45, 0x58, 0x74,
        ]),
      ).ok,
    ).toBe(false);
    // Truncated WebP chunk length
    expect(
      inspectMetadata(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0xff, 0x00, 0x00, 0x00,
          0x57, 0x45, 0x42, 0x50, 0x45, 0x58, 0x49, 0x46,
          0xff, 0x00, 0x00, 0x00,
        ]),
      ).ok,
    ).toBe(false);
  });
});
