import { cache } from 'react';
import { Logger } from '@eventuras/logger';
import configPromise from '@payload-config';
import { headers } from 'next/headers';
import { getPayload, type TypedLocale } from 'payload';
import { allowedOrigins } from '@/config/allowed-origins';
import { getPageLocale } from '@/lib/pageLocale.server';
import type { Website } from '@/payload-types';
import { findWebsiteForHost } from '@/utilities/findWebsiteForHost';
import { getRequestHost } from '@/utilities/requestHost';

const logger = Logger.create({
  namespace: 'historia:lib',
  context: { module: 'website' },
});

/**
 * Normalize allowed domains from origins
 */
function getAllowedDomains(): Set<string> {
  const domains = allowedOrigins
    .map((origin) => {
      try {
        return new URL(origin).host;
      } catch {
        return origin;
      }
    })
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  return new Set(domains);
}

/**
 * Check if a host is in the allowed list
 */
function isAllowedHost(host: string, allowed: Set<string>): boolean {
  const h = host.toLowerCase();
  if (allowed.has(h)) return true;
  const hostname = h.split(':')[0];
  return !!hostname && allowed.has(hostname);
}

/**
 * Get the current website/tenant ID from the host header
 *
 * This function determines which website/tenant the current request belongs to
 * by looking up the host header and matching it against configured website domains.
 *
 * @returns The website ID or null if not available (e.g., during static generation)
 */
export async function getCurrentWebsiteId(): Promise<string | null> {
  const website = await getCurrentWebsite();
  return website?.id || null;
}

/**
 * Get the current website data from the host header
 *
 * This function retrieves the full website object for the current request
 * by looking up the host header and matching it against configured website domains.
 *
 * When running behind a reverse proxy (e.g., Azure App Service), this will use
 * the X-Forwarded-Host header if available to get the actual requested domain.
 *
 * During static generation (e.g., generateStaticParams), headers are not available
 * and this function will return null instead of throwing an error.
 *
 * Security: This function throws an error if a host is provided but no matching
 * website is found to prevent accidentally serving content from the wrong tenant/website.
 *
 * @returns The website object or null if headers are not available
 * @throws {Error} If host header exists but no matching website is found
 *
 * Its texts are in the page's language (see `getPageLocale`), and links in its
 * navigation carry the title, slug and resource ID of what they link to.
 *
 * Cached per request, so the layout, the header and the footer share one lookup.
 */
export const getCurrentWebsite = cache(async (): Promise<Website | null> => {
  const payload = await getPayload({ config: configPromise });
  const requestHeaders = await headers();

  // Behind the reverse proxy X-Forwarded-Host carries the host the visitor asked for.
  // Access control resolves the website from the same host (see access/siteScoped).
  const host = getRequestHost(requestHeaders);

  if (!host) {
    // During static generation, headers are not available - return null instead of throwing
    logger.debug('No host header found - likely during static generation');
    return null;
  }

  // Security: Validate host against allowed origins if configured
  const allowedDomains = getAllowedDomains();
  if (allowedDomains.size > 0 && !isAllowedHost(host, allowedDomains)) {
    logger.warn(
      {
        host,
        allowedOrigins,
      },
      'Host not in allowed origins - rejecting request',
    );
    throw new Error(`Host ${host} is not in the allowed origins list`);
  }

  // In the page's language, with what a navigation link needs of the documents it
  // links to. Pages bring their own `defaultPopulate`.
  const linked = { title: true, slug: true, resourceId: true } as const;
  const website = await findWebsiteForHost(payload, host, {
    locale: (await getPageLocale()) as TypedLocale,
    populate: { articles: linked, courses: linked, products: linked },
  });

  if (website) {
    logger.info({ host, websiteId: website.id, title: website.title }, 'Found website for host');
    return website;
  }

  // No match found - fail fast to prevent serving wrong content
  // Build complete request URL using proxy headers for accurate debugging
  const proto = requestHeaders.get('x-forwarded-proto') || 'http';
  const path =
    requestHeaders.get('x-forwarded-path') || requestHeaders.get('x-original-url') || '/';
  const requestUrl = `${proto}://${host}${path}`;

  logger.error(
    {
      host,
      requestedUrl: requestUrl,
      xForwardedHost: requestHeaders.get('x-forwarded-host'),
      xForwardedProto: requestHeaders.get('x-forwarded-proto'),
      xForwardedPath: requestHeaders.get('x-forwarded-path'),
      xOriginalUrl: requestHeaders.get('x-original-url'),
      hostHeader: requestHeaders.get('host'),
      userAgent: requestHeaders.get('user-agent'),
    },
    'No website configuration found for host',
  );

  throw new Error(
    `No website configuration found for host: ${host}. Please configure the domain in the website settings.`,
  );
});
