// Minimal History API router: /, /new, /settings, /design/:id, /design/:id/edit, /design/:id/print
export type Route =
  | { name: 'collection' }
  | { name: 'new' }
  | { name: 'settings' }
  | { name: 'design'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'print'; id: string }
  | { name: 'not-found' };

export function parseRoute(pathname = location.pathname): Route {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts.length === 0) return { name: 'collection' };
  if (parts[0] === 'new' && parts.length === 1) return { name: 'new' };
  if (parts[0] === 'settings' && parts.length === 1) return { name: 'settings' };
  if (parts[0] === 'design' && parts[1]) {
    if (parts.length === 2) return { name: 'design', id: parts[1] };
    if (parts.length === 3 && parts[2] === 'edit') return { name: 'edit', id: parts[1] };
    if (parts.length === 3 && parts[2] === 'print') return { name: 'print', id: parts[1] };
  }
  return { name: 'not-found' };
}

export const ROUTE_CHANGE = 'routechange';

/** Navigate within the app. `path` may include a query string, e.g. /design/1?view=original. */
export function navigate(path: string, { replace = false } = {}) {
  if (path === location.pathname + location.search) return;
  sessionStorage.setItem('navigated', '1');
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  window.dispatchEvent(new Event(ROUTE_CHANGE));
}

export function back(fallback = '/') {
  // Only go back within the app; a fresh tab on a deep link has nowhere to go back to.
  if (history.length > 1 && sessionStorage.getItem('navigated')) history.back();
  else navigate(fallback);
}

/** Make same-origin <a href> clicks (including inside shadow roots) use the router. */
export function interceptLinks() {
  window.addEventListener('popstate', () => window.dispatchEvent(new Event(ROUTE_CHANGE)));
  window.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
    e.preventDefault();
    navigate(a.pathname + a.search);
  });
}
