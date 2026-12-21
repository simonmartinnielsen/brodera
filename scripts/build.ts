// Production build into dist/: the app, the pattern worker, the service worker and public/.
// The service worker gets the list of files to precache, so the app works offline after one visit.
import { cp, readdir, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';

const DIST = 'dist';
/** Files the service worker must not precache: itself, and Cloudflare's config. */
const NOT_PRECACHED = new Set(['sw.js', '_headers', 'index.html']);

async function build(config: Parameters<typeof Bun.build>[0]) {
  const out = await Bun.build({ minify: true, target: 'browser', ...config });
  if (!out.success) throw new AggregateError(out.logs, `Build failed: ${config.entrypoints.join(', ')}`);
}

async function files(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries.filter((e) => e.isFile()).map((e) => relative(DIST, join(e.parentPath, e.name)));
}

await rm(DIST, { recursive: true, force: true });
await build({
  entrypoints: ['./index.html'],
  outdir: DIST,
  publicPath: '/',
  define: { 'process.env.NODE_ENV': '"production"' },
});
await build({ entrypoints: ['./src/workers/pattern-worker.ts'], outdir: DIST, naming: 'pattern-worker.js' });
await cp('public', DIST, { recursive: true });

const precache = [
  '/',
  ...(await files(DIST))
    .filter((f) => !NOT_PRECACHED.has(f) && !f.startsWith('.'))
    .map((f) => `/${f.split('\\').join('/')}`)
    .sort(),
];
// Hashed file names change with their content, so the list (plus index.html) identifies the build.
const buildId = new Bun.CryptoHasher('sha256')
  .update(precache.join('\n'))
  .update(await Bun.file(join(DIST, 'index.html')).text())
  .update(await Bun.file(join(DIST, 'pattern-worker.js')).text())
  .digest('hex')
  .slice(0, 12);

await build({
  entrypoints: ['./src/workers/sw.ts'],
  outdir: DIST,
  naming: 'sw.js',
  define: { PRECACHE: JSON.stringify(precache), BUILD_ID: JSON.stringify(buildId) },
});

console.log(`Built ${DIST}/ (build ${buildId}, ${precache.length} files precached)`);
