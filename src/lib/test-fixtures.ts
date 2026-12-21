// Shared fixtures for unit tests.
import { IDBFactory } from 'fake-indexeddb';
import { LocalDb } from './local-db.ts';

/** A fresh, empty database in memory. */
export const memoryDb = () => LocalDb.open('test', new IDBFactory());

/** Not decodable, but with the right magic bytes, which is all storage and import check. */
export const fakeJpeg = (extra = 0) =>
  new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, extra])], { type: 'image/jpeg' });
export const fakePng = () =>
  new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])], { type: 'image/png' });
