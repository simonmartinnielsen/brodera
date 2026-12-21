// Stitching progress: one bit per stitch, stored as base64.
import { base64ToBytes, type DecodedPattern } from './pattern.ts';

export function emptyProgress(cellCount: number): Uint8Array {
  return new Uint8Array(Math.ceil(cellCount / 8));
}

export function decodeProgress(b64: string | null, cellCount: number): Uint8Array {
  if (!b64) return emptyProgress(cellCount);
  const bits = base64ToBytes(b64);
  return bits.length === Math.ceil(cellCount / 8) ? bits : emptyProgress(cellCount);
}

export const isDone = (bits: Uint8Array, i: number) => (bits[i >> 3] & (1 << (i & 7))) !== 0;

export function setDone(bits: Uint8Array, i: number, done: boolean) {
  if (done) bits[i >> 3] |= 1 << (i & 7);
  else bits[i >> 3] &= ~(1 << (i & 7));
}

/** Done stitches per palette slot. */
export function doneCounts(p: DecodedPattern, bits: Uint8Array): number[] {
  const counts = new Array<number>(p.threads.length).fill(0);
  for (let i = 0; i < p.cells.length; i++) if (isDone(bits, i)) counts[p.cells[i]]++;
  return counts;
}

export function progressBytes(cellCount: number): number {
  return Math.ceil(cellCount / 8);
}

/** Fraction of all stitches done, 0-1. */
export function progressFraction(bits: Uint8Array, cellCount: number): number {
  let done = 0;
  for (let i = 0; i < cellCount; i++) if (isDone(bits, i)) done++;
  return cellCount ? done / cellCount : 0;
}
