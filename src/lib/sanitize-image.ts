export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const SANITIZED_MAX_DIMENSION = 1280;
export const SANITIZED_DEFAULT_QUALITY = 0.82;
export const SANITIZED_MAX_BYTES = 1_572_864;

export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function validatePhotoFile(file: File): string | null {
  if (
    !ALLOWED_PHOTO_TYPES.includes(
      file.type as (typeof ALLOWED_PHOTO_TYPES)[number]
    )
  ) {
    return "Please upload a JPG, PNG, or WebP cat photo.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "Image is larger than 5 MB. Please choose a smaller photo.";
  }
  return null;
}

export function computeSanitizedDimensions(
  width: number,
  height: number,
  maxDimension = SANITIZED_MAX_DIMENSION
): { width: number; height: number } {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { width: 1, height: 1 };
  }
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image"));
    img.src = src;
  });
}

function encodeCleanCanvas(
  canvas: HTMLCanvasElement,
  quality: number
): string {
  const webpUrl = canvas.toDataURL("image/webp", quality);
  if (webpUrl.startsWith("data:image/webp")) {
    return webpUrl;
  }
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Re-encodes an image source through an offscreen canvas (<= 1280px, WebP/JPEG at 0.82 quality)
 * so EXIF GPS/device metadata is stripped and payload size stays well below the 1.5 MB bucket cap.
 */
export async function sanitizeImageDataUrl(
  imageSrc: string,
  options?: { maxDimension?: number; quality?: number }
): Promise<string> {
  const maxDimension = options?.maxDimension ?? SANITIZED_MAX_DIMENSION;
  const initialQuality = options?.quality ?? SANITIZED_DEFAULT_QUALITY;
  const img = await loadImageElement(imageSrc);
  const { width, height } = computeSanitizedDimensions(
    img.width,
    img.height,
    maxDimension
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize offscreen canvas context.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    let output = encodeCleanCanvas(canvas, initialQuality);
    for (const fallbackQuality of [0.72, 0.6, 0.5]) {
      if (estimateDataUrlBytes(output) <= SANITIZED_MAX_BYTES) break;
      output = encodeCleanCanvas(canvas, fallbackQuality);
    }
    return output;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Validates and re-encodes an uploaded image File via an offscreen canvas using a temporary
 * Object URL so EXIF GPS/camera metadata never enters state or Supabase Storage.
 */
export async function sanitizeImageFile(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<string> {
  const validationError = validatePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await sanitizeImageDataUrl(objectUrl, options);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
