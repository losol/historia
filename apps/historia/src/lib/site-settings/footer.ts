/**
 * The bottom bar's copyright line. The editor's line, with `{year}` replaced
 * by the year; without one, `© {year}` and the owner (the publisher, or the
 * site title). Null when there is nothing to say.
 */
export function copyrightLine(
  template: string | null | undefined,
  { year, owner }: { year: number; owner?: string | null },
): string | null {
  const line = template?.trim();
  if (line) return line.replaceAll('{year}', String(year));
  const name = owner?.trim();
  return name ? `© ${year} ${name}` : null;
}

/** The publisher block's built-in text in the page's language; ratio-ui's is English. */
export function publisherLabels(locale: string) {
  return locale === 'en'
    ? undefined
    : { organizationNumber: (organizationNumber: string) => `Org.nr. ${organizationNumber}` };
}
