'use server';

import { Logger } from '@eventuras/logger';
import type { CourseProgress } from '@/lib/courses/progress';
import { enroll, markLesson } from '@/lib/courses/readerProgress';

const logger = Logger.create({
  namespace: 'historia:course-progress',
  context: { module: 'CourseProgressActions' },
});

/**
 * The changes a reader makes to their own progress. Reading it is a GET, at
 * `/next/course-progress`; see `lib/courses/readerProgress.ts` for what each
 * checks before it acts.
 */

/** Marks a lesson of the course completed, or not, for the reader. */
export async function markLessonCompleted(
  courseResourceId: string,
  lessonResourceId: string,
  locale: string,
  completed: boolean,
): Promise<CourseProgress> {
  try {
    return await markLesson(courseResourceId, lessonResourceId, locale, completed);
  } catch (error) {
    logger.error(
      { error, course: courseResourceId, lesson: lessonResourceId },
      'Could not record a lesson',
    );
    throw new Error('Could not save your progress');
  }
}

/** Enrols the reader in the course when they open one of its lessons. */
export async function enrollInCourse(courseResourceId: string, locale: string): Promise<void> {
  try {
    await enroll(courseResourceId, locale);
  } catch (error) {
    // Not worth a message to the reader: marking a lesson enrols them too.
    logger.error({ error, course: courseResourceId }, 'Could not enrol in a course');
  }
}
