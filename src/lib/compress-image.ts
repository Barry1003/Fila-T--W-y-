/**
 * Client-side image compression.
 *
 * Resizes to fit within MAX_DIM and re-encodes as WebP so the upload stays
 * well under Vercel's 4.5 MB serverless request limit. Animated GIFs are
 * passed through — Canvas would flatten them to a single frame.
 */

const MAX_DIM = 1920;
const WEBP_QUALITY = 0.85;
const TARGET_BYTES = 3.5 * 1024 * 1024;

function isAnimatedGif(file: File): boolean {
  return file.type === 'image/gif';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Compression failed.'))),
      type,
      quality,
    );
  });
}

export type CompressResult = {
  file: File;
  wasCompressed: boolean;
  originalSize: number;
  compressedSize: number;
};

export async function compressImage(file: File): Promise<CompressResult> {
  const originalSize = file.size;

  if (isAnimatedGif(file)) {
    return { file, wasCompressed: false, originalSize, compressedSize: originalSize };
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    let { width, height } = img;

    if (width > MAX_DIM || height > MAX_DIM) {
      const scale = MAX_DIM / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported.');
    ctx.drawImage(img, 0, 0, width, height);

    let blob = await canvasToBlob(canvas, 'image/webp', WEBP_QUALITY);

    // If WebP is still too large, step down quality until it fits.
    let quality = WEBP_QUALITY;
    while (blob.size > TARGET_BYTES && quality > 0.4) {
      quality -= 0.1;
      blob = await canvasToBlob(canvas, 'image/webp', quality);
    }

    // Only use the compressed version if it's actually smaller.
    if (blob.size >= originalSize) {
      return { file, wasCompressed: false, originalSize, compressedSize: originalSize };
    }

    const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
    const compressed = new File([blob], name, { type: 'image/webp' });
    return { file: compressed, wasCompressed: true, originalSize, compressedSize: compressed.size };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
