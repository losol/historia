'use server';

import { Logger } from '@eventuras/logger';
import configPromise from '@payload-config';
import { headers } from 'next/headers';
import { getPayload, type Payload } from 'payload';
import { completedLessons, ensureEnrollment, recordLesson } from '@/lib/courses/progressStore';
import { courseOutline, findCourse, lessonsOpen } from '@/lib/courses/queries';
import type { CourseStep } from '@/lib/courses/syllabus';
import { getCurrentWebsiteId } from '@/lib/website';
import type { Course, User } from '@/payload-types';

const logger = Logger.create({
  namespace: 'historia:course-progress',
  context: { module: 'CourseProgressActions' },
});

/**
 * What the course pages show of a reader's progress. Lessons are named by
 * their resourceId, as in the pages' URLs.
 */
export type CourseProgress =
  | { signedIn: false }
  | { signedIn: true; completed: string[] }
  /** The course, or the lesson, is not one this reader may work through. */
  | { signedIn: true; unavailable: true };

/** A resourceId as the pages carry it; anything else is not looked up at all. */
const RESOURCE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The user who is logged in on this site, or null. Never anyone the browser names. */
async function member(payload: Payload): Promise<User | null> {
  const { user } = await payload.auth({ headers: await headers() });
  return user && user.collection === 'users' ? (user as User) : null;
}

type OpenCourse = { course: Course; steps: CourseStep[]; websiteId: string };

/**
 * The published course on this website with that resourceId, and the lessons a
 * reader sees in it, if its lessons are open to everyone. A course for
 * enrolled participants keeps no progress until enrolment opens its lessons.
 */
async function openCourse(courseResourceId: string, locale: string): Promise<OpenCourse | null> {
  if (!RESOURCE_ID.test(courseResourceId)) return null;
  const websiteId = await getCurrentWebsiteId();
  if (!websiteId) return null;
  const course = await findCourse(courseResourceId, locale, false);
  if (!course || !lessonsOpen(course, false)) return null;
  const { steps } = await courseOutline(course, locale, false);
  return steps.length ? { course, steps, websiteId } : null;
}

const asResourceIds = (steps: readonly CourseStep[], lessonIds: ReadonlySet<string>): string[] =>
  steps.filter((step) => lessonIds.has(step.id)).map((step) => step.resourceId);

/**
 * The reader's progress in a course. With `enroll`, which a lesson page passes,
 * opening a lesson also enrols them in the course.
 */
export async function readCourseProgress(
  courseResourceId: string,
  locale: string,
  options: { enroll?: boolean } = {},
): Promise<CourseProgress> {
  const payload = await getPayload({ config: configPromise });
  const user = await member(payload);
  if (!user) return { signedIn: false };

  const open = await openCourse(courseResourceId, locale);
  if (!open) return { signedIn: true, unavailable: true };

  if (options.enroll) {
    await ensureEnrollment(payload, { userId: user.id, websiteId: open.websiteId }, open.course.id);
  }
  const done = await completedLessons(
    payload,
    user.id,
    open.steps.map((step) => step.id),
  );
  return { signedIn: true, completed: asResourceIds(open.steps, done) };
}

/** Marks a lesson of the course completed, or not, for the reader. */
export async function markLessonCompleted(
  courseResourceId: string,
  lessonResourceId: string,
  locale: string,
  completed: boolean,
): Promise<CourseProgress> {
  const payload = await getPayload({ config: configPromise });
  const user = await member(payload);
  if (!user) return { signedIn: false };

  const open = await openCourse(courseResourceId, locale);
  const lesson = open?.steps.find((step) => step.resourceId === lessonResourceId);
  if (!open || !lesson) return { signedIn: true, unavailable: true };

  try {
    const done = await recordLesson(
      payload,
      { userId: user.id, websiteId: open.websiteId },
      {
        courseId: open.course.id,
        lessonId: lesson.id,
        courseLessonIds: open.steps.map((step) => step.id),
        completed: completed === true,
      },
    );
    return { signedIn: true, completed: asResourceIds(open.steps, done) };
  } catch (error) {
    logger.error(
      { error, userId: user.id, course: courseResourceId, lesson: lessonResourceId },
      'Could not record a lesson',
    );
    throw new Error('Could not save your progress');
  }
}
