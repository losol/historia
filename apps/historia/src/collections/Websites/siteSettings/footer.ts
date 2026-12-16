import type { Field } from 'payload';
import { externalLinkBlock, internalLinkBlock, Nav } from '@/blocks/Nav/config';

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
      name: 'navigation',
      label: 'Footer Navigation',
      type: 'blocks',
      blocks: [Nav],
      admin: {
        description: 'Columns of links. Each column can have a title.',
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
