import { describe, expect, test } from 'bun:test';
import { quantizeToThreads } from './quantize.ts';

function image(pixels: [number, number, number, number?][]): number[] {
  return pixels.flatMap(([r, g, b, a = 255]) => [r, g, b, a]);
}

describe('quantizeToThreads', () => {
  test('keeps distinct colours when under the limit', () => {
    const ids = quantizeToThreads(
      image([
        [0, 0, 0],
        [255, 255, 255],
        [0, 0, 0],
      ]),
      10,
    );
    expect(ids).toEqual(['310', 'B5200', '310']);
  });

  test('transparent pixels become white', () => {
    expect(quantizeToThreads(image([[0, 0, 0, 0]]), 5)).toEqual(['B5200']);
  });

  test('never exceeds the colour limit', () => {
    const gradient: [number, number, number][] = [];
    for (let i = 0; i < 256; i++) gradient.push([i, (i * 7) % 256, 255 - i]);
    for (const limit of [1, 2, 5, 12]) {
      const ids = quantizeToThreads(image(gradient), limit);
      expect(new Set(ids).size).toBeLessThanOrEqual(limit);
      expect(ids).toHaveLength(256);
    }
  });

  test('a small accent colour survives', () => {
    const px: [number, number, number][] = Array.from({ length: 200 }, () => [240, 240, 240]);
    px.push([200, 20, 40], [200, 20, 40]);
    const ids = quantizeToThreads(image(px), 2);
    expect(new Set(ids).size).toBe(2);
    expect(ids.at(-1)).not.toBe(ids[0]);
  });

  test('is deterministic', () => {
    const px = image(Array.from({ length: 500 }, (_, i) => [(i * 37) % 256, (i * 11) % 256, (i * 3) % 256]));
    expect(quantizeToThreads(px, 6)).toEqual(quantizeToThreads(px, 6));
  });
});
