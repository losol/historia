import type { Field } from 'payload';
import { externalLinkBlock, internalLinkBlock } from '@/blocks/Nav/config';
import { footerColumnBlocks } from './footerColumns';

/**
 * The footer: the site's name with a short line under it, columns of links,
 * the publisher, and a bottom bar with the copyright and a few links. Texts are
 * per language; links are the same in all. Its look (classic or display, and
 * its fill) is under Appearance.
 */
export const footer: Field = {
  name: 'footer',
  label: 'Footer',
  type: 'group',
  fields: [
    {
      name: 'tagline',
      label: 'Tagline',
      type: 'text',
      localized: true,
      admin: {
        description: 'A short line under the site name, such as what the website is for.',
      },
    },
    {
      // Named for what it first held; the columns are more than links now.
      name: 'navigation',
      label: 'Columns',
      type: 'blocks',
      blocks: footerColumnBlocks,
      admin: {
        description:
          'The columns, in order: links, text (such as an address) or the publisher. The publisher shows only where it is placed.',
      },
    },
    {
      name: 'copyright',
      label: 'Copyright line',
      type: 'text',
      localized: true,
      admin: {
        description:
          '{year} is replaced by the current year. Empty: "© {year}" and the publisher, or the site title.',
      },
    },
    {
      name: 'bottomLinks',
      label: 'Bottom bar links',
      type: 'blocks',
      blocks: [internalLinkBlock, externalLinkBlock],
      admin: {
        description: 'Small links next to the copyright, such as privacy and cookies.',
      },
    },
  ],
};
