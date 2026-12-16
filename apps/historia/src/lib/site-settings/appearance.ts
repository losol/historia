import type { Website } from '@/payload-types';

/**
 * The ratio-ui theme a website wears: its palette, fonts and shapes. `default` is
 * ratio-ui's standard theme, which needs no attribute. A new named theme also needs
 * its stylesheet imported in the frontend layout.
 */
export const themes = ['default', 'bureau', 'ink'] as const;
export type SiteTheme = (typeof themes)[number];

/**
 * Light, dark, or both: `both` follows the visitor's system setting and shows a
 * toggle so they can switch.
 */
export const colorSchemes = ['light', 'dark', 'both'] as const;
export type SiteColorScheme = (typeof colorSchemes)[number];

/**
 * The footer: `classic` is the site title and publisher on the page's surface;
 * `display` a dark block with the site title very large across it.
 */
export const footerStyles = ['classic', 'display'] as const;
export type SiteFooterStyle = (typeof footerStyles)[number];

/**
 * The footer's fill, ratio-ui's `FooterSurface`: a faint press on the page,
 * none, a band in a brand color, or a deep dark block. Unset, it follows the
 * style: `default` for classic, `dark` for display.
 */
export const footerSurfaces = [
  'default',
  'transparent',
  'primary',
  'secondary',
  'accent',
  'dark',
] as const;
export type SiteFooterSurface = (typeof footerSurfaces)[number];

const defaultFooterSurface: Record<SiteFooterStyle, SiteFooterSurface> = {
  classic: 'default',
  display: 'dark',
};

export type Appearance = {
  theme: SiteTheme;
  colorScheme: SiteColorScheme;
  footer: SiteFooterStyle;
  footerSurface: SiteFooterSurface;
};

export const defaultAppearance: Appearance = {
  theme: 'default',
  colorScheme: 'both',
  footer: 'classic',
  footerSurface: 'default',
};

const isOneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (values as readonly string[]).includes(value);

/** The website's appearance, with defaults for anything unset or no longer offered. */
export function getAppearance(website: Pick<Website, 'siteSettings'> | null): Appearance {
  const appearance = website?.siteSettings?.appearance;
  const footer = isOneOf(footerStyles, appearance?.footer)
    ? appearance.footer
    : defaultAppearance.footer;
  return {
    theme: isOneOf(themes, appearance?.theme) ? appearance.theme : defaultAppearance.theme,
    colorScheme: isOneOf(colorSchemes, appearance?.colorScheme)
      ? appearance.colorScheme
      : defaultAppearance.colorScheme,
    footer,
    footerSurface: isOneOf(footerSurfaces, appearance?.footerSurface)
      ? appearance.footerSurface
      : defaultFooterSurface[footer],
  };
}

/**
 * The attributes ratio-ui reads on `<html>`: `data-theme` for the palette and
 * `data-color-scheme` for light or dark. For `both`, the color scheme is left to
 * the InitTheme script, which knows the visitor's preference.
 */
export function htmlThemeAttributes({
  theme,
  colorScheme,
}: Pick<Appearance, 'theme' | 'colorScheme'>) {
  return {
    'data-theme': theme === 'default' ? undefined : theme,
    'data-color-scheme': colorScheme === 'both' ? undefined : colorScheme,
  };
}
