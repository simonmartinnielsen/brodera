import { describe, expect, test } from 'bun:test';
import {
  addThread,
  base64ToBytes,
  bytesToBase64,
  clonePattern,
  createPattern,
  decodePattern,
  encodePattern,
  stitchCounts,
  swapThread,
} from './pattern.ts';

describe('pattern encoding', () => {
  test('base64 round trip, including large arrays', () => {
    const bytes = new Uint8Array(100_000).map((_, i) => i % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });

  test('palette is ordered by usage and decodes back', () => {
    const p = createPattern(3, 2, ['310', 'B5200', '310', '321', '310', 'B5200']);
    expect(p.threads).toEqual(['310', 'B5200', '321']);
    expect(new Set(p.symbols).size).toBe(3);
    const d = decodePattern(p);
    expect([...d.cells]).toEqual([0, 1, 0, 2, 0, 1]);
    expect(d.threads[2].name).toBe('Red');
    expect(stitchCounts(d)).toEqual([3, 2, 1]);
  });

  test('rejects mismatched sizes', () => {
    const p = createPattern(2, 1, ['310', '310']);
    expect(() => decodePattern({ ...p, width: 3 })).toThrow();
  });
});

describe('pattern editing', () => {
  const base = () => clonePattern(decodePattern(createPattern(2, 2, ['310', '310', '321', 'B5200'])));

  test('encode drops unused threads but keeps symbols', () => {
    const p = base();
    const symbols = [...p.symbols];
    p.cells[2] = 0; // paint over the only red stitch
    const out = encodePattern(p);
    expect(out.threads).toEqual(['310', 'B5200']);
    expect(out.symbols).toEqual([symbols[0], symbols[2]]);
    expect([...decodePattern(out).cells]).toEqual([0, 0, 0, 1]);
  });

  test('addThread reuses an existing slot or appends with a fresh symbol', () => {
    const p = base();
    expect(addThread(p, '321')).toBe(1);
    const slot = addThread(p, '666');
    expect(slot).toBe(3);
    expect(new Set(p.symbols).size).toBe(4);
  });

  test('swapThread replaces, or merges into an existing thread', () => {
    const p = base();
    swapThread(p, 1, '666');
    expect(p.threads[1].id).toBe('666');
    swapThread(p, 1, '310');
    expect(encodePattern(p).threads).toEqual(['310', 'B5200']);
  });
});
