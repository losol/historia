import type { FieldHook } from 'payload';

export const formatSlug = (val: string): string => {
  if (!val) return '';

  val = val.toLowerCase();

  // Define character conversions
  const conversions: { [key: string]: string } = {
    e: 'æ|ä',
    o: 'ø|ö',
    a: 'å',
  };

  // Replace Norwegian and other special characters
  for (const [replacement, pattern] of Object.entries(conversions)) {
    val = val.replace(new RegExp(pattern, 'gi'), replacement); // Case-insensitive
  }

  // Final formatting (spaces to hyphens, remove invalid characters, lowercase)
  return (
    val
      .normalize('NFKD') // Normalize Unicode characters
      .replaceAll(/\p{Diacritic}/gu, '') // Remove diacritic marks
      .replaceAll(/[^a-z0-9 -]/g, '') // Remove invalid characters
      .replaceAll(/\s+/g, '-') // Replace spaces with hyphens
      // One hyphen at a time, and none at the ends: "Er det sant? " made "er-det-sant-", and
      // the URL "er-det-sant---id" with the "--" before the resource ID. A "--" inside
      // the slug would also be read as that separator.
      .replaceAll(/-{2,}/g, '-')
      .replaceAll(/^-|-$/g, '')
      .toLowerCase() // Convert to lowercase
  );
};

export const formatSlugHook =
  (fallback: string): FieldHook =>
  ({ data, operation, value }) => {
    if (typeof value === 'string') {
      return formatSlug(value);
    }

    // If creating or no existing slug, fallback to another field
    if (operation === 'create' || !data?.slug) {
      const fallbackData = data?.[fallback];

      if (fallbackData && typeof fallbackData === 'string') {
        return formatSlug(fallbackData);
      }
    }

    return value;
  };
