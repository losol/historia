import type { Endpoint, PayloadRequest } from 'payload';
import { syllabusLessonIds } from '@/lib/courses/syllabus';
import {
  attemptStatements,
  byTimestamp,
  enrollmentStatements,
  lessonCompletedStatement,
  type XapiStatement,
} from '@/lib/courses/xapi/statements';
import type { Attempt, Course, Enrollment, Lesson, Progress } from '@/payload-types';
import { requestLocale } from '@/utilities/requestLocale';
import { siteOrigin } from '@/utilities/siteOrigin';

/**
 * `GET /api/courses/:id/xapi?locale=no`: the course's learning records as xAPI
 * statements (ADR 0012, "Standards"), oldest first: who enrolled, who completed
 * the course, and which of its lessons each of them has completed. A lesson
 * done in another course that shares it is done here too (progress is per
 * lesson), so it is included, with the course it was done in as its parent and
 * the same statement id as in that course's export. So is each test handed
 * in: `answered` for its questions, and `passed` or `failed`. They are
 * personal data, so they are read with the access of `enrollments`,
 * `progress` and `attempts`, which keeps them to the website's admins; anyone
 * else is refused. The reader is named by
 * user id, never by e-mail address or name.
 *
 * It is a snapshot of the records as they are now, in xAPI's shape: an undone
 * lesson is not there, and nothing says it was once done. Statements sent as
 * things happen, with a voiding statement for an undo, wait for a record store.
 */

const idOf = (value: string | { id: string } | null | undefined): string | null =>
  value == null ? null : typeof value === 'object' ? value.id : value;

/** A file name from the slug: letters, digits and dashes only. */
const fileName = (course: Course): string =>
  `${(course.slug || course.resourceId).replace(/[^A-Za-z0-9-]+/g, '-').slice(0, 80)}-xapi.json`;

const status = (error: unknown): number =>
  error && typeof error === 'object' && 'status' in error && typeof error.status === 'number'
    ? error.status
    : 500;

async function handler(req: PayloadRequest): Promise<Response> {
  const id = req.routeParams?.id;
  if (!req.user) return Response.json({ error: 'Log in to export records.' }, { status: 401 });
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }
  const locale = requestLocale(req);
  const asUser = { overrideAccess: false, user: req.user } as const;

  let course: Course;
  try {
    course = (await req.payload.findByID({
      collection: 'courses',
      id,
      locale,
      // A name in another language would be labelled as this one.
      fallbackLocale: false,
      depth: 1,
      ...asUser,
    })) as Course;
  } catch {
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }

  let enrollments: Enrollment[];
  let progress: Progress[] = [];
  let attempts: Attempt[] = [];
  try {
    enrollments = (
      await req.payload.find({
        collection: 'enrollments',
        where: { course: { equals: course.id } },
        depth: 0,
        pagination: false,
        ...asUser,
      })
    ).docs;
    const users = enrollments.map((enrollment) => idOf(enrollment.user)).filter(Boolean);
    const lessons = syllabusLessonIds(course.syllabus);
    if (users.length && lessons.length) {
      progress = (
        await req.payload.find({
          collection: 'progress',
          where: { and: [{ lesson: { in: lessons } }, { user: { in: users } }] },
          depth: 1,
          locale,
          fallbackLocale: false,
          pagination: false,
          select: { user: true, lesson: true, course: true, completedAt: true },
          ...asUser,
        })
      ).docs as Progress[];
      attempts = (
        await req.payload.find({
          collection: 'attempts',
          where: { and: [{ lesson: { in: lessons } }, { user: { in: users } }] },
          depth: 1,
          locale,
          fallbackLocale: false,
          pagination: false,
          ...asUser,
        })
      ).docs;
    }
  } catch (error) {
    // Only the website's admins read learning records.
    const code = status(error);
    return Response.json(
      { error: code === 403 ? 'Only the website’s admins can export records.' : 'Export failed.' },
      { status: code === 403 ? 403 : 500 },
    );
  }

  const site = { origin: siteOrigin(course.tenant), locale };
  const named = { resourceId: course.resourceId, title: course.title };
  const registrationOf = new Map(
    enrollments.map((enrollment) => [idOf(enrollment.user), enrollment.id]),
  );

  const statements: XapiStatement[] = [
    ...enrollments.flatMap((enrollment) => {
      const userId = idOf(enrollment.user);
      return userId
        ? enrollmentStatements(site, named, {
            id: enrollment.id,
            userId,
            enrolledAt: enrollment.enrolledAt,
            completedAt: enrollment.completedAt,
          })
        : [];
    }),
    ...progress.flatMap((row) => {
      const userId = idOf(row.user);
      const lesson = row.lesson && typeof row.lesson === 'object' ? (row.lesson as Lesson) : null;
      if (!userId || !lesson) return [];
      // Where it was done: this course, another that shares the lesson, or
      // none left (a deleted course). Its enrolment is this one only here.
      const where = row.course && typeof row.course === 'object' ? (row.course as Course) : null;
      const here = idOf(row.course) === course.id;
      return [
        lessonCompletedStatement(
          site,
          where ? { resourceId: where.resourceId, title: where.title } : null,
          { resourceId: lesson.resourceId, title: lesson.title },
          { id: row.id, userId, completedAt: row.completedAt },
          here ? registrationOf.get(userId) : null,
        ),
      ];
    }),
    ...attempts.flatMap((row) => {
      const userId = idOf(row.user);
      const lesson = row.lesson && typeof row.lesson === 'object' ? row.lesson : null;
      if (!userId || !lesson) return [];
      const where = row.course && typeof row.course === 'object' ? row.course : null;
      const here = idOf(row.course) === course.id;
      const stored = (row.answers as { results?: unknown } | null)?.results;
      return attemptStatements(
        site,
        where ? { resourceId: where.resourceId, title: where.title } : null,
        lesson,
        {
          id: row.id,
          userId,
          score: row.score,
          passed: Boolean(row.passed),
          submittedAt: row.submittedAt,
          results: Array.isArray(stored) ? stored : [],
        },
        here ? registrationOf.get(userId) : null,
      );
    }),
  ].sort(byTimestamp);

  return new Response(JSON.stringify({ statements, more: '' }, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileName(course)}"`,
      'Cache-Control': 'private, no-store',
      'X-Experience-API-Version': '2.0.0',
    },
  });
}

export const xapiExport: Endpoint = { path: '/:id/xapi', method: 'get', handler };
