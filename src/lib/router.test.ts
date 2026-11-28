import { describe, expect, it } from 'vitest';
// the .svelte.ts rune file is compiled by Vite; parseHash itself is plain.
import { parseHash } from './router.svelte';

describe('parseHash', () => {
  it('maps tab hashes', () => {
    expect(parseHash('#/reels')).toBe('reels');
    expect(parseHash('#/search?q=ram')).toBe('search');
    expect(parseHash('#/saved')).toBe('saved');
  });
  it('falls back to today', () => {
    expect(parseHash('')).toBe('today');
    expect(parseHash('#/nope')).toBe('today');
  });
});
