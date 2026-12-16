import { describe, expect, it } from 'vitest';
import type { FooterTextBlock, Page } from '@/payload-types';
import { footerColumns } from './columns';

const paragraph = (text: string) => ({
  type: 'paragraph',
  version: 1,
  children: text ? [{ type: 'text', version: 1, text }] : [],
});

const richText = (...paragraphs: string[]) =>
  ({
    root: {
      type: 'root',
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      children: paragraphs.map(paragraph),
    },
  }) as FooterTextBlock['text'];

const page = { id: 'p1', slug: 'om', title: 'Om' } as unknown as Page;

describe('footerColumns', () => {
  it('keeps the editor order across kinds', () => {
    const columns = footerColumns(
      [
        { id: 'pub', blockType: 'footerPublisher' },
        {
          id: 'nav',
          blockType: 'nav',
          title: 'Om oss',
          items: [
            { id: 'l1', blockType: 'internalLink', doc: { relationTo: 'pages', value: page } },
          ],
        },
        { id: 'txt', blockType: 'footerText', title: ' Besøk oss ', text: richText('Storgata 1') },
      ],
      'no',
    );
    expect(columns.map((c) => [c.kind, c.key])).toEqual([
      ['publisher', 'pub'],
      ['links', 'nav'],
      ['text', 'txt'],
    ]);
    const [, links, text] = columns;
    expect(links.kind === 'links' && links.section.title).toBe('Om oss');
    expect(links.kind === 'links' && links.section.items).toEqual([
      expect.objectContaining({ href: '/no/om', label: 'Om' }),
    ]);
    expect(text.kind === 'text' && text.title).toBe('Besøk oss');
  });

  it('leaves out columns with nothing to show', () => {
    const columns = footerColumns(
      [
        {
          id: 'nav',
          blockType: 'nav',
          items: [{ id: 'l1', blockType: 'externalLink', url: '' }],
        },
        { id: 'empty', blockType: 'footerText', text: richText('', '  ') },
        { id: 'missing', blockType: 'footerText', text: undefined as never },
      ],
      'no',
    );
    expect(columns).toEqual([]);
  });

  it('keys blocks without an id by their place', () => {
    const columns = footerColumns([{ blockType: 'footerPublisher' }], 'en');
    expect(columns).toEqual([{ kind: 'publisher', key: '0' }]);
  });

  it('is empty without columns', () => {
    expect(footerColumns(null, 'no')).toEqual([]);
  });
});
