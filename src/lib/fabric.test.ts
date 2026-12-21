import { expect, test } from 'bun:test';
import { finishedSizeCm, skeinsNeeded } from './fabric.ts';

test('finished size', () => {
  expect(finishedSizeCm(140, 'aida14')).toBeCloseTo(25.4);
  expect(finishedSizeCm(180, 'aida18')).toBeCloseTo(25.4);
});

test('skein estimate is in the usual range of ~1,500-2,000 stitches per skein on 14-count', () => {
  expect(skeinsNeeded(0, 'aida14')).toBe(0);
  expect(skeinsNeeded(1, 'aida14')).toBe(1);
  expect(skeinsNeeded(1500, 'aida14')).toBe(1);
  expect(skeinsNeeded(2100, 'aida14')).toBe(2);
  // Coarser fabric and more strands use more floss per stitch.
  expect(skeinsNeeded(5000, 'aida11')).toBeGreaterThan(skeinsNeeded(5000, 'aida14'));
});
