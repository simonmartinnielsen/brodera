import { expect, test } from 'bun:test';
import { SYMBOLS } from './symbols.ts';

test('symbols are unique single characters, enough for a large palette', () => {
  expect(new Set(SYMBOLS).size).toBe(SYMBOLS.length);
  expect(SYMBOLS.length).toBeGreaterThanOrEqual(60);
  for (const s of SYMBOLS) expect([...s]).toHaveLength(1);
});
