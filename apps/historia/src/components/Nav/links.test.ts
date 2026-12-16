import { describe, expect, it } from 'vitest';
import type { Article, Course, NavBlock, Page } from '@/payload-types';
import { bottomLinks, navLinks, navSections } from './links';

const page = (slug: string, title: string, parent?: string) =>
  ({
    id: `p-${slug}`,
    slug,
    title,
    breadcrumbs: parent ? [{ url: `/${parent}` }, { url: `/${parent}/${slug}` }] : undefined,
  }) as unknown as Page;

const course = { id: 'c1', slug: 'hjerte', resourceId: 'abc123', title: 'Hjertet' } as Course;
const article = { id: 'a1', slug: 'nyhet', title: 'Nyhet' } as Article;

const navigation: NavBlock[] = [
  {
    id: 's1',
    blockType: 'nav',
    title: '  Om oss ',
    items: [
      {
        id: 'i1',
        blockType: 'internalLink',
        doc: { relationTo: 'pages', value: page('om', 'Om') },
      },
      { id: 'i2', blockType: 'separator', style: 'dots' },
      {
        id: 'i3',
        blockType: 'internalLink',
        text: 'Kontakt oss',
        doc: { relationTo: 'pages', value: page('kontakt', 'Kontakt', 'om') },
      },
    ],
  },
  {
    id: 's2',
    blockType: 'nav',
    items: [
      { id: 'i4', blockType: 'internalLink', doc: { relationTo: 'courses', value: course } },
      // An article without a resource ID has no address, and is left out.
      { id: 'i5', blockType: 'internalLink', doc: { relationTo: 'articles', value: article } },
      // Not populated: left out.
      { id: 'i6', blockType: 'internalLink', doc: { relationTo: 'pages', value: 'p-x' } },
      {
        id: 'i7',
        blockType: 'externalLink',
        text: 'Losol',
        url: 'https://losol.no',
        openInNewTab: true,
      },
    ],
  },
];

describe('navSections', () => {
  it('keeps the sections, their titles, links and separators', () => {
    const sections = navSections(navigation, 'no');
    expect(sections.map((s) => s.title)).toEqual(['Om oss', null]);
    expect(sections[0]?.items).toEqual([
      { key: 'i1', href: '/no/om', label: 'Om', external: false, newTab: false },
      { key: 'i2', separator: 'dots' },
      { key: 'i3', href: '/no/om/kontakt', label: 'Kontakt oss', external: false, newTab: false },
    ]);
  });

  it('links a course at its collection path, in the locale', () => {
    const [link] = navSections(navigation, 'en')[1]?.items ?? [];
    expect(link).toMatchObject({ href: '/en/c/courses/hjerte--abc123', label: 'Hjertet' });
  });

  it('leaves out links with nowhere to go', () => {
    const keys = navSections(navigation, 'no')[1]?.items.map((item) => item.key);
    expect(keys).toEqual(['i4', 'i7']);
  });
});

describe('navLinks', () => {
  it('flattens the sections and drops separators', () => {
    expect(navLinks(navigation, 'no').map((link) => link.key)).toEqual(['i1', 'i3', 'i4', 'i7']);
  });

  it('marks external links and whether they open a new tab', () => {
    expect(navLinks(navigation, 'no').at(-1)).toEqual({
      key: 'i7',
      href: 'https://losol.no',
      label: 'Losol',
      external: true,
      newTab: true,
    });
  });

  it('is empty without navigation', () => {
    expect(navLinks(undefined, 'no')).toEqual([]);
  });
});

describe('external links without text', () => {
  it('use the address without scheme and www', () => {
    const [link] = navLinks(
      [
        {
          blockType: 'nav',
          items: [{ blockType: 'externalLink', url: 'https://www.losol.no/om/' }],
        },
      ],
      'no',
    );
    expect(link?.label).toBe('losol.no/om');
  });
});

describe('bottomLinks', () => {
  it('resolves internal and external links', () => {
    const links = bottomLinks(
      [
        {
          blockType: 'internalLink',
          doc: { relationTo: 'pages', value: page('personvern', 'Personvern') },
        },
        { blockType: 'externalLink', text: 'Status', url: 'https://status.example.com' },
      ],
      'no',
    );
    expect(links.map((link) => [link.href, link.label, link.newTab])).toEqual([
      ['/no/personvern', 'Personvern', false],
      ['https://status.example.com', 'Status', false],
    ]);
  });
});
