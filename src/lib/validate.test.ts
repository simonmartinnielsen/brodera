import { expect, test } from 'bun:test';
import { DEFAULT_SETTINGS } from '../types.ts';
import { createPattern } from './pattern.ts';
import { validateName, validatePattern, validateProgress, validateSettings } from './validate.ts';

test('valid input passes and is normalised', () => {
  expect(validateName('  Rose ')).toBe('Rose');
  expect(validateSettings({ ...DEFAULT_SETTINGS, rotation: undefined })).toEqual(DEFAULT_SETTINGS);
  const pattern = createPattern(2, 1, ['310', 'B5200']);
  expect(validatePattern(pattern)).toEqual(pattern);
  expect(validateProgress('AA==', pattern)).toBe('AA==');
});

test('invalid input is refused', () => {
  const s = DEFAULT_SETTINGS;
  const bad: (() => unknown)[] = [
    () => validateName(''),
    () => validateName('x'.repeat(101)),
    () => validateSettings({ ...s, widthStitches: 9999 }),
    () => validateSettings({ ...s, rotation: 45 }),
    () => validateSettings({ ...s, fabric: 'linen' }),
    () => validateSettings({ ...s, crop: { x: 0.8, y: 0, width: 0.5, height: 1 } }),
    () => validatePattern({ ...createPattern(1, 1, ['310']), threads: ['not-a-thread'] }),
    () => validatePattern({ ...createPattern(2, 1, ['310', '310']), width: 3 }),
    () => validateProgress('AA==', null),
    () => validateProgress('AAAA', createPattern(2, 1, ['310', '310'])),
  ];
  for (const f of bad) expect(f).toThrow();
});
