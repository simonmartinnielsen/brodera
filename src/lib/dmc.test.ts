import { describe, expect, test } from 'bun:test';
import { closestThread, DMC_THREADS, getThread, searchThreads } from './dmc.ts';

describe('DMC palette', () => {
  test('ids are unique and hex values valid', () => {
    expect(DMC_THREADS.length).toBeGreaterThan(400);
    expect(new Set(DMC_THREADS.map((t) => t.id)).size).toBe(DMC_THREADS.length);
    for (const t of DMC_THREADS) expect(t.hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  test('exact colours map to themselves', () => {
    expect(closestThread([0, 0, 0]).id).toBe('310');
    expect(closestThread([255, 255, 255]).id).toBe('B5200');
    expect(closestThread([0xc7, 0x2b, 0x3b]).id).toBe('321');
  });

  test('near colours map to a sensible thread', () => {
    expect(closestThread([5, 5, 8]).id).toBe('310');
    expect(getThread(closestThread([250, 225, 0]).id).name).toMatch(/Canary|Lemon/);
  });

  test('search by number and name', () => {
    expect(searchThreads('310')[0].id).toBe('310');
    expect(searchThreads('salmon').every((t) => t.name.toLowerCase().includes('salmon'))).toBe(true);
  });
});
