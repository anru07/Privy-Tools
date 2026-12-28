export type SupportedImageMime = "image/png" | "image/jpeg" | "image/webp";

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ResizeTarget {
  width?: number;
  height?: number;
  lockAspectRatio?: boolean;
  allowUpscale?: boolean;
  maxDimension?: number;
  maxPixels?: number;
}

export interface ResizeResult {
  width: number;
  height: number;
  upscaled: boolean;
  clamped: boolean;
}

export interface ImageFileInfo {
  name: string;
  type: string;
  size: number;
}

export interface ImageValidationOptions {
  maxBytes?: number;
}

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; code: "UNSUPPORTED_TYPE" | "EMPTY_FILE" | "FILE_TOO_LARGE"; message: string };

export const SUPPORTED_IMAGE_MIMES: readonly SupportedImageMime[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

export const DEFAULT_MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const DEFAULT_MAX_DIMENSION = 8192;
export const DEFAULT_MAX_PIXELS = 33_554_432;

const EXTENSION_BY_MIME: Record<SupportedImageMime, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp)$/i;

/** Sniffs magic bytes to identify supported raster image formats (PNG, JPEG, WebP). */
export function detectImageFormat(bytes: Uint8Array): SupportedImageMime | null {
  if (!(bytes instanceof Uint8Array)) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  // WebP: "RIFF" ???? "WEBP"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/** Validates file metadata before attempting browser decoding. */
export function validateImageCandidate(
  info: ImageFileInfo,
  options: ImageValidationOptions = {},
): ImageValidationResult {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES;
  if (info.size <= 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      message: "The selected file is empty.",
    };
  }
  if (info.size > maxBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `Image exceeds the ${formatBytes(maxBytes)} limit.`,
    };
  }
  const hasSupportedMime = SUPPORTED_IMAGE_MIMES.includes(
    info.type as SupportedImageMime,
  );
  const hasSupportedExt = ALLOWED_EXTENSIONS.test(info.name);
  if (!hasSupportedMime && !hasSupportedExt) {
    return {
      ok: false,
      code: "UNSUPPORTED_TYPE",
      message: "Only PNG, JPEG, and WebP raster images are supported.",
    };
  }
  if (info.type && !hasSupportedMime) {
    return {
      ok: false,
      code: "UNSUPPORTED_TYPE",
      message: `Unsupported MIME type "${info.type}". Choose a PNG, JPEG, or WebP file.`,
    };
  }
  return { ok: true };
}

/** Computes bounded integer target dimensions while preserving aspect ratio if enabled. */
export function computeResizeDimensions(
  source: ImageDimensions,
  target: ResizeTarget,
): ResizeResult {
  if (
    !Number.isFinite(source.width) ||
    !Number.isFinite(source.height) ||
    source.width < 1 ||
    source.height < 1
  ) {
    throw new RangeError("Source image dimensions must be positive numbers");
  }

  const lock = target.lockAspectRatio ?? true;
  const allowUpscale = target.allowUpscale ?? false;
  const maxDim = target.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const maxPixels = target.maxPixels ?? DEFAULT_MAX_PIXELS;

  const srcW = Math.round(source.width);
  const srcH = Math.round(source.height);
  const reqW =
    target.width !== undefined && Number.isFinite(target.width) && target.width > 0
      ? target.width
      : undefined;
  const reqH =
    target.height !== undefined && Number.isFinite(target.height) && target.height > 0
      ? target.height
      : undefined;

  let width = srcW;
  let height = srcH;

  if (lock) {
    if (reqW !== undefined && reqH === undefined) {
      const scale = reqW / srcW;
      width = reqW;
      height = srcH * scale;
    } else if (reqH !== undefined && reqW === undefined) {
      const scale = reqH / srcH;
      height = reqH;
      width = srcW * scale;
    } else if (reqW !== undefined && reqH !== undefined) {
      const scale = Math.min(reqW / srcW, reqH / srcH);
      width = srcW * scale;
      height = srcH * scale;
    }
  } else {
    if (reqW !== undefined) width = reqW;
    if (reqH !== undefined) height = reqH;
  }

  let clamped = false;
  if (!allowUpscale && (width > srcW || height > srcH)) {
    const downScale = Math.min(srcW / width, srcH / height);
    width *= downScale;
    height *= downScale;
    clamped = true;
  }

  if (width > maxDim || height > maxDim) {
    const dimScale = Math.min(maxDim / width, maxDim / height);
    width *= dimScale;
    height *= dimScale;
    clamped = true;
  }

  if (width * height > maxPixels) {
    const pxScale = Math.sqrt(maxPixels / (width * height));
    width *= pxScale;
    height *= pxScale;
    clamped = true;
  }

  const finalW = Math.max(1, Math.round(width));
  const finalH = Math.max(1, Math.round(height));
  return {
    width: finalW,
    height: finalH,
    upscaled: finalW > srcW || finalH > srcH,
    clamped,
  };
}

/** Builds a safe download filename with the appropriate format extension. */
export function makeOutputFilename(
  originalName: string,
  mimeType: SupportedImageMime,
  suffix: string,
): string {
  const base = originalName
    .replace(/^.*[\\/]/, "")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const cleanBase = base || "image";
  const cleanSuffix = suffix.replace(/[^a-zA-Z0-9-]+/g, "");
  const ext = EXTENSION_BY_MIME[mimeType];
  return cleanSuffix
    ? `${cleanBase}-${cleanSuffix}.${ext}`
    : `${cleanBase}.${ext}`;
}

/** Formats a byte count cleanly for UI summaries. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function getExtensionForMime(mime: SupportedImageMime): string {
  return EXTENSION_BY_MIME[mime];
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CompressionStats {
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savedPercent: number;
  smaller: boolean;
}

/** Clamps a crop rectangle cleanly inside source image bounds with integer pixels. */
export function clampCropRect(
  source: ImageDimensions,
  rect: CropRect,
): CropRect {
  if (
    !Number.isFinite(source.width) ||
    !Number.isFinite(source.height) ||
    source.width < 1 ||
    source.height < 1
  ) {
    throw new RangeError("Source image dimensions must be positive numbers");
  }
  const srcW = Math.round(source.width);
  const srcH = Math.round(source.height);
  const rawX = Number.isFinite(rect.x) ? Math.round(rect.x) : 0;
  const rawY = Number.isFinite(rect.y) ? Math.round(rect.y) : 0;
  const x = Math.max(0, Math.min(srcW - 1, rawX));
  const y = Math.max(0, Math.min(srcH - 1, rawY));
  const maxW = Math.max(1, srcW - x);
  const maxH = Math.max(1, srcH - y);
  const rawW = Number.isFinite(rect.width) ? Math.round(rect.width) : maxW;
  const rawH = Number.isFinite(rect.height) ? Math.round(rect.height) : maxH;
  return {
    x,
    y,
    width: Math.max(1, Math.min(maxW, rawW)),
    height: Math.max(1, Math.min(maxH, rawH)),
  };
}

/** Returns the largest centered crop rectangle matching width/height aspect ratio. */
export function computePresetCrop(
  source: ImageDimensions,
  aspectRatio: number,
): CropRect {
  if (
    !Number.isFinite(source.width) ||
    !Number.isFinite(source.height) ||
    source.width < 1 ||
    source.height < 1
  ) {
    throw new RangeError("Source image dimensions must be positive numbers");
  }
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    throw new RangeError("Aspect ratio must be a positive number");
  }
  const srcW = Math.round(source.width);
  const srcH = Math.round(source.height);
  const srcRatio = srcW / srcH;

  let width: number;
  let height: number;
  if (srcRatio > aspectRatio) {
    height = srcH;
    width = Math.max(1, Math.round(srcH * aspectRatio));
  } else {
    width = srcW;
    height = Math.max(1, Math.round(srcW / aspectRatio));
  }

  return clampCropRect(source, {
    x: Math.floor((srcW - width) / 2),
    y: Math.floor((srcH - height) / 2),
    width,
    height,
  });
}

/** Calculates byte and percentage savings between original and compressed images. */
export function computeCompressionStats(
  originalBytes: number,
  compressedBytes: number,
): CompressionStats {
  const orig = Number.isFinite(originalBytes) && originalBytes > 0 ? originalBytes : 0;
  const comp =
    Number.isFinite(compressedBytes) && compressedBytes >= 0 ? compressedBytes : 0;
  const savedBytes = orig - comp;
  const savedPercent = orig > 0 ? (savedBytes / orig) * 100 : 0;
  return {
    originalBytes: orig,
    compressedBytes: comp,
    savedBytes,
    savedPercent,
    smaller: comp < orig,
  };
}

export type ResizeFitMode = "fit" | "fill" | "stretch";

export interface DrawPlacement {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  outputWidth: number;
  outputHeight: number;
}

export const TARGET_SIZE_PRESETS_KB = [20, 50, 100, 200, 500, 1024] as const;

export const COMMON_DIMENSION_PRESETS: ReadonlyArray<{
  label: string;
  width: number;
  height: number;
}> = [
  { label: "Full HD (1920×1080)", width: 1920, height: 1080 },
  { label: "HD (1280×720)", width: 1280, height: 720 },
  { label: "Square (1080×1080)", width: 1080, height: 1080 },
  { label: "Web (800×600)", width: 800, height: 600 },
];

/** Scales source dimensions by a multiplier (e.g. 0.5 for 50%, 2 for 2x upscale) with safe caps. */
export function computeScaledDimensions(
  source: ImageDimensions,
  scaleFactor: number,
  options: { maxDimension?: number; maxPixels?: number } = {},
): ResizeResult {
  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) {
    throw new RangeError("Scale factor must be a positive number");
  }
  return computeResizeDimensions(source, {
    width: Math.max(1, Math.round(source.width * scaleFactor)),
    height: Math.max(1, Math.round(source.height * scaleFactor)),
    lockAspectRatio: true,
    allowUpscale: scaleFactor > 1,
    maxDimension: options.maxDimension ?? DEFAULT_MAX_DIMENSION,
    maxPixels: options.maxPixels ?? DEFAULT_MAX_PIXELS,
  });
}

/**
 * Computes source and destination Canvas drawImage rectangles for fit, fill (cover),
 * or stretch resize modes.
 */
export function computeFitPlacement(
  source: ImageDimensions,
  targetWidth: number,
  targetHeight: number,
  mode: ResizeFitMode,
): DrawPlacement {
  const srcW = Math.max(1, Math.round(source.width));
  const srcH = Math.max(1, Math.round(source.height));
  const dstW = Math.max(1, Math.min(DEFAULT_MAX_DIMENSION, Math.round(targetWidth)));
  const dstH = Math.max(1, Math.min(DEFAULT_MAX_DIMENSION, Math.round(targetHeight)));

  if (mode === "stretch") {
    return {
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx: 0,
      dy: 0,
      dw: dstW,
      dh: dstH,
      outputWidth: dstW,
      outputHeight: dstH,
    };
  }

  if (mode === "fit") {
    const scale = Math.min(dstW / srcW, dstH / srcH);
    const outW = Math.max(1, Math.round(srcW * scale));
    const outH = Math.max(1, Math.round(srcH * scale));
    return {
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx: 0,
      dy: 0,
      dw: outW,
      dh: outH,
      outputWidth: outW,
      outputHeight: outH,
    };
  }

  // mode === "fill" (center-cropped cover)
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  if (srcRatio > dstRatio) {
    const cropW = Math.max(1, Math.round(srcH * dstRatio));
    const sx = Math.floor((srcW - cropW) / 2);
    return {
      sx,
      sy: 0,
      sw: cropW,
      sh: srcH,
      dx: 0,
      dy: 0,
      dw: dstW,
      dh: dstH,
      outputWidth: dstW,
      outputHeight: dstH,
    };
  }
  const cropH = Math.max(1, Math.round(srcW / dstRatio));
  const sy = Math.floor((srcH - cropH) / 2);
  return {
    sx: 0,
    sy,
    sw: srcW,
    sh: cropH,
    dx: 0,
    dy: 0,
    dw: dstW,
    dh: dstH,
    outputWidth: dstW,
    outputHeight: dstH,
  };
}

/** Converts a KB or MB numeric target into integer bytes. */
export function parseTargetBytes(value: number, unit: "KB" | "MB"): number | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  const bytes = unit === "MB" ? value * 1024 * 1024 : value * 1024;
  return Math.max(1024, Math.round(bytes));
}
