// Backup files: every design with its photos in one JSON file, so designs can be moved to
// another device or browser. Imports are validated as untrusted input.
import type { DesignRecord, ImageKind, LocalDb } from './local-db.ts';
import { base64ToBytes, bytesToBase64 } from './pattern.ts';
import {
  ValidationError,
  validateDescription,
  validateName,
  validatePattern,
  validateProgress,
  validateSettings,
} from './validate.ts';

const FORMAT = 'brodera-backup';
const VERSION = 1;
/** Largest image accepted from a backup, after base64 decoding. */
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_FILE_BYTES = 1024 * 1024 * 1024;

interface BackupDesign {
  id: string;
  name: string;
  description: string;
  settings: unknown;
  pattern: unknown;
  progress: unknown;
  createdAt: number;
  updatedAt: number;
  images: Partial<Record<ImageKind, string>>;
}

export interface Backup {
  format: typeof FORMAT;
  version: typeof VERSION;
  exportedAt: number;
  designs: BackupDesign[];
}

/** Every design that isn't deleted, as a JSON file. */
export async function exportBackup(db: LocalDb): Promise<Blob> {
  const designs: BackupDesign[] = [];
  for (const d of await db.list()) {
    const images: BackupDesign['images'] = {};
    for (const kind of ['original', 'thumb', 'preview'] as const) {
      const blob = await db.image(d.id, kind);
      if (blob) images[kind] = bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
    }
    designs.push({
      id: d.id,
      name: d.name,
      description: d.description,
      settings: d.settings,
      pattern: d.pattern,
      progress: d.progress,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      images,
    });
  }
  const backup: Backup = { format: FORMAT, version: VERSION, exportedAt: Date.now(), designs };
  return new Blob([JSON.stringify(backup)], { type: 'application/json' });
}

export function backupFileName(now = new Date()): string {
  return `brodera-backup-${now.toISOString().slice(0, 10)}.json`;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const startsWith = (bytes: Uint8Array, magic: number[]) => magic.every((b, i) => bytes[i] === b);

/** Decode an image from the backup, checking by magic bytes, never by any declared type. */
function readImage(v: unknown, field: string, required: boolean): Blob | null {
  if (v === undefined && !required) return null;
  if (typeof v !== 'string') throw new ValidationError(`${field} is missing`);
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(v);
  } catch {
    throw new ValidationError(`${field} is not valid base64`);
  }
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) throw new ValidationError(`${field} is too large`);
  const type = startsWith(bytes, JPEG) ? 'image/jpeg' : startsWith(bytes, PNG) ? 'image/png' : null;
  if (!type) throw new ValidationError(`${field} is not a JPEG or PNG image`);
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type });
}

function readTime(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback;
}

interface Parsed {
  record: DesignRecord;
  images: Partial<Record<ImageKind, Blob>>;
}

function parseDesign(v: unknown, i: number): Parsed {
  const where = `design ${i + 1}`;
  if (!isObject(v)) throw new ValidationError(`${where} is not an object`);
  try {
    const id = typeof v.id === 'string' && /^[0-9a-f-]{36}$/.test(v.id) ? v.id : (crypto.randomUUID() as string);
    const pattern = v.pattern === null || v.pattern === undefined ? null : validatePattern(v.pattern);
    const now = Date.now();
    const images = isObject(v.images) ? v.images : {};
    const preview = readImage(images.preview, 'preview', false);
    const createdAt = readTime(v.createdAt, now);
    const updatedAt = readTime(v.updatedAt, createdAt);
    return {
      record: {
        id,
        name: validateName(v.name),
        description: validateDescription(v.description ?? ''),
        settings: validateSettings(v.settings),
        pattern,
        progress: validateProgress(v.progress ?? null, pattern),
        createdAt,
        updatedAt,
        previewAt: preview ? updatedAt : null,
        deletedAt: null,
      },
      images: {
        original: readImage(images.original, 'original', true)!,
        thumb: readImage(images.thumb, 'thumb', true)!,
        ...(preview ? { preview } : {}),
      },
    };
  } catch (err) {
    if (err instanceof ValidationError) throw new ValidationError(`${where}: ${err.message}`);
    throw err;
  }
}

/**
 * Read a backup and add its designs. Designs that already exist on this device are skipped, so
 * importing the same file twice is harmless. The whole file is checked before anything is written.
 */
export async function importBackup(db: LocalDb, file: Blob): Promise<{ imported: number; skipped: number }> {
  if (file.size > MAX_FILE_BYTES) throw new ValidationError('The file is too large');
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new ValidationError('The file is not a Brodera backup');
  }
  if (!isObject(data) || data.format !== FORMAT || !Array.isArray(data.designs))
    throw new ValidationError('The file is not a Brodera backup');
  if (data.version !== VERSION) throw new ValidationError('This backup was made by a newer version of Brodera');

  const parsed = data.designs.map(parseDesign);
  let imported = 0;
  let skipped = 0;
  for (const { record, images } of parsed) {
    if (await db.get(record.id)) {
      skipped++;
      continue;
    }
    await db.write(record, images);
    imported++;
  }
  return { imported, skipped };
}
