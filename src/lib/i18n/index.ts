import en from './en.json';
import hi from './hi.json';

export type Lang = 'en' | 'hi';
export type Key = keyof typeof en;

const dicts: Record<Lang, Record<string, string>> = { en, hi };

/** Hindi first when the system locale is Hindi, English otherwise. */
export function detectLang(locales: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []): Lang {
  const first = (locales[0] ?? 'en').toLowerCase();
  return first === 'hi' || first.startsWith('hi-') ? 'hi' : 'en';
}

let current: Lang = detectLang();
const listeners = new Set<() => void>();

export function getLang(): Lang { return current; }
export function setLang(l: Lang): void { current = l; listeners.forEach((f) => f()); }
export function onLangChange(f: () => void): () => void { listeners.add(f); return () => listeners.delete(f); }

/** Look up a string; falls back to English, then to the key itself. */
export function t(key: Key | (string & {}), lang: Lang = current, vars?: Record<string, string | number>): string {
  let s = dicts[lang][key] ?? dicts.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
