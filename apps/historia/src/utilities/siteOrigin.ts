import type { Website } from '@/payload-types';
import { getServerSideURL } from './getURL';

/**
 * A website's canonical origin, for an address that must outlive the request:
 * its first domain, https except in development, or the server's own URL when
 * the website has no domain.
 */
export function siteOrigin(site: Pick<Website, 'domains'> | string | null | undefined): string {
  const domain =
    site && typeof site === 'object'
      ? site.domains?.find((candidate) => candidate?.trim())?.trim()
      : undefined;
  if (!domain) return getServerSideURL();
  return `${process.env.NODE_ENV === 'production' ? 'https' : 'http'}://${domain}`;
}
