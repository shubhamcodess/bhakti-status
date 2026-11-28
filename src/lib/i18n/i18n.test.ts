import { describe, expect, it } from 'vitest';
import en from './en.json';
import hi from './hi.json';
import { detectLang, t } from './index';

describe('i18n', () => {
  it('en and hi define exactly the same keys', () => {
    expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort());
  });
  it('no empty strings', () => {
    for (const v of [...Object.values(en), ...Object.values(hi)]) expect(v.trim()).not.toBe('');
  });
  it('detects Hindi first from the system locale', () => {
    expect(detectLang(['hi-IN', 'en'])).toBe('hi');
    expect(detectLang(['hi'])).toBe('hi');
    expect(detectLang(['en-IN'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });
  it('t() translates and falls back to the key', () => {
    expect(t('home.today', 'hi')).toBe('आज');
    expect(t('home.today', 'en')).toBe('Today');
    expect(t('home.inDays', 'en', { n: 4 })).toBe('in 4 days');
    expect(t('home.greeting', 'hi', { name: 'हनुमान जी' })).toBe('जय हनुमान जी!');
    expect(t('no.such.key', 'hi')).toBe('no.such.key');
  });
});
