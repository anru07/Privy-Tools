import {
  DEFAULT_MAX_DIMENSION,
  DEFAULT_MAX_PIXELS,
  detectImageFormat,
  validateImageCandidate,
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
