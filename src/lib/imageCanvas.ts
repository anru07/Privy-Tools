import {
  computeFitPlacement,
  DEFAULT_MAX_DIMENSION,
  DEFAULT_MAX_PIXELS,
  detectImageFormat,
  validateImageCandidate,
  type ResizeFitMode,
  type SupportedImageMime,
} from "../../packages/image/src";

export interface LoadedImage {
  name: string;
  size: number;
  mime: SupportedImageMime;
  width: number;
  height: number;
  hasTransparency: boolean;
  bitmap: ImageBitmap;
  previewUrl: string;
}

function sampleHasTransparency(bitmap: ImageBitmap): boolean {
  const canvas = document.createElement("canvas");
  try {
    const sampleW = Math.min(bitmap.width, 64);
    const sampleH = Math.min(bitmap.height, 64);
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(bitmap, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function decodeImageFile(file: File): Promise<LoadedImage> {
  const check = validateImageCandidate({
    name: file.name,
    type: file.type,
    size: file.size,
  });
  if (!check.ok) {
    throw new Error(check.message);
  }

  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detected = detectImageFormat(head);
  if (!detected) {
    throw new Error(
      "File contents do not match a valid PNG, JPEG, or WebP header.",
    );
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
  } catch {
    throw new Error(
      "Could not decode this image file. It may be corrupted or truncated.",
    );
  }

  if (
    bitmap.width > DEFAULT_MAX_DIMENSION ||
    bitmap.height > DEFAULT_MAX_DIMENSION ||
    bitmap.width * bitmap.height > DEFAULT_MAX_PIXELS
  ) {
    bitmap.close();
    throw new Error(
      `Image dimensions exceed the safe browser limit (${DEFAULT_MAX_DIMENSION}px per side / 33.5 MP).`,
    );
  }

  const hasTransparency =
    detected !== "image/jpeg" && sampleHasTransparency(bitmap);
  const previewUrl = URL.createObjectURL(file);

  return {
    name: file.name,
    size: file.size,
    mime: detected,
    width: bitmap.width,
    height: bitmap.height,
    hasTransparency,
    bitmap,
    previewUrl,
  };
}

export async function renderImageBlob(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  mime: SupportedImageMime,
  quality: number,
  jpegBackground = "#ffffff",
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D rendering context is unavailable.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mime === "image/jpeg") {
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  try {
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else
            reject(
              new Error("Could not encode the image in the requested format."),
            );
        },
        mime,
        mime === "image/png" ? undefined : quality,
      );
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function renderCroppedImageBlob(
  bitmap: ImageBitmap,
  crop: { x: number; y: number; width: number; height: number },
  mime: SupportedImageMime,
  quality: number,
  jpegBackground = "#ffffff",
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D rendering context is unavailable.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mime === "image/jpeg") {
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, crop.width, crop.height);
  }
  ctx.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height,
  );
  try {
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else
            reject(
              new Error("Could not encode the cropped image."),
            );
        },
        mime,
        mime === "image/png" ? undefined : quality,
      );
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function renderPlacedImageBlob(
  bitmap: ImageBitmap,
  targetWidth: number,
  targetHeight: number,
  mode: ResizeFitMode,
  mime: SupportedImageMime,
  quality: number,
  jpegBackground = "#ffffff",
): Promise<{ blob: Blob; width: number; height: number }> {
  const placement = computeFitPlacement(
    { width: bitmap.width, height: bitmap.height },
    targetWidth,
    targetHeight,
    mode,
  );
  const canvas = document.createElement("canvas");
  canvas.width = placement.outputWidth;
  canvas.height = placement.outputHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D rendering context is unavailable.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mime === "image/jpeg") {
    ctx.fillStyle = jpegBackground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(
    bitmap,
    placement.sx,
    placement.sy,
    placement.sw,
    placement.sh,
    placement.dx,
    placement.dy,
    placement.dw,
    placement.dh,
  );
  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Could not encode resized image."));
        },
        mime,
        mime === "image/png" ? undefined : quality,
      );
    });
    return { blob, width: placement.outputWidth, height: placement.outputHeight };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export interface TargetCompressResult {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
  reachedTarget: boolean;
  scaledDown: boolean;
}

/**
 * Iteratively searches quality (and optionally scales dimensions down) to fit
 * an image inside targetBytes for lossy formats (JPEG / WebP).
 */
export async function compressImageToTargetBytes(
  bitmap: ImageBitmap,
  targetMime: SupportedImageMime,
  targetBytes: number,
  options: {
    allowDownscale?: boolean;
    crop?: { x: number; y: number; width: number; height: number };
    minDimension?: number;
  } = {},
): Promise<TargetCompressResult> {
  const srcW = options.crop ? options.crop.width : bitmap.width;
  const srcH = options.crop ? options.crop.height : bitmap.height;
  const cropRect = options.crop ?? { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
  const allowDownscale = options.allowDownscale ?? true;
  const minDim = options.minDimension ?? 120;

  async function encode(w: number, h: number, q: number): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D rendering context is unavailable.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (targetMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(
      bitmap,
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    try {
      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error("Could not encode image."));
          },
          targetMime,
          targetMime === "image/png" ? undefined : q,
        );
      });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  // PNG is lossless: check once without quality search, then optional downscale
  if (targetMime === "image/png") {
    let curW = srcW;
    let curH = srcH;
    let bestBlob = await encode(curW, curH, 1);
    let scaledDown = false;
    while (allowDownscale && bestBlob.size > targetBytes && Math.max(curW, curH) > minDim) {
      curW = Math.max(1, Math.round(curW * 0.85));
      curH = Math.max(1, Math.round(curH * 0.85));
      bestBlob = await encode(curW, curH, 1);
      scaledDown = true;
    }
    return {
      blob: bestBlob,
      width: curW,
      height: curH,
      quality: 1,
      reachedTarget: bestBlob.size <= targetBytes,
      scaledDown,
    };
  }

  // Lossy formats (JPEG / WebP): binary search quality at current dimensions
  let curW = srcW;
  let curH = srcH;
  let scaledDown = false;
  let fallbackBlob: Blob | undefined;
  let fallbackQ = 0.1;

  for (let scalePass = 0; scalePass < 8; scalePass++) {
    let lo = 0.08;
    let hi = 0.95;
    let bestFit: { blob: Blob; quality: number } | undefined;

    for (let iter = 0; iter < 8; iter++) {
      const mid = (lo + hi) / 2;
      const b = await encode(curW, curH, mid);
      fallbackBlob = b;
      fallbackQ = mid;
      if (b.size <= targetBytes) {
        bestFit = { blob: b, quality: mid };
        lo = mid;
      } else {
        hi = mid;
      }
    }

    if (bestFit) {
      return {
        blob: bestFit.blob,
        width: curW,
        height: curH,
        quality: bestFit.quality,
        reachedTarget: true,
        scaledDown,
      };
    }

    if (!allowDownscale || Math.max(curW, curH) <= minDim) break;
    curW = Math.max(1, Math.round(curW * 0.82));
    curH = Math.max(1, Math.round(curH * 0.82));
    scaledDown = true;
  }

  const finalBlob = fallbackBlob ?? (await encode(curW, curH, 0.08));
  return {
    blob: finalBlob,
    width: curW,
    height: curH,
    quality: fallbackQ,
    reachedTarget: finalBlob.size <= targetBytes,
    scaledDown,
  };
}
