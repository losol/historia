import { afterEach, describe, expect, it, vi } from 'vitest';
import { localeFromPath } from './pageLocale';

describe('localeFromPath', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads the first segment when the site has that locale', () => {
    vi.stubEnv('NEXT_PUBLIC_CMS_LOCALES', 'no,en');
    expect(localeFromPath('/en/c/courses/hjerte--abc')).toBe('en');
    expect(localeFromPath('/no')).toBe('no');
  });

  it('is null for other paths', () => {
    vi.stubEnv('NEXT_PUBLIC_CMS_LOCALES', 'no,en');
    expect(localeFromPath('/')).toBeNull();
    expect(localeFromPath('/de/side')).toBeNull();
    expect(localeFromPath('/api/websites')).toBeNull();
  });
});
