// Pattern encoding and queries. Patterns are stored compactly (palette + one byte
// per stitch) and decoded into a typed array for drawing and editing.
import type { Pattern } from '../types.ts';
import { type DmcThread, getThread } from './dmc.ts';
import { SYMBOLS } from './symbols.ts';

export function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function base64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export interface DecodedPattern {
  width: number;
  height: number;
  threads: DmcThread[];
  symbols: string[];
  cells: Uint8Array;
}

const decodedCache = new WeakMap<Pattern, DecodedPattern>();

/** Decode a pattern. Results are cached per object, so treat patterns as immutable. */
export function decodePattern(p: Pattern): DecodedPattern {
  const cached = decodedCache.get(p);
  if (cached) return cached;
  const cells = base64ToBytes(p.cells);
  if (cells.length !== p.width * p.height) throw new Error('Pattern cells do not match its size');
  const decoded = { width: p.width, height: p.height, threads: p.threads.map(getThread), symbols: p.symbols, cells };
  decodedCache.set(p, decoded);
  return decoded;
}

/** Build a pattern from per-stitch thread ids, ordering the palette by usage. */
export function createPattern(width: number, height: number, threadPerCell: ArrayLike<string>): Pattern {
  const counts = new Map<string, number>();
  for (let i = 0; i < threadPerCell.length; i++) {
    counts.set(threadPerCell[i], (counts.get(threadPerCell[i]) ?? 0) + 1);
  }
  const threads = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
  if (threads.length > 255) throw new Error('Too many colours for one pattern');
  const slot = new Map(threads.map((t, i) => [t, i]));
  const cells = new Uint8Array(threadPerCell.length);
  for (let i = 0; i < threadPerCell.length; i++) cells[i] = slot.get(threadPerCell[i])!;
  return {
    version: 1,
    width,
    height,
    threads,
    symbols: threads.map((_, i) => SYMBOLS[i % SYMBOLS.length]),
    cells: bytesToBase64(cells),
  };
}

/** Stitches per palette slot. */
export function stitchCounts(p: DecodedPattern): number[] {
  const counts = new Array<number>(p.threads.length).fill(0);
  for (const c of p.cells) counts[c]++;
  return counts;
}

/** Encode a decoded (possibly edited) pattern, dropping threads no stitch uses. Symbols stay stable. */
export function encodePattern(p: DecodedPattern): Pattern {
  const used = new Set(p.cells);
  const keep = p.threads.map((_, i) => i).filter((i) => used.has(i));
  const remap = new Map(keep.map((old, i) => [old, i]));
  const cells = p.cells.map((c) => remap.get(c)!);
  return {
    version: 1,
    width: p.width,
    height: p.height,
    threads: keep.map((i) => p.threads[i].id),
    symbols: keep.map((i) => p.symbols[i]),
    cells: bytesToBase64(cells),
  };
}

/** Copy a decoded pattern so it can be edited in place. */
export function clonePattern(p: DecodedPattern): DecodedPattern {
  return { ...p, threads: [...p.threads], symbols: [...p.symbols], cells: p.cells.slice() };
}

/** Add a thread to the palette (or find it); returns its slot. */
export function addThread(p: DecodedPattern, id: string): number {
  const existing = p.threads.findIndex((t) => t.id === id);
  if (existing !== -1) return existing;
  if (p.threads.length >= 255) throw new Error('Too many colours for one pattern');
  const free = SYMBOLS.find((s) => !p.symbols.includes(s)) ?? '?';
  p.threads.push(getThread(id));
  p.symbols.push(free);
  return p.threads.length - 1;
}

/** Replace the thread in `slot`. If the new thread is already used, the two merge. */
export function swapThread(p: DecodedPattern, slot: number, id: string): void {
  const other = p.threads.findIndex((t) => t.id === id);
  if (other === slot) return;
  if (other === -1) {
    p.threads[slot] = getThread(id);
    return;
  }
  for (let i = 0; i < p.cells.length; i++) if (p.cells[i] === slot) p.cells[i] = other;
}
