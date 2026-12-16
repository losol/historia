import { isSiteLocale } from '@/app/(frontend)/[locale]/c/[collection]/pageCollections';

/**
 * The request header the proxy sets to the page's language, so components
 * outside the `[locale]` segment can read it: the root layout, the header and
 * the footer, whose params do not include the locale. A value the visitor sends
 * is removed first.
 */
export const PAGE_LOCALE_HEADER = 'x-historia-locale';

/** The locale a path starts with (`/en/c/…` → `en`), if the site has it. */
export function localeFromPath(pathname: string): string | null {
  const segment = pathname.split('/')[1] ?? '';
  return segment && isSiteLocale(segment) ? segment : null;
}
