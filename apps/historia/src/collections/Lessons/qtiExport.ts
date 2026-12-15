import { strToU8, zipSync } from 'fflate';
import type { Endpoint, PayloadRequest, TypedLocale } from 'payload';
import { qtiPackage } from '@/lib/courses/qti/package';
import type { Lesson, Website } from '@/payload-types';
import { getServerSideURL } from '@/utilities/getURL';

/**
 * `GET /api/lessons/:id/qti?locale=no[&draft=true]`: the lesson's questions as
 * a QTI 3.0 package (a zip), for another learning platform or for safekeeping
 * (ADR 0012, "Standards"). It holds the answer key, so it goes only to those
 * who may read the lesson through the API: the lesson is read with the
 * collection's own access, which keeps lessons to people with a role on its
 * website. The published lesson unless `draft=true`.
 */

const website = (lesson: Lesson): Website | null =>
  lesson.tenant && typeof lesson.tenant === 'object' ? lesson.tenant : null;

/** The website's canonical origin: its first domain, https except in development. */
export function originOf(site: Pick<Website, 'domains'> | null): string {
  const domain = site?.domains?.find((candidate) => candidate?.trim())?.trim();
  if (!domain) return getServerSideURL();
  return `${process.env.NODE_ENV === 'production' ? 'https' : 'http'}://${domain}`;
}

/** A file name from the slug: letters, digits and dashes only. */
const fileName = (lesson: Lesson): string =>
  `${(lesson.slug || lesson.resourceId).replace(/[^A-Za-z0-9-]+/g, '-').slice(0, 80)}-qti.zip`;

async function handler(req: PayloadRequest): Promise<Response> {
  const id = req.routeParams?.id;
  if (!req.user) return Response.json({ error: 'Log in to export questions.' }, { status: 401 });
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }

  const params = req.searchParams;
  const locales = req.payload.config.localization
    ? req.payload.config.localization.localeCodes
    : [];
  const asked = params.get('locale');
  const locale = (asked && locales.includes(asked) ? asked : (locales[0] ?? 'en')) as TypedLocale;
  const draft = params.get('draft') === 'true';

  let lesson: Lesson;
  try {
    lesson = (await req.payload.findByID({
      collection: 'lessons',
      id,
      locale,
      draft,
      depth: 2,
      overrideAccess: false,
      user: req.user,
    })) as Lesson;
  } catch {
    // Not there, or not for this user: the same answer for both.
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }

  const pkg = qtiPackage(
    { resourceId: lesson.resourceId, title: lesson.title, story: lesson.story },
    { lang: locale, context: { origin: originOf(website(lesson)) } },
  );
  const zip = zipSync(Object.fromEntries(pkg.files.map((file) => [file.path, strToU8(file.xml)])), {
    level: 6,
  });

  return new Response(zip, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${fileName(lesson)}"`,
      'Cache-Control': 'private, no-store',
      'X-QTI-Items': String(pkg.items),
      'X-QTI-Skipped': String(pkg.skipped),
    },
  });
}

export const qtiExport: Endpoint = { path: '/:id/qti', method: 'get', handler };
