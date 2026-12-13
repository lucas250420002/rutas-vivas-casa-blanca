import { MAX_NOTICE_IMAGES } from "@/lib/rutas";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1280;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The image could not be read."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("The image could not be read."));
    reader.readAsDataURL(blob);
  });
}

export async function compressNoticeImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Select an image file.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("The image exceeds the 8 MB upload limit.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The selected image could not be opened."));
      image.src = objectUrl;
    });
    if (image.width === 0 || image.height === 0) {
      throw new Error("The selected image has invalid dimensions.");
    }

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image compression is unavailable in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const compressed = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("The selected image could not be compressed."));
        },
        "image/webp",
        0.72,
      );
    });
    return await readBlobAsDataUrl(compressed);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function remainingNoticeImageSlots(imageCount: number): number {
  return Math.max(0, MAX_NOTICE_IMAGES - imageCount);
}
