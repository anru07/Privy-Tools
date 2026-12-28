import { describe, expect, it } from "vitest";
import {
  clampCropRect,
  computeCompressionStats,
  computeFitPlacement,
  computePresetCrop,
  computeResizeDimensions,
  computeScaledDimensions,
  detectImageFormat,
  formatBytes,
  makeOutputFilename,
  parseTargetBytes,
  validateImageCandidate,
} from "../packages/image/src";

describe("@privy-tools/image", () => {
  it("detects PNG, JPEG, and WebP magic bytes and rejects unknown data", () => {
    expect(
      detectImageFormat(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(detectImageFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(
      detectImageFormat(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x20, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42,
          0x50,
        ]),
      ),
    ).toBe("image/webp");
    expect(detectImageFormat(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBe(
      null,
    );
  });

  it("validates allowed image types and rejects SVGs, empty files, and oversized files", () => {
    expect(
      validateImageCandidate({ name: "photo.png", type: "image/png", size: 500 })
        .ok,
    ).toBe(true);
    expect(
      validateImageCandidate({
        name: "vector.svg",
        type: "image/svg+xml",
        size: 500,
      }).ok,
    ).toBe(false);
    expect(
      validateImageCandidate({ name: "empty.jpg", type: "image/jpeg", size: 0 })
        .ok,
    ).toBe(false);
    expect(
      validateImageCandidate(
        { name: "huge.webp", type: "image/webp", size: 2000 },
        { maxBytes: 1000 },
      ).ok,
    ).toBe(false);
  });

  it("computes aspect-ratio-locked resize dimensions and prevents upscaling by default", () => {
    expect(
      computeResizeDimensions(
        { width: 2000, height: 1000 },
        { width: 1000, lockAspectRatio: true },
      ),
    ).toEqual({ width: 1000, height: 500, upscaled: false, clamped: false });

    expect(
      computeResizeDimensions(
        { width: 400, height: 200 },
        { width: 1200, lockAspectRatio: true, allowUpscale: false },
      ),
    ).toEqual({ width: 400, height: 200, upscaled: false, clamped: true });

    expect(
      computeResizeDimensions(
        { width: 400, height: 200 },
        { width: 800, lockAspectRatio: true, allowUpscale: true },
      ),
    ).toEqual({ width: 800, height: 400, upscaled: true, clamped: false });
  });

  it("clamps oversized dimensions and total pixel budgets safely", () => {
    const res = computeResizeDimensions(
      { width: 10000, height: 5000 },
      { width: 10000, height: 5000, maxDimension: 4000, allowUpscale: true },
    );
    expect(res.width).toBe(4000);
    expect(res.height).toBe(2000);
    expect(res.clamped).toBe(true);
  });

  it("sanitizes output filenames and formats byte sizes cleanly", () => {
    expect(makeOutputFilename("my photo (1).JPG", "image/webp", "resized")).toBe(
      "my-photo-1-resized.webp",
    );
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(1_572_864)).toBe("1.50 MB");
  });

  it("clamps crop rectangles and computes centered aspect-ratio presets", () => {
    expect(
      clampCropRect({ width: 1000, height: 800 }, { x: -20, y: 100, width: 2000, height: 900 }),
    ).toEqual({ x: 0, y: 100, width: 1000, height: 700 });

    expect(computePresetCrop({ width: 1600, height: 900 }, 1)).toEqual({
      x: 350,
      y: 0,
      width: 900,
      height: 900,
    });
    expect(computePresetCrop({ width: 800, height: 1000 }, 16 / 9)).toEqual({
      x: 0,
      y: 275,
      width: 800,
      height: 450,
    });
  });

  it("computes compression savings accurately for smaller and larger outputs", () => {
    const shrunk = computeCompressionStats(1000, 400);
    expect(shrunk.smaller).toBe(true);
    expect(shrunk.savedBytes).toBe(600);
    expect(shrunk.savedPercent).toBe(60);

    const grew = computeCompressionStats(500, 750);
    expect(grew.smaller).toBe(false);
    expect(grew.savedBytes).toBe(-250);
    expect(grew.savedPercent).toBe(-50);
  });

  it("computes scaled dimensions, fit/fill/stretch placements, and target bytes", () => {
    const doubled = computeScaledDimensions({ width: 400, height: 300 }, 2);
    expect(doubled).toEqual({
      width: 800,
      height: 600,
      upscaled: true,
      clamped: false,
    });

    const half = computeScaledDimensions({ width: 1000, height: 500 }, 0.5);
    expect(half.width).toBe(500);
    expect(half.height).toBe(250);

    const fill = computeFitPlacement({ width: 1600, height: 800 }, 400, 400, "fill");
    expect(fill.outputWidth).toBe(400);
    expect(fill.outputHeight).toBe(400);
    expect(fill.sw).toBe(800);
    expect(fill.sx).toBe(400);

    const fit = computeFitPlacement({ width: 1600, height: 800 }, 400, 400, "fit");
    expect(fit.outputWidth).toBe(400);
    expect(fit.outputHeight).toBe(200);

    const stretch = computeFitPlacement({ width: 1600, height: 800 }, 300, 300, "stretch");
    expect(stretch.outputWidth).toBe(300);
    expect(stretch.outputHeight).toBe(300);

    expect(parseTargetBytes(50, "KB")).toBe(51_200);
    expect(parseTargetBytes(1, "MB")).toBe(1_048_576);
    expect(parseTargetBytes(-5, "KB")).toBe(null);
  });
});
