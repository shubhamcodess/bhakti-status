// Ported from Focusify tests/logic-engine.test.js (engine cases only), then devotional fixtures.
import { describe, expect, it } from 'vitest';
import { evaluate } from './engine';
import { configFor } from './config';

const D = {
  negativeKeywords: 'vlog, gaming, prank, reaction, drama, compilation, unboxing, music video',
  devotionalSignals: 'tutorial, lecture, course, guide, explained, explanation, lesson, walkthrough, introduction, concepts',
  clickbaitPhrases: "you won't believe, i spent 24 hours, gone wrong, exposed, what happens if, omg",
  threshold: 40,
};
const cfg = (over = {}) => ({ ...D, ...over });

const cooking = cfg({
  focusGenre: 'Italian Pasta & Culinary Techniques',
  positiveKeywords: 'recipe, pasta, sauce, cooking, carbonara',
  whitelistedChannels: 'Italia Squisita',
  blacklistedChannels: 'Prankster Channel',
});

describe('ported engine behaviour', () => {
  it('whitelisted channel always passes', () => {
    const r = evaluate('Anything at all', 'Italia Squisita', cooking);
    expect(r.allow).toBe(true);
    expect(r.engine).toBe('whitelist');
  });
  it('blacklisted channel always blocked', () => {
    const r = evaluate('Nice pasta recipe', 'Prankster Channel', cooking);
    expect(r.allow).toBe(false);
    expect(r.engine).toBe('blacklist');
  });
  it('negative keyword blocks', () => {
    const r = evaluate('Minecraft gaming marathon', 'GamerX', cooking);
    expect(r.allow).toBe(false);
    expect(r.negativeMatches).toEqual(['gaming']);
  });
  it('focus topic and positive keywords raise the score', () => {
    const match = evaluate('Handmade pasta sauce recipe', 'Chef', cooking);
    const plain = evaluate('Handmade something', 'Chef', cooking);
    expect(match.score).toBeGreaterThan(plain.score);
    expect(match.allow).toBe(true);
  });
  it('works for any topic: no built-in domain bias', () => {
    const chem = cfg({ focusGenre: 'Organic Chemistry', positiveKeywords: 'reaction mechanism, synthesis' });
    expect(evaluate('Organic Chemistry: SN2 explained', 'Prof', chem).score)
      .toBeGreaterThanOrEqual(evaluate('Random title', 'Prof', chem).score);
    const noBoost = evaluate('React hooks course', 'Dev', cfg({ focusGenre: 'Cooking', devotionalSignals: '' }));
    expect(noBoost.score).toBe(45);
  });
  it('signals are data-driven', () => {
    const withSignal = evaluate('Origami lesson', 'X', cfg({ focusGenre: 'Origami paper folding', devotionalSignals: 'lesson' }));
    const without = evaluate('Origami lesson', 'X', cfg({ focusGenre: 'Origami paper folding', devotionalSignals: '' }));
    expect(withSignal.reason).toContain('Devotional');
    expect(without.reason).not.toContain('Devotional');
  });
  it('clickbait phrases come from config and can be disabled', () => {
    const title = 'What happens if you try this';
    const on = evaluate(title, 'X', cfg({ focusGenre: 'Cooking' }));
    const off = evaluate(title, 'X', cfg({ focusGenre: 'Cooking', blockClickbait: false }));
    const custom = evaluate('totally normal title', 'X', cfg({ focusGenre: 'Cooking', clickbaitPhrases: 'normal title' }));
    expect(on.score).toBeLessThan(off.score);
    expect(custom.reason).toContain('Clickbait');
  });
  it('empty config does not invent a topic', () => {
    expect(evaluate('Some video', 'Some channel', cfg({ negativeKeywords: '' })).allow).toBe(true);
  });
  it('empty metadata is allowed', () => {
    expect(evaluate('', '', D).allow).toBe(true);
  });
  it('stem overlap: related word forms count as topic matches', () => {
    const c = cfg({ focusGenre: 'Algorithms and system design', positiveKeywords: '', devotionalSignals: '' });
    const related = evaluate('Designing scalable systems', 'X', c);
    const unrelated = evaluate('Weekend picnic ideas', 'X', c);
    expect(related.score).toBeGreaterThan(unrelated.score);
    expect(related.reason).toContain('topic word');
  });
  it('confidence: only blocked words/channels are confident blocks', () => {
    const c = cfg({ focusGenre: 'Cooking', blacklistedChannels: 'Bad' });
    expect(evaluate('gaming stream', 'X', c).confident).toBe(true);
    expect(evaluate('anything', 'Bad', c).engine).toBe('blacklist');
    expect(evaluate('random title', 'X', c).confident).toBe(false);
  });
  it('threshold is honoured', () => {
    const c = cfg({ threshold: 70, focusGenre: 'Cooking' });
    expect(evaluate('A history of bridges', 'New Channel', c).allow).toBe(false);
    expect(evaluate('Cooking pasta recipe', 'Chef', cfg({ threshold: 40, focusGenre: 'Cooking' })).allow).toBe(true);
  });
});

// [category, title, channel, expected allow]
type Fx = [string | undefined, string, string, boolean];
const fixtures: Fx[] = [
  // good: English
  ['hanuman', 'Hanuman Chalisa Full | Powerful Morning Path', 'Bhakti Lover', true],
  ['hanuman', 'Sundarkand Path in Hindi with Lyrics', 'Devotional Hub', true],
  ['hanuman', 'Hanuman Ji Ki Aarti | Aarti Kije Hanuman Lala Ki', 'Shemaroo Bhakti', true],
  ['ganesh', 'Ganpati Bappa Morya Bhajan', 'Aastha Bhajan', true],
  ['ganesh', 'Jai Ganesh Deva Aarti with Lyrics', 'Sacred Voices', true],
  ['shiva', 'Om Namah Shivay 108 times Mantra Jaap', 'Peaceful Chants', true],
  ['shiva', 'Mahadev Bhajan | Bholenath Special Songs', 'Rajshri Soul', true],
  ['durga', 'Durga Chalisa with Lyrics', 'Maa Bhakti', true],
  ['durga', 'Jai Ambe Gauri Aarti | Navratri Special', 'Bhakti Sansar', true],
  ['krishna', 'Krishna Bhajan | Shri Krishna Govind Bolo', 'Bhakti Dhara', true],
  ['krishna', 'Aarti Kunj Bihari Ki Full Aarti', 'Sanskar TV', true],
  ['ram', 'Shri Ram Bhajan | Ram Siya Ram Kirtan', 'Divine Songs', true],
  ['lakshmi', 'Mahalakshmi Ashtakam Stotram', 'Sacred Chants', true],
  ['sai-baba', 'Sai Baba Aarti Shirdi Live Darshan', 'Sai Bhakti', true],
  ['shani-dev', 'Shani Chalisa Path | Shani Dev Bhajan', 'Shani Bhakti', true],
  ['vishnu', 'Satyanarayan Katha Full in Hindi', 'Pooja Path', true],
  ['balaji', 'Venkateswara Suprabhatam Original', 'Tirupati Devotional', true],
  ['khatu-shyam', 'Khatu Shyam Bhajan | Baba Shyam Kirtan', 'Shyam Bhakti', true],
  // good: Hindi (Devanagari)
  ['hanuman', 'हनुमान चालीसा | Hanuman Chalisa', 'Bhakti Dhara', true],
  ['hanuman', 'सुंदरकांड पाठ संपूर्ण', 'Bhakti Path', true],
  ['shiva', 'ॐ नमः शिवाय | शिव भजन', 'Mahadev Songs', true],
  ['durga', 'जय अम्बे गौरी आरती', 'Mata Rani', true],
  ['ganesh', 'गणेश आरती | जय गणेश देवा', 'Sanskar TV', true],
  ['krishna', 'कृष्ण भजन | कान्हा जी के भजन', 'Gopal Bhakti', true],
  ['ram', 'राम भजन | श्री राम जय राम', 'Ayodhya Bhakti', true],
  ['morning-bhakti', 'भक्ति गीत सुबह के भजन', 'Prabhat Bhakti', true],
  // good: Hinglish
  ['hanuman', 'Bajrang Bali Ke Bhajan | Hanuman Ji Special', 'Bhakti Ras', true],
  ['durga', 'Mata Rani Ke Bhajan Jai Mata Di', 'Navratri Songs', true],
  ['shiva', 'Bholenath Ke Bhajan Sawan Special', 'Shiv Bhakti', true],
  ['krishna', 'Kanha Ji Ke Bhajan Radhe Radhe', 'Brij Bhakti', true],
  ['bhajan', 'Sabse Mashhoor Bhajan Sangrah', 'Bhakti Gaane', true],
  // bad: English
  ['hanuman', 'Hanuman movie reaction by foreigners', 'Funny Guys', false],
  ['hanuman', 'Prank on my mom with fake Hanuman costume', 'Prank Channel', false],
  ['ganesh', 'Ganpati Visarjan DJ Remix Dance Video', 'DJ Beats', false],
  ['shiva', 'Mahadev serial full episode comedy scenes', 'TV Clips', false],
  ['krishna', 'Krishna item song dance performance', 'Party Mix', false],
  ['durga', 'Navratri vlog | what I ate this week', 'Daily Life', false],
  ['ram', 'Ram Mandir latest news live debate', 'News 24', false],
  ['lakshmi', 'Roast of fake godmen and funny meme compilation', 'Meme Page', false],
  // bad: Hindi
  ['hanuman', 'हनुमान जी पर कॉमेडी वीडियो', 'Comedy Club', false],
  ['durga', 'नवरात्रि स्पेशल न्यूज़ आज की खबर', 'Khabar', false],
  // bad: Hinglish
  ['shiva', 'Bholenath funny reaction video bhai ne kiya prank', 'Masti Tube', false],
  ['krishna', 'Kanha Ji ka DJ remix song gaming stream', 'Gamer Hub', false],
  // unrelated, no devotional signal: should fall below threshold
  ['hanuman', 'How to bake a chocolate cake at home', 'Kitchen Tips', false],
  ['shiva', 'Best smartphones under 20000 in 2026', 'Tech Review', false],
  // trusted channel passes, blocked keyword still wins only when channel not trusted
  ['ganesh', 'Weekly special collection', 'T-Series Bhakti Sagar', true],
  // clickbait does not beat a devotional signal
  ['hanuman', 'You won\'t believe this Hanuman Chalisa!!!', 'Bhakti Hub', true],
];

describe('devotional fixtures', () => {
  it('has at least 40 fixtures covering Hindi, English and Hinglish, good and bad', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(40);
    expect(fixtures.some(([, t]) => /[ऀ-ॿ]/.test(t))).toBe(true);
    expect(fixtures.some(([, , , a]) => a)).toBe(true);
    expect(fixtures.some(([, , , a]) => !a)).toBe(true);
  });
  fixtures.forEach(([cat, title, channel, want], i) => {
    it(`#${i + 1} ${want ? 'allows' : 'blocks'}: ${title}`, () => {
      const r = evaluate(title, channel, configFor(cat));
      expect(r.allow, `${r.score} ${r.reason}`).toBe(want);
    });
  });
});

// Review fixes on PR #5.
describe('trusted and blocked channels match the whole name', () => {
  it('a short generic channel name does not match a longer trusted one', () => {
    const r = evaluate('Funny prank on wife', 'Bhakti', configFor('hanuman'));
    expect(r.allow).toBe(false);
    expect(r.engine).not.toBe('whitelist');
  });
  it('"TV" does not match "Sanskar TV"', () => {
    const r = evaluate('Hot girl dance', 'TV', configFor());
    expect(r.allow).toBe(false);
    expect(r.engine).not.toBe('whitelist');
  });
  it('a channel that merely starts with a trusted name does not pass', () => {
    const r = evaluate('Tilak Varma 100 runs highlights', 'Tilak Varma Fans', configFor('hanuman'));
    expect(r.allow).toBe(false);
    expect(r.engine).not.toBe('whitelist');
  });
  it('the exact trusted name still passes, ignoring case and extra spaces', () => {
    const r = evaluate('Weekly special collection', '  t-series   BHAKTI sagar ', configFor('ganesh'));
    expect(r.allow).toBe(true);
    expect(r.engine).toBe('whitelist');
  });
  it('a blocked word still drops a video from a trusted channel', () => {
    const r = evaluate('Funny prank on wife', 'T-Series Bhakti Sagar', configFor('hanuman'));
    expect(r.allow).toBe(false);
    expect(r.negativeMatches).toContain('prank');
  });
  it('blocked channels need the whole name too', () => {
    const c = { ...configFor('hanuman'), blacklistedChannels: ['Bad Channel'] };
    expect(evaluate('Hanuman Chalisa', 'Bad Channel', c).engine).toBe('blacklist');
    expect(evaluate('Hanuman Chalisa', 'Bad', c).engine).not.toBe('blacklist');
  });
});

describe('global mode (search with no category)', () => {
  const rejected: [string, string][] = [
    ['Darshan Raval - Ek Tarfa | Official Video', 'T-Series'],
    ['Godi media ke bhakt ka sach', 'News Desk'],
    ['The path to financial freedom', 'Money Talks'],
    ['Attitude status for boys', 'Reels Hub'],
  ];
  for (const [title, channel] of rejected) {
    it(`rejects: ${title}`, () => {
      expect(evaluate(title, channel, configFor()).allow).toBe(false);
    });
  }
  const accepted: [string, string][] = [
    ['हनुमान चालीसा | हरिहरन', 'Bhakti Dhara'],
    ['Shiv Tandav Stotram', 'Sacred Chants'],
    ['Mahadev status', 'Shiv Bhakti'],
    ['Sundarkand path in Hindi | Hanuman Ji', 'Bhakti Path'],
    ['Jai Shri Ram bhajan', 'Ayodhya Bhakti'],
  ];
  for (const [title, channel] of accepted) {
    it(`accepts: ${title}`, () => {
      const r = evaluate(title, channel, configFor());
      expect(r.allow, `${r.score} ${r.reason}`).toBe(true);
    });
  }
  it('a signal alone scores 60 and fails the global threshold of 65', () => {
    const r = evaluate('Beautiful bhajan collection', 'Music Hub', configFor());
    expect(r.score).toBe(60);
    expect(r.allow).toBe(false);
  });
});

describe('ambiguous deity names', () => {
  it('Ram Charan movie song is not Ram devotional', () => {
    expect(evaluate('Ram Charan new movie song', 'Film Songs', configFor('ram')).allow).toBe(false);
  });
  it('Uma Thurman interview is not Parvati', () => {
    expect(evaluate('Uma Thurman interview', 'Talk Show', configFor('parvati')).allow).toBe(false);
  });
  it('other common-word names do not pass on their own', () => {
    expect(evaluate('Hari Singh road trip', 'Travel', configFor('vishnu')).allow).toBe(false);
    expect(evaluate('Shyam Benegal film retrospective', 'Cinema', configFor('khatu-shyam')).allow).toBe(false);
    expect(evaluate('Sai Pallavi dance practice', 'Dance', configFor('sai-baba')).allow).toBe(false);
    expect(evaluate('Krishna Kumar interview', 'Talks', configFor('krishna')).allow).toBe(false);
    expect(evaluate('Puri travel guide', 'Travel', configFor('jagannath')).allow).toBe(false);
  });
  it('they still count when a devotional signal is present', () => {
    expect(evaluate('Shri Ram Bhajan', 'Bhakti Dhara', configFor('ram')).allow).toBe(true);
    expect(evaluate('Sai Baba Aarti', 'Sai Bhakti', configFor('sai-baba')).allow).toBe(true);
    expect(evaluate('Krishna Bhajan', 'Bhakti Dhara', configFor('krishna')).allow).toBe(true);
    expect(evaluate('Jai Mata Di Bhajan', 'Mata Rani', configFor('vaishno-devi')).allow).toBe(true);
    expect(evaluate('राम भजन', 'Bhakti', configFor('ram')).allow).toBe(true);
  });
});
