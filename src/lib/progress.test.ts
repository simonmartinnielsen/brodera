import { describe, expect, test } from 'bun:test';
import { bytesToBase64, createPattern, decodePattern } from './pattern.ts';
import { decodeProgress, doneCounts, emptyProgress, isDone, progressFraction, setDone } from './progress.ts';

describe('progress bits', () => {
  test('set, read and count per thread', () => {
    const p = decodePattern(
      createPattern(3, 3, ['310', '310', '310', '321', '321', 'B5200', 'B5200', 'B5200', 'B5200']),
    );
    const bits = emptyProgress(9);
    expect(bits.length).toBe(2);
    setDone(bits, 0, true);
    setDone(bits, 8, true);
    setDone(bits, 3, true);
    setDone(bits, 3, false);
    expect(isDone(bits, 8)).toBe(true);
    // Palette is ordered by usage: B5200 (4), 310 (3), 321 (2).
    expect(doneCounts(p, bits)).toEqual([1, 1, 0]);
    expect(decodeProgress(bytesToBase64(bits), 9)).toEqual(bits);
    expect(decodeProgress('AAAA', 9)).toEqual(emptyProgress(9));
    expect(progressFraction(bits, 9)).toBeCloseTo(2 / 9);
  });
});
