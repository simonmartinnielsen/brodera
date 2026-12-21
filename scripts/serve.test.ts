import { expect, test } from 'bun:test';
import { parseHeaders } from './serve.ts';

test('the published headers keep a strict CSP', async () => {
  const rules = parseHeaders(await Bun.file('public/_headers').text());
  const all = rules.find((r) => r.path === '/*')!.headers;
  const csp = all['Content-Security-Policy'];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self';");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain('unsafe-eval');
  expect(all['X-Content-Type-Options']).toBe('nosniff');
  expect(all['Strict-Transport-Security']).toBeTruthy();
});
