import { describe, expect, it } from 'vitest';
import { getAppearance } from './appearance';
import { copyrightLine, publisherLabels } from './footer';

describe('copyrightLine', () => {
  it('replaces every {year} in the editor’s line', () => {
    expect(copyrightLine('© {year} Losvik. Since 1990–{year}.', { year: 2026 })).toBe(
      '© 2026 Losvik. Since 1990–2026.',
    );
  });

  it('falls back to the year and the owner', () => {
    expect(copyrightLine('  ', { year: 2026, owner: 'Losvik kommune' })).toBe(
      '© 2026 Losvik kommune',
    );
  });

  it('is null with neither line nor owner', () => {
    expect(copyrightLine(null, { year: 2026, owner: ' ' })).toBeNull();
  });
});

describe('publisherLabels', () => {
  it('writes the organisation number the Norwegian way, except in English', () => {
    expect(publisherLabels('no')?.organizationNumber('999 999 999')).toBe('Org.nr. 999 999 999');
    expect(publisherLabels('en')).toBeUndefined();
  });
});

describe('footer surface', () => {
  const appearance = (footer?: string, footerSurface?: string) =>
    getAppearance({ siteSettings: { appearance: { footer, footerSurface } } } as never);

  it('follows the style when unset', () => {
    expect(appearance().footerSurface).toBe('default');
    expect(appearance('display').footerSurface).toBe('dark');
  });

  it('takes the chosen fill, and ignores one no longer offered', () => {
    expect(appearance('display', 'accent').footerSurface).toBe('accent');
    expect(appearance('classic', 'neon').footerSurface).toBe('default');
  });
});
