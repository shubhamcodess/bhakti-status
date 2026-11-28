import { describe, expect, it } from 'vitest';
import { parseHash, toHash } from './router.svelte';

describe('router', () => {
  it('parses results with a category', () => {
    expect(parseHash('#/results?q=hanuman%20status&cat=hanuman')).toEqual({ name: 'results', q: 'hanuman status', cat: 'hanuman' });
  });
  it('parses a typed search without a category', () => {
    expect(parseHash('#/results?q=%E0%A4%B9%E0%A4%A8%E0%A5%81%E0%A4%AE%E0%A4%BE%E0%A4%A8')).toEqual({ name: 'results', q: 'हनुमान', cat: undefined });
  });
  it('falls back to home', () => {
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/')).toEqual({ name: 'home' });
    expect(parseHash('#/results')).toEqual({ name: 'home' });
    expect(parseHash('#/nope')).toEqual({ name: 'home' });
  });
  it('round-trips', () => {
    const r = { name: 'results' as const, q: 'ram & sita', cat: 'ram' };
    expect(parseHash(toHash(r))).toEqual(r);
  });
});
