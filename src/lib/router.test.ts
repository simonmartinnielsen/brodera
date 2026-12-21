import { describe, expect, test } from 'bun:test';
import { parseRoute } from './router.ts';

describe('parseRoute', () => {
  test.each([
    ['/', { name: 'collection' }],
    ['/new', { name: 'new' }],
    ['/settings', { name: 'settings' }],
    ['/design/abc', { name: 'design', id: 'abc' }],
    ['/design/abc/edit', { name: 'edit', id: 'abc' }],
    ['/design/abc/print', { name: 'print', id: 'abc' }],
    ['/design/a%20b', { name: 'design', id: 'a b' }],
    ['/design', { name: 'not-found' }],
    ['/nope', { name: 'not-found' }],
  ])('%p', (path, expected) => {
    expect(parseRoute(path)).toEqual(expected as ReturnType<typeof parseRoute>);
  });
});
