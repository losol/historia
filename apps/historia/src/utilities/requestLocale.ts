import type { PayloadRequest, TypedLocale } from 'payload';

/** The `?locale=` a request asks for, if the config has it; else the first locale. */
export function requestLocale(req: PayloadRequest): TypedLocale {
  const locales = req.payload.config.localization
    ? req.payload.config.localization.localeCodes
    : [];
  const asked = req.searchParams.get('locale');
  return (asked && locales.includes(asked) ? asked : (locales[0] ?? 'en')) as TypedLocale;
}
