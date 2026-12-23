import configPromise from '@payload-config';
import { headers } from 'next/headers';
import { getPayload, type Payload } from 'payload';
import { getCurrentWebsiteId } from '@/lib/website';
import type { Course, User } from '@/payload-types';
import type { CourseProgress } from './progress';
import {
  completedLessons,
  enrolledCourseIds,
  ensureEnrollment,
  reconcileEnrollment,
  recordLesson,
} from './progressStore';
import { courseOutline, findCourse, findCoursesById, lessonsOpen } from './queries';
import { type CourseStep, syllabusLessonIds } from './syllabus';

/**
 * The reader's progress, for the route that reads it and the actions that
 * change it. Each acts for the user who is logged in on this site, never for
 * one the browser names, and only on a published course of this website whose
 * lessons are open to everyone, and on a lesson in it. A course for enrolled
 * participants keeps no progress until enrolment opens its lessons.
 */

/** A resourceId as the pages carry it; anything else is not looked up at all. */
export const RESOURCE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The user who is logged in on this site, or null. */
export async function member(payload: Payload): Promise<User | null> {
  const { user } = await payload.auth({ headers: await headers() });
  return user && user.collection === 'users' ? (user as User) : null;
}

export type OpenCourse = { course: Course; steps: CourseStep[]; websiteId: string };

/**
 * The course a page names, if it is on this website and its lessons are open:
 * published for a reader, or its draft in an editor's preview (`draft`, from
 * the page's draft mode). Null for anything else, before any lookup when the
 * arguments are not what a page sends.
 */
export async function openCourse(
  payload: Payload,
  courseResourceId: unknown,
  locale: unknown,
  draft = false,
): Promise<OpenCourse | null> {
  if (typeof courseResourceId !== 'string' || !RESOURCE_ID.test(courseResourceId)) return null;
  if (typeof locale !== 'string' || !payload.config.localization) return null;
  if (!payload.config.localization.localeCodes.includes(locale)) return null;

  const websiteId = await getCurrentWebsiteId();
  if (!websiteId) return null;
  const course = await findCourse(courseResourceId, locale, draft);
  if (!course || !lessonsOpen(course, draft)) return null;
  const { steps } = await courseOutline(course, locale, draft);
  return steps.length ? { course, steps, websiteId } : null;
}

const ids = (steps: readonly CourseStep[]) => steps.map((step) => step.id);

const asResourceIds = (steps: readonly CourseStep[], lessonIds: ReadonlySet<string>): string[] =>
  steps.filter((step) => lessonIds.has(step.id)).map((step) => step.resourceId);

/**
 * The reader's progress in a course. It also brings their enrolment's
 * `completedAt` in line with the course as it is now.
 */
export async function readProgress(
  courseResourceId: unknown,
  locale: unknown,
): Promise<CourseProgress> {
  const payload = await getPayload({ config: configPromise });
  const user = await member(payload);
  if (!user) return { signedIn: false };

  const open = await openCourse(payload, courseResourceId, locale);
  if (!open) return { signedIn: true, unavailable: true };

  const done = await completedLessons(payload, user.id, ids(open.steps));
  await reconcileEnrollment(payload, user.id, open.course.id, ids(open.steps), done);
  return { signedIn: true, completed: asResourceIds(open.steps, done) };
}

/**
 * Enrols the reader in the course, if they are not. A lesson page asks for it
 * when opened. A course whose lessons they have all completed elsewhere is
 * completed from the start.
 */
export async function enroll(courseResourceId: unknown, locale: unknown): Promise<void> {
  const payload = await getPayload({ config: configPromise });
  const user = await member(payload);
  if (!user) return;
  const open = await openCourse(payload, courseResourceId, locale);
  if (!open) return;
  await ensureEnrollment(payload, { userId: user.id, websiteId: open.websiteId }, open.course.id);
  const done = await completedLessons(payload, user.id, ids(open.steps));
  await reconcileEnrollment(payload, user.id, open.course.id, ids(open.steps), done);
}

/**
 * Marks a lesson completed, or not, for the reader, and enrols them in the
 * course. Every course of theirs on this website that holds the lesson gets its
 * `completedAt` brought in line, not only this one.
 */
export async function markLesson(
  courseResourceId: unknown,
  lessonResourceId: unknown,
  locale: unknown,
  completed: unknown,
): Promise<CourseProgress> {
  const payload = await getPayload({ config: configPromise });
  const user = await member(payload);
  if (!user) return { signedIn: false };

  const open = await openCourse(payload, courseResourceId, locale);
  const lesson = open?.steps.find((step) => step.resourceId === lessonResourceId);
  // A test is completed by passing it, never by a mark (`./testAttempts`).
  if (!open || !lesson || typeof completed !== 'boolean' || lesson.completion === 'passed') {
    return { signedIn: true, unavailable: true };
  }
  const person = { userId: user.id, websiteId: open.websiteId };

  await ensureEnrollment(payload, person, open.course.id);
  await recordLesson(payload, person, { courseId: open.course.id, lessonId: lesson.id, completed });
  const done = await reconcileCourses(payload, person, open, lesson.id, locale as string);
  return { signedIn: true, completed: asResourceIds(open.steps, done) };
}

/**
 * After a lesson was completed or not: brings the enrolment's `completedAt` in
 * line in this course and in every other course of the person's on this
 * website that holds the lesson. Returns the completed lessons of this course.
 */
export async function reconcileCourses(
  payload: Payload,
  person: { userId: string; websiteId: string },
  open: OpenCourse,
  lessonId: string,
  locale: string,
): Promise<Set<string>> {
  const done = await completedLessons(payload, person.userId, ids(open.steps));
  await reconcileEnrollment(payload, person.userId, open.course.id, ids(open.steps), done);

  const others = (await enrolledCourseIds(payload, person)).filter((id) => id !== open.course.id);
  for (const other of await findCoursesById(others, locale)) {
    if (!syllabusLessonIds(other.syllabus).includes(lessonId)) continue;
    const { steps } = await courseOutline(other, locale, false);
    const otherDone = await completedLessons(payload, person.userId, ids(steps));
    await reconcileEnrollment(payload, person.userId, other.id, ids(steps), otherDone);
  }
  return done;
}
