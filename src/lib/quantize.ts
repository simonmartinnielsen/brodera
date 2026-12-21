// Reduce an image to at most `maxColors` DMC threads.
// 1. Bin pixels (6 bits per channel) and weight bins by pixel count.
// 2. Weighted k-means in CIELAB (Euclidean, fast) with deterministic k-means++ seeding.
// 3. Snap each centroid to its nearest DMC thread (CIEDE2000), then assign every
//    bin to the nearest chosen thread, again by CIEDE2000.
import { type Lab, rgbToLab } from './color.ts';
import { closestThreadIndex, DMC_THREADS } from './dmc.ts';

const ITERATIONS = 10;

function dist2(a: Lab, b: Lab) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

/** Returns one DMC thread id per pixel. Transparent pixels count as white. */
export function quantizeToThreads(rgba: ArrayLike<number>, maxColors: number): string[] {
  const pixelCount = rgba.length / 4;
  const binOf = new Uint32Array(pixelCount);
  const weights = new Map<number, number>();
  for (let i = 0; i < pixelCount; i++) {
    const o = i * 4;
    const transparent = rgba[o + 3] < 128;
    const r = transparent ? 255 : rgba[o];
    const g = transparent ? 255 : rgba[o + 1];
    const b = transparent ? 255 : rgba[o + 2];
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    binOf[i] = key;
    weights.set(key, (weights.get(key) ?? 0) + 1);
  }

  const keys = [...weights.keys()];
  const w = keys.map((k) => weights.get(k)!);
  const labs: Lab[] = keys.map((k) =>
    rgbToLab([((k >> 12) << 2) + 2, (((k >> 6) & 63) << 2) + 2, ((k & 63) << 2) + 2]),
  );
  const k = Math.max(1, Math.min(maxColors, keys.length));

  // Deterministic k-means++: start with the most common colour, then repeatedly
  // take the colour with the largest weighted distance to its nearest centre.
  const centres: Lab[] = [labs[w.indexOf(Math.max(...w))]];
  const nearest = labs.map((l) => dist2(l, centres[0]));
  while (centres.length < k) {
    let best = 0;
    let bestScore = -1;
    for (let i = 0; i < labs.length; i++) {
      const score = w[i] * nearest[i];
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (bestScore <= 0) break;
    centres.push(labs[best]);
    for (let i = 0; i < labs.length; i++) nearest[i] = Math.min(nearest[i], dist2(labs[i], labs[best]));
  }

  const assign = new Int32Array(labs.length);
  for (let iter = 0; iter < ITERATIONS; iter++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < labs.length; i++) {
      let bi = 0;
      let bd = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const d = dist2(labs[i], centres[c]);
        if (d < bd) {
          bd = d;
          bi = c;
        }
      }
      assign[i] = bi;
      const s = sums[bi];
      s[0] += labs[i][0] * w[i];
      s[1] += labs[i][1] * w[i];
      s[2] += labs[i][2] * w[i];
      s[3] += w[i];
    }
    for (let c = 0; c < centres.length; c++) {
      const s = sums[c];
      if (s[3] > 0) centres[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    }
  }

  const chosen = [...new Set(centres.map((c) => closestThreadIndex(c)))];
  const threadForBin = new Map<number, string>();
  for (let i = 0; i < keys.length; i++) {
    threadForBin.set(keys[i], DMC_THREADS[closestThreadIndex(labs[i], chosen)].id);
  }

  const out = new Array<string>(pixelCount);
  for (let i = 0; i < pixelCount; i++) out[i] = threadForBin.get(binOf[i])!;
  return out;
}
