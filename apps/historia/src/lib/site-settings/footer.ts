import type { Website } from '@/payload-types';
import { type SocialPlatform, socialPlatformNames, socialPlatforms } from './social';

type FooterSettings = NonNullable<NonNullable<Website['siteSettings']>['footer']>;

/**
 * The bottom bar's copyright line. The editor's line, with `{year}` replaced
 * by the year; without one, `© {year}` and the owner (the publisher, or the
 * site title). Null when there is nothing to say.
 */
export function copyrightLine(
  template: string | null | undefined,
  { year, owner }: { year: number; owner?: string | null },
): string | null {
  const line = template?.trim();
  if (line) return line.replaceAll('{year}', String(year));
  const name = owner?.trim();
  return name ? `© ${year} ${name}` : null;
}

export type SocialLink = {
  key: string;
  platform: SocialPlatform;
  label: string;
  href: string;
};

const isPlatform = (value: unknown): value is SocialPlatform =>
  typeof value === 'string' && (socialPlatforms as readonly string[]).includes(value);

const isHttps = (value: string): boolean => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/** The website's social profiles, in order. A profile no longer offered, or without an https address, is left out. */
export function socialLinks(social: FooterSettings['social']): SocialLink[] {
  return (social ?? []).flatMap((entry, index) =>
    isPlatform(entry.platform) && entry.url && isHttps(entry.url)
      ? [
          {
            key: entry.id || `${entry.platform}-${index}`,
            platform: entry.platform,
            label: socialPlatformNames[entry.platform],
            href: entry.url,
          },
        ]
      : [],
  );
}

/** The publisher block's built-in text in the page's language; ratio-ui's is English. */
export function publisherLabels(locale: string) {
  return locale === 'en'
    ? undefined
    : { organizationNumber: (organizationNumber: string) => `Org.nr. ${organizationNumber}` };
}
