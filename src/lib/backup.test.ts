import { expect, test } from 'bun:test';
import { backupFileName, exportBackup, importBackup } from './backup.ts';
import { createPattern } from './pattern.ts';
import { fakeJpeg, fakePng, memoryDb } from './test-fixtures.ts';

async function seeded() {
  const db = await memoryDb();
  const d = await db.create({ name: 'Rose', description: 'red', image: fakeJpeg(1), thumb: fakeJpeg(2) });
  await db.update(d.id, { pattern: createPattern(3, 3, Array(9).fill('310')), progress: 'AQA=' }, fakePng());
  const gone = await db.create({ name: 'Deleted', description: '', image: fakeJpeg(), thumb: fakeJpeg() });
  await db.delete(gone.id);
  return { db, id: d.id };
}

test('export and import round trip to another device', async () => {
  const { db, id } = await seeded();
  const file = await exportBackup(db);
  const other = await memoryDb();

  expect(await importBackup(other, file)).toEqual({ imported: 1, skipped: 0 });
  const copy = (await other.get(id))!;
  const original = (await db.get(id))!;
  expect(copy).toEqual({ ...original, deletedAt: null, previewAt: original.updatedAt });
  for (const kind of ['original', 'thumb', 'preview'] as const) {
    const a = new Uint8Array(await (await db.image(id, kind))!.arrayBuffer());
    const b = new Uint8Array(await (await other.image(id, kind))!.arrayBuffer());
    expect(b).toEqual(a);
  }

  // Importing the same file again changes nothing.
  expect(await importBackup(other, file)).toEqual({ imported: 0, skipped: 1 });
  expect(await other.list()).toHaveLength(1);
});

test('a broken or tampered backup is refused before anything is written', async () => {
  const { db } = await seeded();
  const backup = JSON.parse(await (await exportBackup(db)).text());
  const json = (v: unknown) => new Blob([JSON.stringify(v)]);
  const withDesign = (patch: Record<string, unknown>) =>
    json({
      ...backup,
      designs: [
        { ...backup.designs[0], id: crypto.randomUUID() },
        { ...backup.designs[0], ...patch },
      ],
    });
  const bad = [
    new Blob(['not json']),
    json({ hello: 'world' }),
    json({ ...backup, version: 99 }),
    withDesign({ name: '' }),
    withDesign({ settings: { ...backup.designs[0].settings, widthStitches: 9999 } }),
    withDesign({ pattern: { ...backup.designs[0].pattern, threads: ['not-a-thread'] } }),
    withDesign({ progress: 'AQ==' }),
    withDesign({ images: { ...backup.designs[0].images, original: btoa('<svg onload=alert(1)>') } }),
    withDesign({ images: { thumb: backup.designs[0].images.thumb } }),
  ];
  for (const file of bad) {
    const other = await memoryDb();
    await expect(importBackup(other, file)).rejects.toThrow();
    expect(await other.list()).toEqual([]);
  }
});

test('backup file name carries the date', () => {
  expect(backupFileName(new Date('2026-12-21T10:00:00Z'))).toBe('brodera-backup-2026-12-21.json');
});
