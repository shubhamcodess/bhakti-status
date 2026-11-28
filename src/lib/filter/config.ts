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
  if (!cat) return { ...base, focusGenre: 'Hindu devotional' };
  const f = cat.filter;
  return {
    ...base,
    focusGenre: f.focusGenre,
    positiveKeywords: f.positiveKeywords,
    // category negatives add to the global ones
    negativeKeywords: [...globalFilter.negativeKeywords, ...f.negativeKeywords.split(',').map((s) => s.trim())],
    threshold: f.threshold,
  };
}
