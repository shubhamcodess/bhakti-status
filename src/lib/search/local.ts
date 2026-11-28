import categories from '../../data/categories.json';

export type Category = (typeof categories)[number];

const norm = (s: string) => s.toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();

/** The category whose alias best matches the text (longest alias wins), or undefined. */
export function matchCategory(text: string): Category | undefined {
  const q = ` ${norm(text)} `;
  let best: { c: Category; len: number } | undefined;
  for (const c of categories) {
    for (const alias of [...c.aliases, c.name.en.toLowerCase(), c.name.hi]) {
      const a = norm(alias);
      if (a.length < 3 && !/[ऀ-ॿ]/.test(a)) continue;
      if (q.includes(` ${a} `) || q.includes(a)) {
        if (!best || a.length > best.len) best = { c, len: a.length };
      }
    }
  }
  return best?.c;
}

/** The YouTube query for a category tile. Deities prefer their "status" query. */
export function queryFor(c: Category): string {
  const q = c.queries as unknown as Record<string, string[] | undefined>;
  return (c.kind === 'deity' ? q.status?.[0] : undefined) ?? q.default![0];
}

export function categoryById(id?: string): Category | undefined {
  return categories.find((c) => c.id === id);
}

export const deities = categories.filter((c) => c.kind === 'deity');
export const contentTypes = categories.filter((c) => c.kind === 'content');
