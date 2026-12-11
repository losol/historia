import type { Payload } from 'payload';
import type { Enrollment } from '@/payload-types';

/**
 * Enrolments and completed lessons in the database, for one person. Every read
 * and write here goes past access control, which keeps both collections to the
 * website's admins, and is constrained to `userId` instead. The caller decides
 * who that is: the user who is logged in, and only them (see
 * `app/actions/courseProgress.ts` and `app/(frontend)/next/course-progress`),
 * with a course and lessons it has checked are on this website and open.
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

/** The person's enrolment in the course, or null. Read fresh every time. */
export async function findEnrollment(
  payload: Payload,
  userId: string,
  courseId: string,
): Promise<Enrollment | null> {
  const { docs } = await payload.find({
    collection: 'enrollments',
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    where: { and: [{ user: { equals: userId } }, { course: { equals: courseId } }] },
  });
  return docs[0] ?? null;
}

/** The person's enrolment in the course, made now if they have none. */
export async function ensureEnrollment(
  payload: Payload,
  { userId, websiteId }: Person,
  courseId: string,
): Promise<Enrollment> {
  const existing = await findEnrollment(payload, userId, courseId);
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
    const made = await findEnrollment(payload, userId, courseId);
    if (made) return made;
    throw error;
  }
}

/**
 * Marks a lesson completed, or not, for the person. One row per lesson,
 * whichever course it is completed in.
 */
export async function recordLesson(
  payload: Payload,
  person: Person,
  { courseId, lessonId, completed }: { courseId: string; lessonId: string; completed: boolean },
): Promise<void> {
  if (completed) {
    if ((await completedLessons(payload, person.userId, [lessonId])).has(lessonId)) return;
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
  } else {
    await payload.db.deleteMany({
      collection: 'progress',
      where: { and: [{ user: { equals: person.userId } }, { lesson: { equals: lessonId } }] },
    });
  }
}

/**
 * Brings the enrolment's `completedAt` in line with the lessons the course has
 * now: set when every one of them is completed, cleared when one is not. The
 * enrolment is read fresh, so a change made meanwhile in another tab is seen.
 * It is called after every change and whenever the course is read, so a lesson
 * added to or taken out of the course, or completed in another course that
 * shares it, is reflected the next time the person comes by.
 *
 * @param courseLessonIds every lesson of the course as the reader sees it.
 * @param done the person's completed lessons among them.
 */
export async function reconcileEnrollment(
  payload: Payload,
  userId: string,
  courseId: string,
  courseLessonIds: readonly string[],
  done: ReadonlySet<string>,
): Promise<void> {
  const enrollment = await findEnrollment(payload, userId, courseId);
  if (!enrollment) return;
  const complete = courseLessonIds.length > 0 && courseLessonIds.every((id) => done.has(id));
  if (complete === Boolean(enrollment.completedAt)) return;
  await payload.update({
    collection: 'enrollments',
    id: enrollment.id,
    overrideAccess: true,
    data: { completedAt: complete ? new Date().toISOString() : null },
  });
}

/** The courses the person is enrolled in on this website, by id. */
export async function enrolledCourseIds(
  payload: Payload,
  { userId, websiteId }: Person,
): Promise<string[]> {
  const { docs } = await payload.find({
    collection: 'enrollments',
    depth: 0,
    pagination: false,
    overrideAccess: true,
    select: { course: true },
    where: { and: [{ user: { equals: userId } }, { tenant: { equals: websiteId } }] },
  });
  return docs.map((doc) => idOf(doc.course)).filter((id): id is string => id !== null);
}
