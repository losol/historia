import { describe, expect, it } from 'vitest';
import { getAppearance } from './appearance';
import { copyrightLine, publisherLabels, socialLinks } from './footer';
import { socialIconPaths, socialPlatformNames, socialPlatforms } from './social';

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

describe('socialLinks', () => {
  it('keeps profiles on a known platform with an https address, in order', () => {
    const links = socialLinks([
      { id: 'a', platform: 'mastodon', url: 'https://mastodon.social/@losvik' },
      { id: 'b', platform: 'facebook', url: 'http://facebook.com/losvik' },
      { id: 'c', platform: 'myspace' as 'x', url: 'https://myspace.com/losvik' },
      { id: 'd', platform: 'linkedin', url: 'not a url' },
      { id: 'e', platform: 'github', url: 'https://github.com/losol' },
    ]);
    expect(links).toEqual([
      {
        key: 'a',
        platform: 'mastodon',
        label: 'Mastodon',
        href: 'https://mastodon.social/@losvik',
      },
      { key: 'e', platform: 'github', label: 'GitHub', href: 'https://github.com/losol' },
    ]);
  });

  it('is empty without profiles', () => {
    expect(socialLinks(null)).toEqual([]);
  });
});

describe('social platforms', () => {
  it('each have a name and an icon path', () => {
    for (const platform of socialPlatforms) {
      expect(socialPlatformNames[platform]).toBeTruthy();
      expect(socialIconPaths[platform]).toMatch(/^M[0-9.\s,a-zA-Z-]+$/);
    }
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
