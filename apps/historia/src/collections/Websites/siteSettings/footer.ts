import type { Field } from 'payload';
import { externalLinkBlock, internalLinkBlock, Nav } from '@/blocks/Nav/config';
import { socialPlatformNames, socialPlatforms } from '@/lib/site-settings/social';

/** A profile address must be a full https address. */
const validateProfileUrl = (value: unknown): true | string => {
  if (typeof value !== 'string' || !value) return 'Add the address of the profile.';
  try {
    return new URL(value).protocol === 'https:' ? true : 'Use an https:// address.';
  } catch {
    return 'Use a full address, starting with https://.';
  }
};

/**
 * The footer: the site's name with a short line under it, columns of links,
 * the publisher, icons for the website's social profiles, and a bottom bar with
 * the copyright and a few links. Texts are per language; links and profiles are
 * the same in all. Its look (classic or display, and its fill) is under
 * Appearance.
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
      name: 'social',
      label: 'Social profiles',
      type: 'array',
      labels: { singular: 'Profile', plural: 'Profiles' },
      admin: {
        description: 'Shown as icons, in this order.',
        initCollapsed: true,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'platform',
              label: 'Platform',
              type: 'select',
              required: true,
              options: socialPlatforms.map((value) => ({
                label: socialPlatformNames[value],
                value,
              })),
              admin: { width: '30%' },
            },
            {
              name: 'url',
              label: 'Address',
              type: 'text',
              required: true,
              validate: validateProfileUrl,
              admin: { width: '70%', placeholder: 'https://' },
            },
          ],
        },
      ],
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
