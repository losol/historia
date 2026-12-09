import type { Payload } from 'payload';
import type { Enrollment } from '@/payload-types';

/**
 * Enrolments and completed lessons in the database, for one person. Every read
 * and write here goes past access control, which keeps both collections to the
 * website's admins, and is constrained to `userId` instead. The caller decides
 * who that is: the user who is logged in, and only them (see
 * `app/actions/courseProgress.ts`), with a course and lessons it has checked
 * are on this website and open to them.
 */

const idOf = (value: string | { id: string } | null | undefined): string | null =>
  value == null ? null : typeof value === 'object' ? value.id : value;

type Person = { userId: string; websiteId: string };

/** Which of `lessonIds` the person has completed, in any course. */
export async function completedLessons(
  payload: Payload,
  userId: string,
  lessonIds: readonly string[],
): Promise<Set<string>> {
  if (lessonIds.length === 0) return new Set();
  const { docs } = await payload.find({
    collection: 'progress',
    depth: 0,
    limit: lessonIds.length,
    pagination: false,
    overrideAccess: true,
    select: { lesson: true },
    where: { and: [{ user: { equals: userId } }, { lesson: { in: [...lessonIds] } }] },
  });
  return new Set(docs.map((doc) => idOf(doc.lesson)).filter((id): id is string => id !== null));
}

/** The person's enrolment in the course, made now if they have none. */
export async function ensureEnrollment(
  payload: Payload,
  { userId, websiteId }: Person,
  courseId: string,
): Promise<Enrollment> {
  const find = async () =>
    (
      await payload.find({
        collection: 'enrollments',
        depth: 0,
        limit: 1,
        pagination: false,
        overrideAccess: true,
        where: { and: [{ user: { equals: userId } }, { course: { equals: courseId } }] },
      })
    ).docs[0];

  const existing = await find();
  if (existing) return existing;
  try {
    return await payload.create({
      collection: 'enrollments',
      overrideAccess: true,
      data: {
        user: userId,
        course: courseId,
        tenant: websiteId,
        source: 'self',
        enrolledAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    // Two tabs at once: the unique index on (user, course) lets one of them in.
    const made = await find();
    if (made) return made;
    throw error;
  }
}

/**
 * Marks a lesson completed, or not, for the person, enrolling them in the
 * course if they were not. The enrolment's `completedAt` follows: set when every
 * lesson of the course is completed, cleared when one no longer is.
 *
 * @param courseLessonIds every lesson of the course as the reader sees it, in
 *   order, `lessonId` among them.
 * @returns the lessons of the course the person has completed.
 */
export async function recordLesson(
  payload: Payload,
  person: Person,
  {
    courseId,
    lessonId,
    courseLessonIds,
    completed,
  }: { courseId: string; lessonId: string; courseLessonIds: readonly string[]; completed: boolean },
): Promise<Set<string>> {
  const enrollment = await ensureEnrollment(payload, person, courseId);

  const { docs } = await payload.find({
    collection: 'progress',
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    where: { and: [{ user: { equals: person.userId } }, { lesson: { equals: lessonId } }] },
  });
  const existing = docs[0];

  if (completed && !existing) {
    try {
      await payload.create({
        collection: 'progress',
        overrideAccess: true,
        data: {
          user: person.userId,
          lesson: lessonId,
          course: courseId,
          tenant: person.websiteId,
          completedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      // Already there from another tab; anything else is a real failure.
      const again = await completedLessons(payload, person.userId, [lessonId]);
      if (!again.has(lessonId)) throw error;
    }
  } else if (!completed && existing) {
    await payload.delete({ collection: 'progress', id: existing.id, overrideAccess: true });
  }

  const done = await completedLessons(payload, person.userId, courseLessonIds);
  const complete = courseLessonIds.length > 0 && courseLessonIds.every((id) => done.has(id));
  if (complete !== Boolean(enrollment.completedAt)) {
    await payload.update({
      collection: 'enrollments',
      id: enrollment.id,
      overrideAccess: true,
      data: { completedAt: complete ? new Date().toISOString() : null },
    });
  }
  return done;
}
