import type { Block } from 'payload';
import { Nav } from '@/blocks/Nav/config';

/**
 * A column of text, such as an address, opening hours or a few words about the
 * site. The title and text are per language.
 */
export const footerTextBlock: Block = {
  slug: 'footerText',
  interfaceName: 'FooterTextBlock',
  labels: {
    singular: 'Text',
    plural: 'Texts',
  },
  fields: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      localized: true,
      admin: {
        description: 'Optional heading for the column.',
      },
    },
    {
      name: 'text',
      label: 'Text',
      type: 'richText',
      localized: true,
      required: true,
    },
  ],
};

/**
 * The publisher's name, organisation number and contact details, from the
 * website's publisher. Shown only where this block is placed.
 */
export const footerPublisherBlock: Block = {
  slug: 'footerPublisher',
  interfaceName: 'FooterPublisherBlock',
  labels: {
    singular: 'Publisher',
    plural: 'Publishers',
  },
  fields: [],
};

/** What a footer column can be: links, text or the publisher. */
export const footerColumnBlocks: Block[] = [Nav, footerTextBlock, footerPublisherBlock];
