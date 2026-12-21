// Web Worker: generates patterns off the main thread so sliders stay smooth.
import { generatePattern } from '../lib/generate.ts';
import type { PatternSettings } from '../types.ts';

export interface WorkerRequest {
  id: number;
  image: Blob;
  settings: PatternSettings;
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { id, image, settings } = e.data;
  try {
    const result = await generatePattern(image, settings);
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
