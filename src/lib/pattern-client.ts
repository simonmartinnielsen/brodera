// Main-thread side of the pattern worker. Built separately and served at /pattern-worker.js.
import type { PatternSettings } from '../types.ts';
import type { GenerateResult } from './generate.ts';

type Pending = { resolve: (r: GenerateResult) => void; reject: (e: Error) => void };

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker('/pattern-worker.js', { type: 'module' });
  worker.onmessage = (e: MessageEvent<{ id: number; result?: GenerateResult; error?: string }>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    if (e.data.result) p.resolve(e.data.result);
    else p.reject(new Error(e.data.error ?? 'Pattern generation failed'));
  };
  worker.onerror = (e) => {
    for (const p of pending.values()) p.reject(new Error(e.message || 'Pattern worker crashed'));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

export function generateInWorker(image: Blob, settings: PatternSettings): Promise<GenerateResult> {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, image, settings });
  });
}
