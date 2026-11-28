import { describe, expect, it } from 'vitest';
import { matchCategory, queryFor, categoryById, deities, contentTypes } from './local';

describe('matchCategory', () => {
  const cases: [string, string][] = [
    ['hanuman chalisa', 'hanuman'], ['हनुमान', 'hanuman'], ['bajrang bali status', 'hanuman'],
    ['ganpati', 'ganesh'], ['ganesha', 'ganesh'], ['shiv ji', 'shiva'], ['bholenath bhajan', 'shiva'],
    ['durga ma aarti', 'durga'], ['mata rani', 'durga'], ['kanha', 'krishna'], ['जय श्री राम', 'ram'],
  ];
  for (const [q, id] of cases) it(`"${q}" -> ${id}`, () => expect(matchCategory(q)?.id).toBe(id));
  it('returns nothing for unrelated text', () => expect(matchCategory('cricket score')).toBeUndefined());
});

describe('queryFor', () => {
  it('deities use the status query when present', () => expect(queryFor(categoryById('hanuman')!)).toBe('hanuman ji status'));
  it('others use the default query', () => expect(queryFor(categoryById('aarti')!)).toBe('aarti'));
  it('lists are populated', () => { expect(deities.length).toBe(23); expect(contentTypes.length).toBe(9); });
});
