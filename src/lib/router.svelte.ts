// Hash router, no library. Tab roots are #/today, #/reels, #/search, #/saved.
export const TABS = ['today', 'reels', 'search', 'saved'] as const;
export type Tab = (typeof TABS)[number];

export function parseHash(hash: string): Tab {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (TABS as readonly string[]).includes(name) ? (name as Tab) : 'today';
}

export const route = $state<{ tab: Tab }>({ tab: parseHash(typeof location !== 'undefined' ? location.hash : '') });

export function initRouter(): () => void {
  const sync = () => { route.tab = parseHash(location.hash); };
  if (!location.hash) history.replaceState(null, '', '#/today');
  sync();
  addEventListener('hashchange', sync);
  return () => removeEventListener('hashchange', sync);
}

/**
 * Android back: from Today the system back exits the app; from any other tab it returns to Today.
 * Leaving Today pushes one history entry, moving between other tabs replaces it.
 */
export function goTab(tab: Tab): void {
  if (tab === route.tab) return;
  const url = `#/${tab}`;
  if (route.tab === 'today') location.hash = url;
  else if (tab === 'today') history.back();
  else location.replace(url);
}
