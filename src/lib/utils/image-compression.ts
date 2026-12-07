export interface CompressedImageResult {
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  previewUrl: string;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_RAW_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_DIMENSION = 1440;
const OUTPUT_QUALITY = 0.82;

export function validatePhotoFile(file: File): string | null {
  if (!file.type || !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return "Unsupported image format. Please upload a JPG, PNG, or WebP photograph.";
  }
  if (file.size <= 0) {
    return "The selected file appears to be empty.";
  }
  if (file.size > MAX_RAW_BYTES) {
    return "Image file exceeds 15 MB. Please choose a smaller photograph.";
  }
  return null;
}

/**
 * Compresses and scales a body progress photograph client-side using Canvas
 * before storing the binary blob in IndexedDB.
 */
export async function compressBodyPhoto(
  file: File
): Promise<CompressedImageResult> {
  const validationError = validatePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const { targetWidth, targetHeight } = computeScaledDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      MAX_DIMENSION
    );

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize browser image canvas.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    // Prefer WebP when supported, fallback cleanly to JPEG
    let blob = await canvasToBlob(canvas, "image/webp", OUTPUT_QUALITY);
    let mimeType = "image/webp";

    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", OUTPUT_QUALITY);
      mimeType = "image/jpeg";
    }

    if (!blob) {
      throw new Error("Failed to compress image.");
    }

    const previewUrl = URL.createObjectURL(blob);
    return {
      blob,
      mimeType,
      sizeBytes: blob.size,
      width: targetWidth,
      height: targetHeight,
      previewUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Could not decode the selected image file."));
    img.src = src;
  });
}

function computeScaledDimensions(
  width: number,
  height: number,
  maxDim: number
): { targetWidth: number; targetHeight: number } {
  if (width <= maxDim && height <= maxDim) {
    return { targetWidth: Math.max(1, width), targetHeight: Math.max(1, height) };
  }
  const ratio = width > height ? maxDim / width : maxDim / height;
  return {
    targetWidth: Math.max(1, Math.round(width * ratio)),
    targetHeight: Math.max(1, Math.round(height * ratio)),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), type, quality);
  });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to encode image."));
    reader.readAsDataURL(blob);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
