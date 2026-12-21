import { expect, test } from 'bun:test';
import { _testing, formatNumber, t } from './i18n.ts';

test('every language translates every key with the same placeholders', () => {
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const [key, text] of Object.entries(_testing.en)) {
    const da = _testing.da[key as keyof typeof _testing.en];
    expect(da, key).toBeTruthy();
    expect(placeholders(da), key).toEqual(placeholders(text));
  }
});

test('t() fills parameters', () => {
  _testing.setCurrent('da');
  expect(t('design.meta', { w: 10, h: 20, n: 3 })).toBe('10 × 20 sting · 3 farver');
  expect(formatNumber(10.5, 1)).toBe('10,5');
  _testing.setCurrent('en');
  expect(t('legend.title', { n: 4 })).toBe('Thread colors (4)');
});
