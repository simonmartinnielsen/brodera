// Designs and their photos, stored in IndexedDB on this device. Nothing leaves the browser.
// Images are stored as ArrayBuffers with their MIME type rather than as Blobs: every browser,
// including older mobile Safari, can store an ArrayBuffer.
import { DEFAULT_SETTINGS, type Pattern, type PatternSettings } from '../types.ts';

export interface DesignRecord {
  id: string;
  name: string;
  description: string;
  settings: PatternSettings;
  pattern: Pattern | null;
  /** Stitched cells as a base64 bitset, one bit per cell. */
  progress: string | null;
  createdAt: number;
  updatedAt: number;
  /** When the preview image was last saved, or null if there is none. */
  previewAt: number | null;
  /** Set while a deleted design can still be restored. */
  deletedAt: number | null;
}

export type ImageKind = 'original' | 'thumb' | 'preview';

export interface DesignPatch {
  name?: string;
  description?: string;
  settings?: PatternSettings;
  pattern?: Pattern;
  progress?: string | null;
}

interface StoredImage {
  type: string;
  data: ArrayBuffer;
}

const DESIGNS = 'designs';
const IMAGES = 'images';
const imageKey = (id: string, kind: ImageKind) => `${id}/${kind}`;

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function committed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
  });
}

async function toStored(blob: Blob): Promise<StoredImage> {
  return { type: blob.type, data: await blob.arrayBuffer() };
}

export class LocalDb {
  private constructor(private db: IDBDatabase) {}

  static open(name = 'brodera', factory: IDBFactory = indexedDB): Promise<LocalDb> {
    return new Promise((resolve, reject) => {
      const req = factory.open(name, 1);
      // Schema changes: bump the version and add a step here; never change an earlier step.
      req.onupgradeneeded = (e) => {
        const db = req.result;
        if (e.oldVersion < 1) {
          db.createObjectStore(DESIGNS, { keyPath: 'id' });
          db.createObjectStore(IMAGES);
        }
      };
      req.onsuccess = () => resolve(new LocalDb(req.result));
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Close other Brodera tabs and try again'));
    });
  }

  close() {
    this.db.close();
  }

  /** Designs that aren't deleted, newest first. */
  async list(): Promise<DesignRecord[]> {
    const all = await done(this.db.transaction(DESIGNS).objectStore(DESIGNS).getAll() as IDBRequest<DesignRecord[]>);
    return all.filter((d) => d.deletedAt === null).sort((a, b) => b.createdAt - a.createdAt);
  }

  /** A design, including a deleted one if `withDeleted` is set. */
  async get(id: string, { withDeleted = false } = {}): Promise<DesignRecord | null> {
    const d = (await done(this.db.transaction(DESIGNS).objectStore(DESIGNS).get(id))) as DesignRecord | undefined;
    return d && (withDeleted || d.deletedAt === null) ? d : null;
  }

  async image(id: string, kind: ImageKind): Promise<Blob | null> {
    const img = (await done(this.db.transaction(IMAGES).objectStore(IMAGES).get(imageKey(id, kind)))) as
      | StoredImage
      | undefined;
    return img ? new Blob([img.data], { type: img.type }) : null;
  }

  async create(data: { name: string; description: string; image: Blob; thumb: Blob }): Promise<DesignRecord> {
    const now = Date.now();
    const record: DesignRecord = {
      id: crypto.randomUUID(),
      name: data.name,
      description: data.description,
      settings: { ...DEFAULT_SETTINGS },
      pattern: null,
      progress: null,
      createdAt: now,
      updatedAt: now,
      previewAt: null,
      deletedAt: null,
    };
    await this.write(record, { original: data.image, thumb: data.thumb });
    return record;
  }

  /** Write a whole record and any images given, in one transaction (also used by import). */
  async write(record: DesignRecord, images: Partial<Record<ImageKind, Blob>>): Promise<void> {
    // Read the blobs first: a transaction closes if it waits on anything but its own requests.
    const stored = await Promise.all(
      Object.entries(images).map(async ([kind, blob]) => [kind as ImageKind, await toStored(blob)] as const),
    );
    const tx = this.db.transaction([DESIGNS, IMAGES], 'readwrite');
    tx.objectStore(DESIGNS).put(record);
    for (const [kind, img] of stored) tx.objectStore(IMAGES).put(img, imageKey(record.id, kind));
    await committed(tx);
  }

  /** Change a design. A new pattern resets stitching progress unless the patch carries it over. */
  async update(id: string, patch: DesignPatch, preview?: Blob): Promise<DesignRecord | null> {
    const img = preview ? await toStored(preview) : null;
    const tx = this.db.transaction([DESIGNS, IMAGES], 'readwrite');
    const store = tx.objectStore(DESIGNS);
    const current = (await done(store.get(id))) as DesignRecord | undefined;
    if (!current || current.deletedAt !== null) {
      tx.abort();
      return null;
    }
    const now = Date.now();
    const next: DesignRecord = { ...current, updatedAt: now };
    if (patch.name !== undefined) next.name = patch.name;
    if (patch.description !== undefined) next.description = patch.description;
    if (patch.settings !== undefined) next.settings = patch.settings;
    if (patch.pattern !== undefined) {
      next.pattern = patch.pattern;
      next.progress = null;
    }
    if (patch.progress !== undefined) next.progress = patch.progress;
    if (img) {
      tx.objectStore(IMAGES).put(img, imageKey(id, 'preview'));
      next.previewAt = now;
    }
    store.put(next);
    await committed(tx);
    return next;
  }

  /** Soft delete: the design disappears but can be restored until it is purged. */
  async delete(id: string): Promise<boolean> {
    return this.setDeleted(id, Date.now());
  }

  async restore(id: string): Promise<DesignRecord | null> {
    return (await this.setDeleted(id, null)) ? this.get(id) : null;
  }

  private async setDeleted(id: string, deletedAt: number | null): Promise<boolean> {
    const tx = this.db.transaction(DESIGNS, 'readwrite');
    const store = tx.objectStore(DESIGNS);
    const current = (await done(store.get(id))) as DesignRecord | undefined;
    if (!current || (current.deletedAt === null) === (deletedAt === null)) {
      tx.abort();
      return false;
    }
    store.put({ ...current, deletedAt });
    await committed(tx);
    return true;
  }

  /** Permanently remove designs deleted before `before`, with their images. */
  async purge(before: number): Promise<string[]> {
    const tx = this.db.transaction([DESIGNS, IMAGES], 'readwrite');
    const all = (await done(tx.objectStore(DESIGNS).getAll())) as DesignRecord[];
    const gone = all.filter((d) => d.deletedAt !== null && d.deletedAt < before).map((d) => d.id);
    for (const id of gone) {
      tx.objectStore(DESIGNS).delete(id);
      for (const kind of ['original', 'thumb', 'preview'] as const) tx.objectStore(IMAGES).delete(imageKey(id, kind));
    }
    await committed(tx);
    return gone;
  }
}
