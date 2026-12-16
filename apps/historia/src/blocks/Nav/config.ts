import type { Block } from 'payload';
import { url } from '@/fields/url';

/**
 * The collections a navigation link can point to: those with a page of their
 * own on the site. Pages live at their path, the rest at
 * `/{locale}/c/{collection}/{slug}--{resourceId}`.
 */
export const linkableCollections = ['pages', 'articles', 'courses', 'products'] as const;
export type LinkableCollection = (typeof linkableCollections)[number];

/** A link to a page or another document on the site. The text is per language. */
export const internalLinkBlock: Block = {
  slug: 'internalLink',
  labels: {
    singular: 'Internal Link',
    plural: 'Internal Links',
  },
  fields: [
    {
      name: 'text',
      label: 'Link Text',
      type: 'text',
      localized: true,
      required: false,
      admin: {
        description: 'Optional. If empty, uses the title of what it links to.',
      },
    },
    {
      name: 'doc',
      label: 'Links to',
      type: 'relationship',
      relationTo: [...linkableCollections],
      required: true,
      admin: {
        description: 'A page, article, course or product on this website.',
      },
    },
  ],
};

/** A link to another website. The text is per language, the address is not. */
export const externalLinkBlock: Block = {
  slug: 'externalLink',
  labels: {
    singular: 'External Link',
    plural: 'External Links',
  },
  fields: [
    {
      name: 'text',
      label: 'Link Text',
      type: 'text',
      localized: true,
      admin: {
        description: 'Optional. If empty, uses the address without https:// and www.',
      },
    },
    url,
    {
      name: 'openInNewTab',
      label: 'Open in New Tab',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
};

const separatorBlock: Block = {
  slug: 'separator',
  labels: {
    singular: 'Separator',
    plural: 'Separators',
  },
  fields: [
    {
      name: 'style',
      label: 'Separator Style',
      type: 'select',
      defaultValue: 'line',
      options: [
        { label: 'Line', value: 'line' },
        { label: 'Space', value: 'space' },
        { label: 'Dots', value: 'dots' },
      ],
    },
  ],
};

/**
 * A section of navigation: an optional title and its links. The links are the
 * same in every language; their texts and the title are per language.
 */
export const Nav: Block = {
  slug: 'nav',
  interfaceName: 'NavBlock',
  fields: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      localized: true,
      required: false,
      admin: {
        description: 'Optional heading for this navigation section',
        placeholder: 'e.g., Company, Legal, Resources',
      },
    },
    {
      name: 'items',
      label: 'Navigation Items',
      type: 'blocks',
      blocks: [internalLinkBlock, externalLinkBlock, separatorBlock],
      admin: {
        description: 'Add links and separators for navigation',
      },
    },
  ],
};
