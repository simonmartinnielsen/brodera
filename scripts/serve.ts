// Local web server. Brodera itself is a static site; this is only for development and tests.
//   bun scripts/serve.ts          development: bundles on the fly, with hot reload
//   bun scripts/serve.ts --dist   serves the production build in dist/, with the headers from _headers,
//                                 the same way Cloudflare Pages does (unknown routes get index.html)
import { resolve, sep } from 'node:path';

const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOST ?? '127.0.0.1';

/** Parse Cloudflare's _headers format: a path line, then indented `Name: value` lines. */
export function parseHeaders(text: string): { path: string; headers: Record<string, string> }[] {
  const rules: { path: string; headers: Record<string, string> }[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: {} });
    else {
      const i = line.indexOf(':');
      if (i > 0 && rules.length) rules[rules.length - 1].headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
}

const matches = (rule: string, pathname: string) =>
  rule.endsWith('*') ? pathname.startsWith(rule.slice(0, -1)) : rule === pathname;

async function serveDist() {
  const root = resolve('dist');
  const rules = parseHeaders(await Bun.file(resolve(root, '_headers')).text());
  const index = Bun.file(resolve(root, 'index.html'));

  return Bun.serve({
    port,
    hostname,
    async fetch(req) {
      const { pathname } = new URL(req.url);
      let res: Response | null = null;
      try {
        const path = resolve(root, `.${decodeURIComponent(pathname)}`);
        if (path.startsWith(root + sep) && !path.endsWith(`${sep}_headers`) && (await Bun.file(path).exists()))
          res = new Response(Bun.file(path));
      } catch {
        return new Response('Bad request', { status: 400 });
      }
      res ??= new Response(index, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      for (const rule of rules)
        if (matches(rule.path, pathname)) for (const [k, v] of Object.entries(rule.headers)) res.headers.set(k, v);
      return res;
    },
  });
}

async function serveDev() {
  // Bun's HTML bundler doesn't follow `new Worker(url)`, so the worker is built on request.
  const worker = async () => {
    const out = await Bun.build({ entrypoints: ['./src/workers/pattern-worker.ts'], target: 'browser' });
    if (!out.success) throw new AggregateError(out.logs, 'Worker build failed');
    return new Response(await out.outputs[0].text(), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
  };
  return Bun.serve({
    port,
    hostname,
    routes: {
      '/pattern-worker.js': worker,
      // The manifest's icons are referenced by absolute URL, as they are in dist/.
      '/icons/:file': (req) => {
        if (!/^[\w.-]+\.png$/.test(req.params.file)) return new Response('Not found', { status: 404 });
        return new Response(Bun.file(`./public/icons/${req.params.file}`));
      },
      '/*': (await import('../index.html')).default,
    },
    development: { hmr: true, console: true },
  });
}

if (import.meta.main) {
  const server = process.argv.includes('--dist') ? await serveDist() : await serveDev();
  console.log(`Brodera running at ${server.url}`);
}
