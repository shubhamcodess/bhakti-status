/**
 * Relevance filter engine.
 *
 * Ported from Focusify (MIT): scripts/logic-engine.js, `FocusifyLogicEngine.evaluate`
 * https://github.com/shubhamcodess/focusify-yt
 *
 * Scoring is identical to the original, except:
 *  - `educationalSignals` is now `devotionalSignals` (same +10 boost, same clickbait exemption).
 *  - reason strings say "Devotional" instead of "Educational".
 *  - Trusted and blocked channels match on the WHOLE normalised channel name (no substring in
 *    either direction), so short names like "TV" or "Bhakti" cannot match by accident.
 *  - A trusted channel no longer skips the negative keywords: a blocked word still drops the video.
 *  - `ambiguousKeywords` (see FilterConfig).
 *
 * The engine holds no topic vocabulary. Every word list comes from the config
 * (see src/data/categories.json and src/data/channels.json).
 */

export type WordList = string | string[] | undefined | null;

export interface FilterConfig {
  focusGenre?: string;
  positiveKeywords?: WordList;
  /**
   * Names that are also common words or personal names (ram, uma, sai ...). They count like
   * positive keywords, but only when a devotional signal is also present, and they never feed
   * the stem-overlap or topic-word boosts. (Deviation from the Focusify original.)
   */
  ambiguousKeywords?: WordList;
  negativeKeywords?: WordList;
  whitelistedChannels?: WordList;
  blacklistedChannels?: WordList;
  /** Words that signal on-topic content in any category (bhajan, aarti, chalisa ...). */
  devotionalSignals?: WordList;
  clickbaitPhrases?: WordList;
  threshold?: number;
  blockClickbait?: boolean;
}

export interface Verdict {
  score: number;
  allow: boolean;
  reason: string;
  engine: 'logic' | 'whitelist' | 'blacklist';
  positiveMatches: string[];
  negativeMatches: string[];
  confident?: boolean;
}

const STOPWORDS = new Set([
  'and', 'the', 'for', 'with', 'from', 'into', 'about', 'your', 'you',
  'how', 'why', 'what', 'this', 'that', 'are', 'not', 'best', 'new', 'all',
]);

export function normalizeList(input: WordList): string[] {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.map((s) => String(s).toLowerCase().trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input.split(',').map((s) => s.toLowerCase().trim()).filter(Boolean);
  }
  return [];
}

/** Lowercase, trim and collapse whitespace, for whole-name channel comparison. */
export function normalizeName(name: string): string {
  return String(name).toLowerCase().replace(/\s+/g, ' ').trim();
}

export function containsKeyword(text: string, keyword: string): boolean {
  if (!text || !keyword) return false;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:^|\\s|[^a-zA-Z0-9])${escaped}(?:$|\\s|[^a-zA-Z0-9])`, 'i');
  return regex.test(text);
}

export function tokenize(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/i).filter((t) => t.length > 2);
}

/** Light suffix stripping so "bhajans"/"bhajan", "aartis"/"aarti" line up. */
export function stem(word: string): string {
  let w = String(word).toLowerCase();
  for (const suf of ['ations', 'ation', 'ings', 'ing', 'ics', 'ic', 'ies', 'es', 'ed', 's', 'ly']) {
    if (w.length > suf.length + 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length);
      break;
    }
  }
  return w;
}

export function stemSet(text: string): Set<string> {
  return new Set(tokenize(text).filter((t) => !STOPWORDS.has(t)).map(stem));
}

export function evaluate(title = '', channel = '', config: FilterConfig = {}): Verdict {
  const focusGenre = (config.focusGenre || '').trim();
  const positiveKeywords = normalizeList(config.positiveKeywords);
  const negativeKeywords = normalizeList(config.negativeKeywords);
  const whitelistedChannels = normalizeList(config.whitelistedChannels).map(normalizeName);
  const blacklistedChannels = normalizeList(config.blacklistedChannels).map(normalizeName);
  const ambiguousKeywords = normalizeList(config.ambiguousKeywords);
  const threshold = Number(config.threshold ?? 40);
  const blockClickbait = Boolean(config.blockClickbait ?? true);
  const devotionalSignals = normalizeList(config.devotionalSignals);
  const clickbaitPhrases = normalizeList(config.clickbaitPhrases);

  const cleanTitle = title.toLowerCase().trim();
  const cleanChannel = normalizeName(channel);

  if (!cleanTitle && !cleanChannel) {
    return { score: 50, allow: true, reason: 'Empty video metadata', engine: 'logic', positiveMatches: [], negativeMatches: [] };
  }

  // 0. Channel lists match the whole normalised name. Blocked channels always lose; trusted
  //    channels still go through the negative keyword check below.
  let trustedChannel = false;
  if (cleanChannel) {
    if (blacklistedChannels.includes(cleanChannel)) {
      return {
        score: 0,
        allow: false,
        reason: `Channel "${channel}" is on the blocked list`,
        engine: 'blacklist',
        positiveMatches: [],
        negativeMatches: [cleanChannel],
      };
    }
    trustedChannel = whitelistedChannels.includes(cleanChannel);
  }

  const positiveMatches: string[] = [];
  const negativeMatches: string[] = [];
  const reasonParts: string[] = [];

  // 1. Negative keyword match: immediate penalty.
  for (const neg of negativeKeywords) {
    if (!neg) continue;
    if (containsKeyword(cleanTitle, neg) || containsKeyword(cleanChannel, neg)) {
      negativeMatches.push(neg);
    }
  }
  if (negativeMatches.length > 0) {
    const penalty = Math.min(100, negativeMatches.length * 45);
    reasonParts.push(`Blocked by tag "${negativeMatches.join(', ')}" (-${penalty})`);
    return {
      score: Math.max(0, 50 - penalty),
      allow: false,
      reason: reasonParts.join('. '),
      engine: 'logic',
      positiveMatches: [],
      negativeMatches,
      confident: true,
    };
  }

  if (trustedChannel) {
    return {
      score: 100,
      allow: true,
      reason: `Channel "${channel}" is on the trusted list`,
      engine: 'whitelist',
      positiveMatches: [cleanChannel],
      negativeMatches: [],
    };
  }

  // 2. Focus genre and positive keyword matching.
  let genreHits = 0;
  let exactGenreMatch = false;
  if (focusGenre) {
    if (cleanTitle.includes(focusGenre.toLowerCase())) {
      exactGenreMatch = true;
    } else {
      for (const token of tokenize(focusGenre)) {
        if (token.length > 2 && containsKeyword(cleanTitle, token)) genreHits++;
      }
    }
  }

  for (const pos of positiveKeywords) {
    if (!pos) continue;
    if (containsKeyword(cleanTitle, pos) || containsKeyword(cleanChannel, pos)) {
      positiveMatches.push(pos);
    }
  }

  // Domain-neutral "this looks like on-topic content" signals (configurable).
  let signalHits = 0;
  for (const tok of devotionalSignals) {
    if (containsKeyword(cleanTitle, tok)) signalHits++;
  }

  // Ambiguous names only count together with a devotional signal.
  if (signalHits > 0) {
    for (const amb of ambiguousKeywords) {
      if (containsKeyword(cleanTitle, amb) || containsKeyword(cleanChannel, amb)) positiveMatches.push(amb);
    }
  }

  // Shared word stems between the title and the topic/keywords.
  let stemOverlap = 0;
  if (focusGenre || positiveKeywords.length) {
    const topic = stemSet([focusGenre, ...positiveKeywords].join(' '));
    for (const st of stemSet(cleanTitle)) if (topic.has(st)) stemOverlap++;
  }

  const hasFocusConfig = Boolean(focusGenre || positiveKeywords.length > 0);
  const totalPositiveHits = (exactGenreMatch ? 3 : genreHits) + positiveMatches.length + stemOverlap;

  // 3. Baseline scoring.
  let score = 50;
  if (hasFocusConfig && totalPositiveHits === 0 && signalHits === 0) {
    score = 45;
    reasonParts.push('General content');
  } else if (signalHits > 0) {
    score = 60;
    reasonParts.push('Devotional content detected (+10)');
  }

  if (exactGenreMatch) {
    score += 40;
    reasonParts.push(`Exact topic match: "${focusGenre}" (+40)`);
  } else if (genreHits > 0) {
    const boost = Math.min(35, genreHits * 15);
    score += boost;
    reasonParts.push(`Matched ${genreHits} topic word(s) (+${boost})`);
  }

  if (stemOverlap > 0 && !exactGenreMatch && genreHits === 0 && positiveMatches.length === 0) {
    const boost = Math.min(30, stemOverlap * 12);
    score += boost;
    reasonParts.push(`Shares ${stemOverlap} topic word(s) with the category (+${boost})`);
  }

  if (positiveMatches.length > 0) {
    const boost = Math.min(35, positiveMatches.length * 12);
    score += boost;
    reasonParts.push(`Matched tag(s): "${positiveMatches.join(', ')}" (+${boost})`);
  }

  // 4. Clickbait penalty (skipped when a devotional signal is present).
  if (blockClickbait && signalHits === 0) {
    let clickbaitScore = 0;
    const letters = title.replace(/[^a-zA-Z]/g, '');
    if (letters.length > 8) {
      const caps = title.replace(/[^A-Z]/g, '').length;
      if (caps / letters.length > 0.6) clickbaitScore += 15;
    }
    if (/!{3,}|\?{3,}/.test(title)) clickbaitScore += 15;
    for (const phrase of clickbaitPhrases) {
      if (cleanTitle.includes(phrase)) clickbaitScore += 20;
    }
    if (clickbaitScore > 0) {
      score -= clickbaitScore;
      reasonParts.push(`Clickbait / hype pattern penalized (-${clickbaitScore})`);
    }
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const allow = finalScore >= threshold;

  return {
    score: finalScore,
    allow,
    reason: reasonParts.join('. ') || (allow ? 'Sufficient relevance score' : 'Low relevance score'),
    engine: 'logic',
    positiveMatches,
    negativeMatches,
    confident: false,
  };
}
