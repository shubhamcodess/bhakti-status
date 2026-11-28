import categories from '../../data/categories.json';
import channels from '../../data/channels.json';
import globalFilter from '../../data/filter.json';
import type { FilterConfig } from './engine';

type Category = (typeof categories)[number];

/** Global devotional signals + channel lists, merged under one category's own filter block. */
export function configFor(categoryId?: string): FilterConfig {
  const base: FilterConfig = {
    devotionalSignals: globalFilter.devotionalSignals,
    negativeKeywords: globalFilter.negativeKeywords,
    clickbaitPhrases: globalFilter.clickbaitPhrases,
    whitelistedChannels: channels.trusted,
    blacklistedChannels: channels.blocked,
    threshold: globalFilter.threshold,
  };
  const cat = categories.find((c: Category) => c.id === categoryId);
  if (!cat) {
    // Global mode (search with no category): a signal alone is not enough, a deity keyword is needed too.
    const deities = categories.filter((c: Category) => c.kind === 'deity');
    const union = (pick: (c: Category) => string | undefined) =>
      [...new Set(deities.flatMap((c) => (pick(c) ?? '').split(',').map((s) => s.trim()).filter(Boolean)))];
    return {
      ...base,
      focusGenre: 'Hindu devotional',
      positiveKeywords: union((c) => c.filter.positiveKeywords),
      ambiguousKeywords: union((c) => (c.filter as { ambiguousKeywords?: string }).ambiguousKeywords),
      threshold: globalFilter.globalThreshold,
    };
  }
  const f = cat.filter as typeof cat.filter & { ambiguousKeywords?: string };
  return {
    ...base,
    focusGenre: f.focusGenre,
    positiveKeywords: f.positiveKeywords,
    ambiguousKeywords: f.ambiguousKeywords,
    // category negatives add to the global ones
    negativeKeywords: [...globalFilter.negativeKeywords, ...f.negativeKeywords.split(',').map((s) => s.trim())],
    threshold: f.threshold,
  };
}
