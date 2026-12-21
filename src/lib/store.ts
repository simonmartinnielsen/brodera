// App state on top of the local database. Components subscribe to the 'change' event
// (see StoreController). The collection holds summaries; full designs load on demand.
// Images are shown through object URLs, created once per image version and revoked when replaced.
import type { Design, DesignSummary, Pattern, PatternSettings } from '../types.ts';
import { exportBackup, importBackup } from './backup.ts';
import { type DesignPatch, type DesignRecord, type ImageKind, LocalDb } from './local-db.ts';

/** Ask the browser not to evict our data under storage pressure. Safe to call repeatedly. */
export async function persistStorage(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

class DesignStore extends EventTarget {
  designs: DesignSummary[] = [];
  isLoading = true;
  error: string | null = null;
  private dbPromise: Promise<LocalDb> | null = null;
  private details = new Map<string, Design>();
  private inflight = new Map<string, Promise<Design | null>>();
  /** `${id}/${kind}` → the object URL for one version of that image. */
  private urls = new Map<string, { version: number; url: string }>();

  private emit() {
    this.dispatchEvent(new Event('change'));
  }

  private db(): Promise<LocalDb> {
    this.dbPromise ??= LocalDb.open();
    return this.dbPromise;
  }

  private async url(id: string, kind: ImageKind, version: number): Promise<string> {
    const key = `${id}/${kind}`;
    const cached = this.urls.get(key);
    if (cached?.version === version) return cached.url;
    const blob = await (await this.db()).image(id, kind);
    if (cached) URL.revokeObjectURL(cached.url);
    const url = blob ? URL.createObjectURL(blob) : '';
    this.urls.set(key, { version, url });
    return url;
  }

  private forget(id: string) {
    for (const kind of ['original', 'thumb', 'preview'] as const) {
      const cached = this.urls.get(`${id}/${kind}`);
      if (cached) URL.revokeObjectURL(cached.url);
      this.urls.delete(`${id}/${kind}`);
    }
    this.details.delete(id);
  }

  private async summary(r: DesignRecord): Promise<DesignSummary> {
    return {
      id: r.id,
      name: r.name,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      thumbUrl: await this.url(r.id, 'thumb', r.createdAt),
      hasPattern: r.pattern !== null,
    };
  }

  private async design(r: DesignRecord): Promise<Design> {
    return {
      ...(await this.summary(r)),
      description: r.description,
      settings: r.settings,
      pattern: r.pattern,
      progress: r.progress,
      imageUrl: await this.url(r.id, 'original', r.createdAt),
      previewUrl: r.previewAt === null ? null : await this.url(r.id, 'preview', r.previewAt),
    };
  }

  private async put(r: DesignRecord | null): Promise<Design> {
    if (!r) throw new Error('Design not found');
    const design = await this.design(r);
    this.details.set(design.id, design);
    const { id, name, createdAt, updatedAt, thumbUrl, hasPattern } = design;
    const summary: DesignSummary = { id, name, createdAt, updatedAt, thumbUrl, hasPattern };
    const i = this.designs.findIndex((d) => d.id === design.id);
    if (i === -1) this.designs = [summary, ...this.designs].sort((a, b) => b.createdAt - a.createdAt);
    else this.designs = this.designs.map((d) => (d.id === design.id ? summary : d));
    this.emit();
    return design;
  }

  /** Open the database and load the collection. Designs deleted in an earlier visit are purged. */
  async start() {
    try {
      await (await this.db()).purge(Date.now() - 60_000);
    } catch (err) {
      console.warn('Could not purge deleted designs:', err);
    }
    await this.load();
  }

  async load() {
    this.isLoading = true;
    this.error = null;
    this.emit();
    try {
      const records = await (await this.db()).list();
      this.designs = await Promise.all(records.map((r) => this.summary(r)));
    } catch (err) {
      console.error('Error loading designs:', err);
      this.error = err instanceof Error ? err.message : String(err);
    } finally {
      this.isLoading = false;
      this.emit();
    }
  }

  /** Cached full design, or null while it loads (see fetch). */
  get(id: string): Design | null {
    return this.details.get(id) ?? null;
  }

  /** Load a full design once; later calls share the request. */
  fetch(id: string): Promise<Design | null> {
    const cached = this.details.get(id);
    if (cached) return Promise.resolve(cached);
    let p = this.inflight.get(id);
    if (!p) {
      p = this.db()
        .then((db) => db.get(id))
        .then((r) => (r ? this.put(r) : null))
        .catch((err) => {
          console.error('Error loading design:', err);
          return null;
        })
        .finally(() => {
          this.inflight.delete(id);
          this.emit();
        });
      this.inflight.set(id, p);
    }
    return p;
  }

  isFetching(id: string) {
    return this.inflight.has(id);
  }

  /** The original photo, for pattern generation. */
  async photo(id: string): Promise<Blob> {
    const blob = await (await this.db()).image(id, 'original');
    if (!blob) throw new Error('The photo for this design is missing');
    return blob;
  }

  async add(data: { name: string; description: string; image: Blob; thumb: Blob }): Promise<Design> {
    const design = await this.put(await (await this.db()).create(data));
    void persistStorage();
    return design;
  }

  async update(id: string, patch: DesignPatch): Promise<Design> {
    return this.put(await (await this.db()).update(id, patch));
  }

  /** Save a freshly generated pattern with its settings and preview image. */
  async savePattern(id: string, settings: PatternSettings, pattern: Pattern, preview: Blob): Promise<Design> {
    return this.put(await (await this.db()).update(id, { settings, pattern }, preview));
  }

  async restore(id: string): Promise<Design> {
    return this.put(await (await this.db()).restore(id));
  }

  async remove(id: string) {
    await (await this.db()).delete(id);
    this.forget(id);
    this.designs = this.designs.filter((d) => d.id !== id);
    this.emit();
  }

  async exportAll(): Promise<Blob> {
    return exportBackup(await this.db());
  }

  async importFile(file: Blob) {
    const result = await importBackup(await this.db(), file);
    if (result.imported) void persistStorage();
    await this.load();
    return result;
  }
}

export const designStore = new DesignStore();
