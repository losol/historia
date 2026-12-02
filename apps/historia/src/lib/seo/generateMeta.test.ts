import { describe, expect, it } from 'vitest';
import type { Media, Website } from '@/payload-types';
import { generateMeta } from './generateMeta';

const website = {
  id: 'w1',
  title: 'Eksempelsiden',
  domains: ['www.example.no', 'old.example.no'],
  meta: { description: 'Om alt og ingenting' },
} as unknown as Website;

const media = {
  id: 'm1',
  url: '/api/media/file/photo.png',
  sizes: { socialShare: { url: '/api/media/file/photo-1200x630.png', width: 1200, height: 630 } },
} as unknown as Media;

const article = {
  title: 'En sak ',
  lead: 'Ingressen. ',
  publishedAt: '2026-11-30T08:00:00.000Z',
  image: { media },
};

describe('generateMeta', () => {
  it('shares an article on the first domain, with its picture, date, site and locale', async () => {
    const meta = await generateMeta({
      doc: article,
      website,
      path: '/no/c/artikler/en-sak--abc',
      type: 'article',
    });
    expect(meta.alternates?.canonical).toBe('http://www.example.no/no/c/artikler/en-sak--abc');
    expect(meta.openGraph).toMatchObject({
      type: 'article',
      publishedTime: '2026-11-30T08:00:00.000Z',
      siteName: 'Eksempelsiden',
      locale: 'nb_NO',
      title: 'En sak',
      description: 'Ingressen.',
      url: 'http://www.example.no/no/c/artikler/en-sak--abc',
      images: [
        {
          url: 'http://www.example.no/api/media/file/photo-1200x630.png',
          width: 1200,
          height: 630,
        },
      ],
    });
    expect(meta.title).toBe('En sak');
  });

  it('shares a page as a website even when it has a date, in English for /en', async () => {
    const meta = await generateMeta({
      doc: { title: 'About', publishedAt: '2026-11-30T08:00:00.000Z' },
      website,
      path: '/en/about',
    });
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      locale: 'en_US',
      siteName: 'Eksempelsiden',
    });
    expect(meta.openGraph).not.toHaveProperty('publishedTime');
  });

  it('titles the home page with the site name alone, unless it has an SEO title', async () => {
    const home = await generateMeta({ doc: { title: 'Hjem' }, website, path: '/no', home: true });
    expect(home.title).toEqual({ absolute: 'Eksempelsiden' });
    expect(home.openGraph).toMatchObject({ title: 'Eksempelsiden' });

    const own = await generateMeta({
      doc: { title: 'Hjem', meta: { title: 'Velkommen' } },
      website,
      path: '/no',
      home: true,
    });
    expect(own.title).toEqual({ absolute: 'Velkommen' });
  });

  it('does not repeat the site name when the page is titled as the site', async () => {
    const meta = await generateMeta({ doc: { title: 'Eksempelsiden' }, website, path: '/no' });
    expect(meta.title).toEqual({ absolute: 'Eksempelsiden' });
  });

  it('falls back to the site name and description for a page without its own', async () => {
    const meta = await generateMeta({ doc: {}, website, path: '/no' });
    expect(meta.openGraph).toMatchObject({
      title: 'Eksempelsiden',
      description: 'Om alt og ingenting',
    });
  });
});
