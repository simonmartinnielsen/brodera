import type { Fabric } from './lib/fabric.ts';

export type Rotation = 0 | 90 | 180 | 270;

/** Crop rectangle as fractions (0-1) of the rotated photo. */
export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How a photo becomes a pattern. */
export interface PatternSettings {
  rotation: Rotation;
  crop: Crop | null; // null = the whole photo
  widthStitches: number; // Pattern width; height follows the image's aspect ratio
  maxColors: number; // Upper bound on DMC threads
  grayscale: boolean;
  fabric: Fabric;
}

/**
 * A cross-stitch chart. `cells` holds one palette index per stitch (row-major),
 * base64-encoded; `threads[i]` is the DMC number for index i and `symbols[i]` its chart symbol.
 */
export interface Pattern {
  version: 1;
  width: number;
  height: number;
  threads: string[];
  symbols: string[];
  cells: string;
  /** Set once stitches have been edited by hand; regenerating would discard the edits. */
  edited?: boolean;
}

/** What the collection needs. */
export interface DesignSummary {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  thumbUrl: string;
  hasPattern: boolean;
}

export interface Design extends DesignSummary {
  description: string;
  settings: PatternSettings;
  pattern: Pattern | null;
  /** Stitched cells as a base64 bitset, one bit per cell. */
  progress: string | null;
  imageUrl: string;
  /** The photo at one pixel per stitch, before thread matching. */
  previewUrl: string | null;
}

export const LIMITS = {
  widthStitches: { min: 10, max: 250 },
  maxColors: { min: 2, max: 50 },
} as const;

export const DEFAULT_SETTINGS: PatternSettings = {
  rotation: 0,
  crop: null,
  widthStitches: 60,
  maxColors: 16,
  grayscale: false,
  fabric: 'aida14',
};
