import { describe, expect, it } from 'vitest';
import { formatSlug } from './formatSlug';

describe('formatSlug', () => {
  it('makes a slug of a title', () => {
    expect(formatSlug('Hva skjer på kaia i år')).toBe('hva-skjer-pa-kaia-i-ar');
    expect(formatSlug('Bær og sjø')).toBe('ber-og-sjo');
  });

  // The resource ID follows after "--", so a slug ending in "-" gave "slug---id".
  it('leaves no hyphen at either end', () => {
    expect(formatSlug('Er det sant? ')).toBe('er-det-sant');
    expect(formatSlug(' – Hei')).toBe('hei');
  });

  it('never has two hyphens in a row, which would read as the separator', () => {
    expect(formatSlug('Før - og etter')).toBe('for-og-etter');
    expect(formatSlug('a--b')).toBe('a-b');
  });
});
