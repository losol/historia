import type { Field } from 'payload';
import {
  colorSchemes,
  defaultAppearance,
  footerStyles,
  footerSurfaces,
  themes,
} from '@/lib/site-settings/appearance';

const themeLabels: Record<(typeof themes)[number], string> = {
  default: 'Default',
  bureau: 'Bureau',
  ink: 'Ink',
};

const colorSchemeLabels: Record<(typeof colorSchemes)[number], string> = {
  light: 'Light',
  dark: 'Dark',
  both: 'Both (follows the visitor, who can switch)',
};

const footerStyleLabels: Record<(typeof footerStyles)[number], string> = {
  classic: 'Classic: site title and publisher',
  display: 'Display: a dark block with the site title very large',
};

const footerSurfaceLabels: Record<(typeof footerSurfaces)[number], string> = {
  default: 'Default: a faint shade of the page',
  transparent: 'Transparent: no fill',
  primary: 'Primary: a band in the primary color',
  secondary: 'Secondary: a band in the secondary color',
  accent: 'Accent: a band in the accent color',
  dark: 'Dark: a deep dark block',
};

export const appearance: Field = {
  name: 'appearance',
  label: 'Appearance',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'theme',
          label: 'Theme',
          type: 'select',
          defaultValue: defaultAppearance.theme,
          options: themes.map((value) => ({ label: themeLabels[value], value })),
          admin: {
            width: '50%',
            description: 'The ratio-ui theme: colors, fonts and shapes.',
          },
        },
        {
          name: 'colorScheme',
          label: 'Color scheme',
          type: 'select',
          defaultValue: defaultAppearance.colorScheme,
          options: colorSchemes.map((value) => ({ label: colorSchemeLabels[value], value })),
          admin: {
            width: '50%',
            description: 'Light, dark, or both with a toggle for the visitor.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'footer',
          label: 'Footer',
          type: 'select',
          defaultValue: defaultAppearance.footer,
          options: footerStyles.map((value) => ({ label: footerStyleLabels[value], value })),
          admin: {
            width: '50%',
            description:
              'A soft hyphen in the site title breaks it there and sets the rest in italic.',
          },
        },
        {
          name: 'footerSurface',
          label: 'Footer fill',
          type: 'select',
          options: footerSurfaces.map((value) => ({ label: footerSurfaceLabels[value], value })),
          admin: {
            width: '50%',
            description: 'Empty follows the style: default for classic, dark for display.',
          },
        },
      ],
    },
  ],
};
