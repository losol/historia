import { headers } from 'next/headers';
import { PAGE_LOCALE_HEADER } from './pageLocale';

/**
 * The language of the page being rendered: the one the proxy read from the
 * path, else the site's default. For server components above the `[locale]`
 * segment; pages below it have the locale in their params.
 */
export async function getPageLocale(): Promise<string> {
  const fromProxy = (await headers()).get(PAGE_LOCALE_HEADER);
  return fromProxy || process.env.NEXT_PUBLIC_CMS_DEFAULT_LOCALE || 'no';
}
