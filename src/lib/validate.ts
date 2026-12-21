// Validation for designs read from a backup file. A backup can be edited or come from
// someone else, so everything in it is untrusted until it passes these checks.

import { LIMITS, type Pattern, type PatternSettings } from '../types.ts';
import { DMC_THREADS } from './dmc.ts';
import { FABRICS } from './fabric.ts';
import { base64ToBytes } from './pattern.ts';

export class ValidationError extends Error {}

const THREAD_IDS = new Set(DMC_THREADS.map((t) => t.id));
export const MAX_NAME = 100;
export const MAX_DESCRIPTION = 2000;

const bad = (msg: string): never => {
  throw new ValidationError(msg);
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function intIn(v: unknown, min: number, max: number, field: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    bad(`${field} must be a whole number from ${min} to ${max}`);
  }
  return v as number;
}

export function validateName(v: unknown): string {
  if (typeof v !== 'string') return bad('name must be a string');
  const name = v.trim();
  if (!name || name.length > MAX_NAME) bad(`name must be 1-${MAX_NAME} characters`);
  return name;
}

export function validateDescription(v: unknown): string {
  if (typeof v !== 'string') return bad('description must be a string');
  if (v.length > MAX_DESCRIPTION) bad(`description must be at most ${MAX_DESCRIPTION} characters`);
  return v.trim();
}

export function validateSettings(v: unknown): PatternSettings {
  if (!isObject(v)) return bad('settings must be an object');
  if (typeof v.grayscale !== 'boolean') bad('settings.grayscale must be a boolean');
  if (!FABRICS.includes(v.fabric as never)) bad('settings.fabric is not a known fabric');
  const rotation = v.rotation ?? 0;
  if (![0, 90, 180, 270].includes(rotation as number)) bad('settings.rotation must be 0, 90, 180 or 270');
  return {
    rotation: rotation as PatternSettings['rotation'],
    crop: validateCrop(v.crop ?? null),
    widthStitches: intIn(v.widthStitches, LIMITS.widthStitches.min, LIMITS.widthStitches.max, 'settings.widthStitches'),
    maxColors: intIn(v.maxColors, LIMITS.maxColors.min, LIMITS.maxColors.max, 'settings.maxColors'),
    grayscale: v.grayscale as boolean,
    fabric: v.fabric as PatternSettings['fabric'],
  };
}

function validateCrop(v: unknown): PatternSettings['crop'] {
  if (v === null) return null;
  if (!isObject(v)) return bad('settings.crop must be an object or null');
  const n = (k: string) => {
    const x = v[k];
    if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 1)
      bad(`settings.crop.${k} must be between 0 and 1`);
    return x as number;
  };
  const crop = { x: n('x'), y: n('y'), width: n('width'), height: n('height') };
  const EPS = 1e-6;
  if (crop.width < 0.02 || crop.height < 0.02) bad('settings.crop is too small');
  if (crop.x + crop.width > 1 + EPS || crop.y + crop.height > 1 + EPS) bad('settings.crop extends past the photo');
  return crop;
}

export const MAX_PATTERN_SIDE = 1000;

export function validatePattern(v: unknown): Pattern {
  if (!isObject(v)) return bad('pattern must be an object');
  if (v.version !== 1) bad('pattern.version must be 1');
  const width = intIn(v.width, 1, MAX_PATTERN_SIDE, 'pattern.width');
  const height = intIn(v.height, 1, MAX_PATTERN_SIDE, 'pattern.height');
  const { threads, symbols, cells } = v;
  if (!Array.isArray(threads) || threads.length < 1 || threads.length > 255)
    bad('pattern.threads must list 1-255 threads');
  for (const t of threads as unknown[])
    if (typeof t !== 'string' || !THREAD_IDS.has(t)) bad(`unknown DMC thread: ${t}`);
  if (new Set(threads as string[]).size !== (threads as string[]).length) bad('pattern.threads has duplicates');
  if (!Array.isArray(symbols) || symbols.length !== (threads as string[]).length)
    bad('pattern.symbols must match threads');
  for (const s of symbols as unknown[])
    if (typeof s !== 'string' || [...s].length !== 1) bad('each symbol must be one character');
  if (typeof cells !== 'string') return bad('pattern.cells must be a base64 string');
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(cells);
  } catch {
    return bad('pattern.cells is not valid base64');
  }
  if (bytes.length !== width * height) bad('pattern.cells does not match width × height');
  const n = (threads as string[]).length;
  for (const b of bytes) if (b >= n) bad('pattern.cells refers to a missing thread');
  if (v.edited !== undefined && typeof v.edited !== 'boolean') bad('pattern.edited must be a boolean');
  return {
    version: 1,
    width,
    height,
    threads: threads as string[],
    symbols: symbols as string[],
    cells,
    ...(v.edited ? { edited: true } : {}),
  };
}

/** Progress is a bitset with exactly one bit per stitch of the pattern it belongs to. */
export function validateProgress(v: unknown, pattern: Pattern | null): string | null {
  if (v === null) return null;
  if (typeof v !== 'string') return bad('progress must be a base64 string or null');
  if (!pattern) return bad('progress needs a pattern');
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(v);
  } catch {
    return bad('progress is not valid base64');
  }
  if (bytes.length !== Math.ceil((pattern.width * pattern.height) / 8)) bad('progress does not match the pattern size');
  return v;
}
