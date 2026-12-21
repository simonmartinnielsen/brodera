import { expect, test } from 'bun:test';
import { createPattern } from './pattern.ts';
import { fakeJpeg, fakePng, memoryDb } from './test-fixtures.ts';

test('create, list, read and images', async () => {
  const db = await memoryDb();
  const rose = await db.create({ name: 'Rose', description: 'red', image: fakeJpeg(1), thumb: fakeJpeg(2) });
  await new Promise((r) => setTimeout(r, 2));
  const tulip = await db.create({ name: 'Tulip', description: '', image: fakeJpeg(), thumb: fakeJpeg() });

  expect((await db.list()).map((d) => d.name)).toEqual(['Tulip', 'Rose']);
  expect(await db.get(rose.id)).toEqual(rose);
  expect(rose.pattern).toBeNull();
  expect(rose.settings.widthStitches).toBe(60);

  const image = await db.image(rose.id, 'original');
  expect(image?.type).toBe('image/jpeg');
  expect([...new Uint8Array(await image!.arrayBuffer())]).toEqual([0xff, 0xd8, 0xff, 0xe0, 1]);
  expect(await db.image(tulip.id, 'preview')).toBeNull();
  expect(await db.get('missing')).toBeNull();
});

test('pattern, settings and preview round trip; a new pattern resets progress', async () => {
  const db = await memoryDb();
  const d = await db.create({ name: 'Rose', description: '', image: fakeJpeg(), thumb: fakeJpeg() });
  const pattern = createPattern(3, 3, Array(9).fill('310'));
  const settings = { ...d.settings, widthStitches: 20, rotation: 90 as const };

  const saved = await db.update(d.id, { settings, pattern }, fakePng());
  expect(saved?.pattern).toEqual(pattern);
  expect(saved?.settings).toEqual(settings);
  expect(saved?.previewAt).toBeNumber();
  expect((await db.image(d.id, 'preview'))?.type).toBe('image/png');

  expect((await db.update(d.id, { progress: 'AQA=' }))?.progress).toBe('AQA=');
  // Painting keeps the size, so the caller carries progress over...
  expect((await db.update(d.id, { pattern, progress: 'AQA=' }))?.progress).toBe('AQA=');
  // ...but a new pattern on its own starts from scratch.
  expect((await db.update(d.id, { pattern }))?.progress).toBeNull();
  expect(await db.update('missing', { name: 'x' })).toBeNull();
});

test('delete hides the design until it is restored, and purge removes it for good', async () => {
  const db = await memoryDb();
  const d = await db.create({ name: 'Rose', description: '', image: fakeJpeg(), thumb: fakeJpeg() });

  expect(await db.delete(d.id)).toBe(true);
  expect(await db.delete(d.id)).toBe(false);
  expect(await db.list()).toEqual([]);
  expect(await db.get(d.id)).toBeNull();
  expect(await db.update(d.id, { name: 'x' })).toBeNull();

  expect((await db.restore(d.id))?.name).toBe('Rose');
  expect(await db.restore(d.id)).toBeNull();
  expect(await db.list()).toHaveLength(1);

  await db.delete(d.id);
  expect(await db.purge(0)).toEqual([]); // deleted after `before`: kept
  expect(await db.purge(Date.now() + 1)).toEqual([d.id]);
  expect(await db.get(d.id, { withDeleted: true })).toBeNull();
  expect(await db.image(d.id, 'original')).toBeNull();
});
