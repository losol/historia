/**
 * Generate Next.js Metadata from Payload CMS documents
 *
 * Smart fallback chain for SEO metadata generation with multi-tenant support.
 */

import type { Metadata } from 'next';
import type { Website } from '@/payload-types';
import { getServerSideURL } from '@/utilities/getURL';
import type { SEODocument } from './types';
import { extractImage, getImageURL } from './utils';

/** The Open Graph locale of a site locale: `no` is Norwegian Bokmål. */
const OG_LOCALES: Record<string, string> = { no: 'nb_NO', nb: 'nb_NO', en: 'en_US' };

/** The locale a path starts with (`/no/c/…` → `no`), or undefined. */
function localeOf(path: string | undefined): string | undefined {
  return path?.split('/')[1] || undefined;
}

export interface GenerateMetaOptions {
  /**
   * The document to generate metadata for
   */
  doc: SEODocument;

  /**
   * Optional website for fallback meta values and canonical URL domain
   */
  website?: Website | null;

  /**
   * The path the document is served at, locale first (`/no/c/artikler/slug--id`).
   * With the website's first domain it makes the canonical URL.
   */
  path?: string;

  /**
   * Optional base URL for images (defaults to the website's first domain, then getServerSideURL())
   */
  baseUrl?: string;

  /**
   * `article` for an article or the like: the share gets `og:type` `article`, with
   * the document's `publishedAt` as its date. Pages have a `publishedAt` too, so it
   * is the caller who says what the document is. Default `website`.
   */
  type?: 'article' | 'website';

  /**
   * The site's home page: its title is the site's name alone, not "Page | Site",
   * unless the page has an SEO title of its own.
   */
  home?: boolean;
}

/**
 * Generates Next.js Metadata object from a Payload CMS document
 *
 * Implements smart fallback chain:
 * - **Title**: doc.meta.title → doc.title → website.meta.title → website.title → "Historia"
 * - **Description**: doc.meta.description → doc.lead/excerpt → website.meta.description
 * - **Image**: doc.meta.image → doc.image/featuredImage → website.meta.image
 *
 * Image URLs automatically use the optimal `socialShare` format (1200×630px) when available.
 *
 * Shares also carry the website's title as `og:site_name`, the locale from the
 * path as `og:locale`, and `og:type`: `article` with its `publishedTime` when the
 * caller passes `type: 'article'`, `website` otherwise.
 *
 * @param options - Configuration options
 * @returns Next.js Metadata object
 *
 * @example
 * ```typescript
 * import { generateMeta } from '@/lib/seo';
 * import { getCurrentWebsite } from '@/lib/website';
 *
 * export async function generateMetadata({ params }) {
 *   const doc = await fetchArticle(params.slug);
 *   const website = await getCurrentWebsite();
 *
 *   return generateMeta({ doc, website, path: `/${params.locale}/c/artikler/${doc.slug}--${doc.resourceId}` });
 * }
 * ```
 */
export async function generateMeta(options: GenerateMetaOptions): Promise<Metadata> {
  const { doc, website, path, baseUrl, type = 'website', home = false } = options;

  // The site's first domain is its canonical one; https except in development.
  const domain = website?.domains?.[0];
  const siteUrl = domain
    ? `${process.env.NODE_ENV === 'production' ? 'https' : 'http'}://${domain}`
    : undefined;

  // Images are served from the same domain as the page. NEXT_PUBLIC_CMS_URL is not
  // set in every deployment, and its fallback (localhost) gave share images that
  // Facebook and others could not fetch.
  const serverUrl = baseUrl || siteUrl || getServerSideURL();

  // The site's name: in shares as og:site_name, and after the page title in the
  // browser tab (see the frontend layout).
  const siteName = website?.title?.trim() || undefined;

  // Title fallback chain. Editors' text can end in a space; shares show it as is.
  const title =
    doc.meta?.title?.trim() ||
    (home ? siteName : undefined) ||
    doc.title?.trim() ||
    (typeof website?.meta?.title === 'string' ? website.meta.title.trim() : null) ||
    siteName ||
    'Historia';

  // Description fallback chain
  const description =
    doc.meta?.description?.trim() ||
    doc.lead?.trim() ||
    doc.excerpt?.trim() ||
    (typeof website?.meta?.description === 'string' ? website.meta.description.trim() : null) ||
    undefined;

  const ogLocale = OG_LOCALES[localeOf(path) ?? ''];

  // Image fallback chain
  const docImage = extractImage(doc);
  const websiteImage = website?.meta?.image
    ? extractImage({ meta: { image: website.meta.image } })
    : null;

  const image = docImage || websiteImage;
  const imageData = image ? getImageURL(image, serverUrl) : null;

  const canonical = path && siteUrl ? `${siteUrl}${path}` : undefined;

  return {
    // The home page, or a page titled as the site itself, is not "Name | Name".
    title: home || title === siteName ? { absolute: title } : title,
    description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      ...(type === 'article'
        ? { type: 'article' as const, publishedTime: doc.publishedAt ?? undefined }
        : { type: 'website' as const }),
      siteName,
      locale: ogLocale,
      title,
      description: description || undefined,
      images: imageData
        ? [
            {
              url: imageData.url,
              width: imageData.width,
              height: imageData.height,
            },
          ]
        : undefined,
      url: canonical,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: description || undefined,
      images: imageData ? [imageData.url] : undefined,
    },
  };
}
