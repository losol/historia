import { getDocUrl } from '@/app/(frontend)/[locale]/c/[collection]/pageCollections';
import type { NavBlock, Website } from '@/payload-types';
import { getPageUrl } from '@/utilities/getPageUrl';

export type NavLink = {
  key: string;
  href: string;
  label: string;
  external: boolean;
  newTab: boolean;
};

export type NavItem = NavLink | { key: string; separator: 'line' | 'space' | 'dots' };

export type NavSection = {
  key: string;
  title: string | null;
  items: NavItem[];
};

type NavItemBlock = NonNullable<NavBlock['items']>[number];
type InternalLinkBlock = Extract<NavItemBlock, { blockType: 'internalLink' }>;
type ExternalLinkBlock = Extract<NavItemBlock, { blockType: 'externalLink' }>;

/** A link in the bottom bar: the same internal and external links as in a section. */
export type BottomLinkBlock = NonNullable<
  NonNullable<NonNullable<Website['siteSettings']>['footer']>['bottomLinks']
>[number];

/**
 * Where an internal link goes, and its fallback label. Pages live at their path
 * (nested ones at their breadcrumb URL); articles, courses and products at
 * `/{locale}/c/{collection}/{slug}--{resourceId}`. Null when what it links to is
 * not populated, or lacks what its address needs.
 */
function internalTarget(
  doc: InternalLinkBlock['doc'],
  locale: string,
): { href: string; title: string } | null {
  if (!doc || typeof doc.value !== 'object' || !doc.value) return null;
  if (doc.relationTo === 'pages') {
    const page = doc.value;
    if (!page.slug) return null;
    const path = page.breadcrumbs?.at(-1)?.url || page.slug;
    return { href: getPageUrl(path, locale), title: page.title || page.slug };
  }
  const { slug, resourceId, title } = doc.value;
  if (!slug || !resourceId) return null;
  return {
    href: getDocUrl({ locale, collection: doc.relationTo, slug, resourceId }),
    title: title || slug,
  };
}

/** An address as a label: `https://www.losol.no/om` → `losol.no/om`. */
function addressLabel(url: string): string {
  return url
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');
}

/** A link block as a link with an href for the locale, or null if it has nowhere to go. */
export function navLink(
  item: InternalLinkBlock | ExternalLinkBlock,
  key: string,
  locale: string,
): NavLink | null {
  if (item.blockType === 'internalLink') {
    const target = internalTarget(item.doc, locale);
    if (!target) return null;
    return {
      key,
      href: target.href,
      label: item.text || target.title,
      external: false,
      newTab: false,
    };
  }
  if (!item.url) return null;
  return {
    key,
    href: item.url,
    label: item.text?.trim() || addressLabel(item.url),
    external: true,
    newTab: Boolean(item.openInNewTab),
  };
}

/** The navigation as sections with their titles, links and separators. */
export function navSections(
  navigation: NavBlock[] | null | undefined,
  locale: string,
): NavSection[] {
  return (navigation ?? []).map((block, blockIndex) => {
    const sectionKey = block.id || String(blockIndex);
    const items: NavItem[] = [];
    for (const [itemIndex, item] of (block.items ?? []).entries()) {
      const key = item.id || `${sectionKey}-${itemIndex}`;
      if (item.blockType === 'separator') {
        items.push({ key, separator: item.style ?? 'line' });
        continue;
      }
      const link = navLink(item, key, locale);
      if (link) items.push(link);
    }
    return { key: sectionKey, title: block.title?.trim() || null, items };
  });
}

/** The links of a navigation setting, flattened and with hrefs for the locale. Separators are left out. */
export function navLinks(navigation: NavBlock[] | null | undefined, locale: string): NavLink[] {
  return navSections(navigation, locale).flatMap((section) =>
    section.items.filter((item): item is NavLink => 'href' in item),
  );
}

/** The bottom bar's links, with hrefs for the locale. */
export function bottomLinks(
  blocks: BottomLinkBlock[] | null | undefined,
  locale: string,
): NavLink[] {
  return (blocks ?? []).flatMap((item, index) => {
    const link = navLink(item, item.id || `bottom-${index}`, locale);
    return link ? [link] : [];
  });
}
