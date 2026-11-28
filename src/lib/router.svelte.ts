// Hash router, no library. Routes: #/ (home) and #/results?q=...&cat=...
export type Route = { name: 'home' } | { name: 'results'; q: string; cat?: string };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  if (path === 'results') {
    const p = new URLSearchParams(query);
    const q = p.get('q')?.trim();
    if (q) return { name: 'results', q, cat: p.get('cat') || undefined };
  }
  return { name: 'home' };
}

export function toHash(r: Route): string {
  if (r.name === 'home') return '#/';
  const p = new URLSearchParams({ q: r.q });
  if (r.cat) p.set('cat', r.cat);
  return `#/results?${p}`;
}

export const route = $state<{ current: Route }>({
  current: parseHash(typeof location !== 'undefined' ? location.hash : ''),
});

const sync = () => { route.current = parseHash(location.hash); };

export function initRouter(): () => void {
  if (!location.hash) history.replaceState(null, '', '#/');
  sync();
  addEventListener('hashchange', sync);
  addEventListener('popstate', sync);
  return () => { removeEventListener('hashchange', sync); removeEventListener('popstate', sync); };
}

/** Push a new history entry, so the Android back button returns to the previous screen. */
export function go(r: Route): void {
  history.pushState({ app: true }, '', toHash(r));
  sync();
}

/** Back one screen; if the app was opened straight on a results page, go home instead. */
export function back(): void {
  if (history.state?.app) history.back();
  else { history.replaceState(null, '', '#/'); sync(); }
}
