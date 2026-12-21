// Generates the app icons (a cross-stitched heart) as PNGs in public/icons.
// Run with: bun scripts/make-icons.ts
import { deflateSync } from 'node:zlib';

const HEART = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
const BG = [251, 246, 238];
const GRID = [226, 216, 200];
const THREAD = [199, 43, 59];

function render(size: number, padding: number): Uint8Array {
  const cols = HEART[0].length;
  const cell = (size * (1 - 2 * padding)) / cols;
  const ox = (size - cell * cols) / 2;
  const oy = (size - cell * HEART.length) / 2 + cell * 0.3;
  const px = new Uint8Array(size * size * 4);
  const thick = cell * 0.17;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = BG;
      const cx = (x + 0.5 - ox) / cell;
      const cy = (y + 0.5 - oy) / cell;
      const fx = cx - Math.floor(cx);
      const fy = cy - Math.floor(cy);
      // Faint Aida grid across the whole icon.
      if (Math.min(fx, 1 - fx, fy, 1 - fy) * cell < Math.max(1, size / 512)) color = GRID;
      const row = HEART[Math.floor(cy)];
      if (row?.[Math.floor(cx)] === 'X') {
        // An X stitch: distance to either diagonal of the cell, inset a little.
        const d = Math.min(Math.abs(fx - fy), Math.abs(fx + fy - 1)) * cell * Math.SQRT1_2;
        const inset = Math.min(fx, 1 - fx, fy, 1 - fy) * cell;
        if (inset > cell * 0.08) {
          const a = Math.max(0, Math.min(1, thick - d + 0.5));
          color = color.map((c, i) => Math.round(c * (1 - a) + THREAD[i] * a));
        }
      }
      px.set([...color, 255], (y * size + x) * 4);
    }
  }
  return px;
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function png(size: number, rgba: Uint8Array): Uint8Array {
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, size);
  v.setUint32(4, size);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const raw = new Uint8Array(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) raw.set(rgba.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ];
  return Buffer.concat(parts);
}

const targets = [
  ['icon-192.png', 192, 0.12],
  ['icon-512.png', 512, 0.12],
  // Maskable icons may be cropped to a circle: keep the motif in the inner 80%.
  ['icon-maskable-512.png', 512, 0.22],
  ['apple-touch-icon.png', 180, 0.12],
  ['favicon-48.png', 48, 0.04],
] as const;

for (const [name, size, padding] of targets) {
  await Bun.write(`public/icons/${name}`, png(size, render(size, padding)));
  console.log(`public/icons/${name}`);
}
