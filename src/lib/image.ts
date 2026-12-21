// Image helpers for the main thread. Pattern generation lives in generate.ts (worker).
import type { DecodedPattern } from './pattern.ts';

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, quality),
  );
}

function resized(img: HTMLImageElement, maxSize: number): HTMLCanvasElement {
  const ratio = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * ratio);
  canvas.height = Math.round(img.naturalHeight * ratio);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Prepare a picked photo for upload: a JPEG of at most 1600px and a 400px thumbnail.
 * Redrawing on a canvas also drops EXIF metadata such as GPS location.
 */
export async function prepareUpload(file: File): Promise<{ image: Blob; thumb: Blob; previewUrl: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const image = await canvasToBlob(resized(img, 1600), 'image/jpeg', 0.9);
    const thumb = await canvasToBlob(resized(img, 400), 'image/jpeg', 0.8);
    return { image, thumb, previewUrl: URL.createObjectURL(image) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The pattern at one pixel per stitch, in thread colours (PNG data URL). */
export function patternToDataUrl(p: DecodedPattern): string {
  const canvas = document.createElement('canvas');
  canvas.width = p.width;
  canvas.height = p.height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(p.width, p.height);
  const rgb = p.threads.map((t) => [1, 3, 5].map((i) => parseInt(t.hex.slice(i, i + 2), 16)));
  for (let i = 0; i < p.cells.length; i++) {
    const [r, g, b] = rgb[p.cells[i]];
    img.data.set([r, g, b, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}
