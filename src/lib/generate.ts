// Photo -> pattern. Uses only OffscreenCanvas so it runs inside a Web Worker.
import type { Crop, Pattern, PatternSettings, Rotation } from '../types.ts';
import { createPattern } from './pattern.ts';
import { quantizeToThreads } from './quantize.ts';

export interface GenerateResult {
  pattern: Pattern;
  /** The photo at one pixel per stitch, before thread matching. */
  preview: Blob;
}

/** Downscale in halving steps: one big drawImage step aliases badly. */
function downscale(src: CanvasImageSource, sw: number, sh: number, tw: number, th: number) {
  let canvas = new OffscreenCanvas(sw, sh);
  canvas.getContext('2d')!.drawImage(src, 0, 0);
  while (canvas.width / 2 >= tw && canvas.height / 2 >= th) {
    const next = new OffscreenCanvas(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2));
    const ctx = next.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, next.width, next.height);
    canvas = next;
  }
  const out = new OffscreenCanvas(tw, th);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, tw, th);
  return { canvas: out, ctx };
}

/** Rotate the photo, then cut out the crop rectangle. */
export function orientAndCrop(bitmap: ImageBitmap, rotation: Rotation, crop: Crop | null): OffscreenCanvas {
  const quarter = rotation === 90 || rotation === 270;
  const rw = quarter ? bitmap.height : bitmap.width;
  const rh = quarter ? bitmap.width : bitmap.height;
  const c = crop ?? { x: 0, y: 0, width: 1, height: 1 };
  const out = new OffscreenCanvas(Math.max(1, Math.round(c.width * rw)), Math.max(1, Math.round(c.height * rh)));
  const ctx = out.getContext('2d')!;
  ctx.translate(-c.x * rw, -c.y * rh);
  ctx.translate(rw / 2, rh / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  return out;
}

export async function generatePattern(image: Blob, settings: PatternSettings): Promise<GenerateResult> {
  const bitmap = await createImageBitmap(image);
  try {
    const source = orientAndCrop(bitmap, settings.rotation, settings.crop);
    const width = settings.widthStitches;
    const height = Math.max(1, Math.round((source.height / source.width) * width));
    const { canvas, ctx } = downscale(source, source.width, source.height, width, height);
    const data = ctx.getImageData(0, 0, width, height);

    if (settings.grayscale) {
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const gray = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
        px[i] = px[i + 1] = px[i + 2] = gray;
      }
      ctx.putImageData(data, 0, 0);
    }

    const pattern = createPattern(width, height, quantizeToThreads(data.data, settings.maxColors));
    return { pattern, preview: await canvas.convertToBlob({ type: 'image/png' }) };
  } finally {
    bitmap.close();
  }
}
