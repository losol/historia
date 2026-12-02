import { cache } from 'react';
import { Logger } from '@eventuras/logger';
import { Story, StoryHeader } from '@eventuras/ratio-ui/blocks/Story';
import { Breadcrumb, Breadcrumbs } from '@eventuras/ratio-ui/core/Breadcrumbs';
import { Container } from '@eventuras/ratio-ui/layout/Container';
import { Link } from '@eventuras/ratio-ui-next';
import configPromise from '@payload-config';
import type { Metadata } from 'next';
import { draftMode, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getPayload, type Where } from 'payload';
import { RenderBlocks } from '@/blocks/RenderBlocks';
import { LivePreviewListener } from '@/components/LivePreviewListener';
import { PayloadRedirects } from '@/components/PayloadRedirects';
import { Hero } from '@/heros/Hero';
import { PosterHero } from '@/heros/PosterHero';
import posterStyles from '@/heros/PosterPage.module.css';
import { generateMeta } from '@/lib/seo';
import { siteWhere } from '@/lib/siteWhere';
import { getCurrentWebsite, getCurrentWebsiteId } from '@/lib/website';
import type { PagesSelect } from '@/payload-types';

// Read locales and default locale from environment variables, fallback to 'en'
const logger = Logger.create({
  namespace: 'historia:pages',
  context: { module: 'PageRoute' },
});

const locales = process.env.NEXT_PUBLIC_CMS_LOCALES?.split(',') || ['en'];
const defaultLocale = process.env.NEXT_PUBLIC_CMS_DEFAULT_LOCALE || 'en';

export async function generateStaticParams() {
  // Skip static generation during build to avoid database queries
  // Pages will be generated on-demand at runtime (ISR)
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return [];
  }

  const payload = await getPayload({ config: configPromise });

  const pages = await payload.find({
    collection: 'pages',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
      breadcrumbs: true,
    },
  });

  if (!pages.docs?.length) {
    logger.info('No pages found for static generation');
    return [];
  }

  const paths: Array<{ locale: string; slug: string[] }> = [];

  // Add paths for pages using breadcrumbs URL
  for (const locale of locales) {
    for (const page of pages.docs) {
      const breadcrumbs = page.breadcrumbs as Array<{ url?: string | null }> | null;
      const lastBreadcrumb = breadcrumbs?.at(-1);
      const pageUrl = lastBreadcrumb?.url;

      let slugArray: string[];
      if (pageUrl) {
        // Remove leading slash and split into segments
        slugArray = pageUrl.replace(/^\//, '').split('/').filter(Boolean);
      } else {
        slugArray = page.slug ? [page.slug] : [];
      }

      if (slugArray.length > 0) {
        paths.push({ locale, slug: slugArray });
      }
    }
  }

  // Add paths for the homepage
  for (const locale of locales) {
    paths.push({
      locale,
      slug: [],
    });
  }

  logger.debug({ count: paths.length }, 'Generated static page paths');
  return paths;
}

type Args = {
  params: Promise<{
    locale: string;
    slug?: string[];
  }>;
};

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const params = await paramsPromise;
  const { locale = defaultLocale, slug } = params;

  // Build the full path from slug segments
  const fullPath = slug?.length ? `/${slug.join('/')}` : undefined;
  const currentSlug = slug?.length ? slug.at(-1) : undefined;

  const homePageId = await getHomePageId();

  let page: Awaited<ReturnType<typeof queryPage>> | undefined;
  if (!currentSlug || !fullPath) {
    // Homepage
    if (homePageId) {
      page = await queryPage({ id: homePageId, locale, draft: false });
    }
  } else {
    // Nested page
    page = await queryPageByBreadcrumbsUrl({ breadcrumbsUrl: fullPath, locale, draft: false });
  }

  if (!page) {
    return {
      title: 'Page Not Found',
    };
  }

  const website = await getCurrentWebsite();
  // The home page is canonical at the locale root, wherever its breadcrumbs put it.
  const home = page.id === homePageId || !fullPath;
  const path = home ? `/${locale}` : `/${locale}${fullPath}`;

  return generateMeta({ doc: page, website, path, home });
}

// Page component
export default async function Page({ params: paramsPromise }: Readonly<Args>) {
  const draftModeResult = await draftMode();
  const draft = draftModeResult.isEnabled;
  const params = await paramsPromise;

  // Extract locale and slug
  const { locale = defaultLocale, slug } = params;

  // Return 404 for invalid locale
  if (!locales.includes(locale)) {
    const headersData = await headers();
    const ip =
      headersData.get('x-forwarded-for')?.split(',')[0].trim() ||
      headersData.get('x-real-ip') ||
      'unknown';
    const userAgent = headersData.get('user-agent') || 'unknown';

    logger.info({ locale, ip, userAgent }, 'Invalid locale access attempt');
    // Not a locale, so maybe an old URL (/nyheter/<slug>) with a redirect
    return <PayloadRedirects permanent url={`/${[locale, ...(slug ?? [])].join('/')}`} />;
  }

  // Build the full path from slug segments (this is the breadcrumbs URL)
  const fullPath = slug?.length ? `/${slug.join('/')}` : undefined;
  // Get the last segment (the page's own slug)
  const currentSlug = slug?.length ? slug.at(-1) : undefined;

  let page: Awaited<ReturnType<typeof queryPage>> | undefined;
  if (!currentSlug || !fullPath) {
    // Handle the homepage logic
    const homePageId = await getHomePageId();
    if (!homePageId) {
      logger.warn('No homepage found');
      notFound();
    }

    // Query the page using the homepage ID
    page = await queryPage({ id: homePageId, locale, draft });
  } else {
    // Query the page using breadcrumbs URL for nested pages
    page = await queryPageByBreadcrumbsUrl({ breadcrumbsUrl: fullPath, locale, draft });
  }

  if (!page) {
    return <PayloadRedirects permanent url={`/${locale}${fullPath ?? ''}`} />;
  }

  const { title, lead, heroStyle, image, breadcrumbs, story } = page;

  if (heroStyle === 'poster') {
    // The first block slides up over the field when it is a poster card.
    const first = story?.[0];
    const overlap = first?.blockType === 'archive' && first.layout === 'poster';

    return (
      <div className={posterStyles.page}>
        <LivePreviewListener />
        <PosterHero title={title} lead={lead} overlap={overlap} />
        {story && story.length > 0 && (
          <Container
            className={
              overlap ? `${posterStyles.blocks} ${posterStyles.blocksOverlap}` : posterStyles.blocks
            }
          >
            <RenderBlocks blocks={story} locale={locale} />
          </Container>
        )}
      </div>
    );
  }

  return (
    <>
      <LivePreviewListener />
      {breadcrumbs && Array.isArray(breadcrumbs) && breadcrumbs.length > 1 && (
        <nav className="mb-4">
          <Breadcrumbs LinkComponent={Link}>
            <Breadcrumb href="/">{locale === 'en' ? 'Home' : 'Hjem'}</Breadcrumb>
            {breadcrumbs.map((bc, idx) => (
              <Breadcrumb key={bc.id || `bc-${idx}`} href={bc.url || undefined}>
                {bc.label || ''}
              </Breadcrumb>
            ))}
          </Breadcrumbs>
        </nav>
      )}
      <Story className="container mx-auto p-3">
        <StoryHeader>
          <Hero title={title} image={image} />
        </StoryHeader>
        {story && story.length > 0 && <RenderBlocks blocks={story} locale={locale} />}
      </Story>
    </>
  );
}

// Get the homepage ID from the environment
const getHomePageId = cache(async (): Promise<string | null> => {
  const payload = await getPayload({ config: configPromise });
  const host = (await headers()).get('host');

  if (!host) {
    logger.warn('No host header found');
    return null;
  }

  const website = await payload.find({
    collection: 'websites',
    pagination: false,
    limit: 1,
    where: {
      domains: {
        contains: host,
      },
    },
  });

  if (
    website.docs.length &&
    website.docs[0]?.homePage &&
    typeof website.docs[0].homePage === 'object'
  ) {
    return 'id' in website.docs[0].homePage ? website.docs[0].homePage.id : null;
  }

  logger.warn({ host }, 'No website configuration found for host');
  return null;
});

// Query a page dynamically based on ID or slug
const queryPage = cache(
  async ({
    id,
    slug,
    locale,
    draft,
  }: {
    id?: string;
    slug?: string;
    locale: string;
    draft: boolean;
  }) => {
    const payload = await getPayload({ config: configPromise });

    const where: Where = {};

    if (id) {
      where.id = { equals: id };
    } else if (slug) {
      where.slug = { equals: slug };
    }

    if (Object.keys(where).length === 0) {
      logger.warn('No valid filter provided for queryPage');
      return null;
    }

    const websiteId = await getCurrentWebsiteId();
    if (!websiteId) return null;

    try {
      const result = await payload.find({
        collection: 'pages',
        draft,
        limit: 1,
        depth: 3,
        pagination: false,
        overrideAccess: draft,
        // @ts-expect-error - Payload's locale parameter type doesn't match our string type
        locale,
        where: { and: [where, siteWhere(payload, 'pages', websiteId, { draft })] },
        select: contentSelection,
      });

      if (!result.docs?.length) {
        logger.info({ where }, 'No page found for query');
        return null;
      }

      return result.docs[0];
    } catch (error) {
      logger.error({ error, where }, 'Error querying page');
      return null;
    }
  },
);

// Query a page by its breadcrumbs URL (for nested pages)
const queryPageByBreadcrumbsUrl = cache(
  async ({
    breadcrumbsUrl,
    locale,
    draft,
  }: {
    breadcrumbsUrl: string;
    locale: string;
    draft: boolean;
  }) => {
    const payload = await getPayload({ config: configPromise });

    const websiteId = await getCurrentWebsiteId();
    if (!websiteId) return null;

    try {
      // Fetch the site's pages and filter by breadcrumbs URL
      // Note: Payload doesn't support querying nested array fields directly,
      // so we fetch pages and filter in memory. For large sites, consider
      // adding a denormalized fullPath field on the page document.
      const result = await payload.find({
        collection: 'pages',
        draft,
        limit: 1000,
        depth: 3,
        pagination: false,
        overrideAccess: draft,
        // @ts-expect-error - Payload's locale parameter type doesn't match our string type
        locale,
        where: siteWhere(payload, 'pages', websiteId, { draft }),
        select: contentSelection,
      });

      // Find the page where the last breadcrumb's URL matches
      const page = result.docs.find((doc) => {
        const breadcrumbs = doc.breadcrumbs as Array<{ url?: string | null }> | null;
        if (!breadcrumbs || breadcrumbs.length === 0) return false;
        const lastBreadcrumb = breadcrumbs.at(-1);
        return lastBreadcrumb?.url === breadcrumbsUrl;
      });

      if (!page) {
        const headersData = await headers();
        const ip =
          headersData.get('x-forwarded-for')?.split(',')[0].trim() ||
          headersData.get('x-real-ip') ||
          'unknown';
        const userAgent = headersData.get('user-agent') || 'unknown';

        logger.info({ breadcrumbsUrl, ip, userAgent }, 'No page found for breadcrumbs URL');
        return null;
      }

      return page;
    } catch (error) {
      logger.error({ error, breadcrumbsUrl }, 'Error querying page by breadcrumbs URL');
      return null;
    }
  },
);

// Fields to select when querying pages
const contentSelection: PagesSelect = {
  title: true,
  lead: true,
  heroStyle: true,
  slug: true,
  image: true,
  contributors: true,
  license: true,
  publishedAt: true,
  parent: true,
  breadcrumbs: true,
  story: {
    archive: {
      title: true,
      description: true,
      relationTo: true,
      topics: true,
      layout: true,
      showImages: true,
      showAllLink: true,
      limit: true,
      skip: true,
    },
    content: true,
    image: {
      media: true,
      caption: true,
    },
    products: {
      products: true,
      showImage: true,
    },
    happenings: true,
  },
};
