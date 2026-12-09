/**
 * What the course pages show of a reader's progress. Lessons are named by
 * their resourceId, as in the pages' URLs.
 */
export type CourseProgress =
  | { signedIn: false }
  | { signedIn: true; completed: string[] }
  /** The course, or the lesson, is not one this reader may work through. */
  | { signedIn: true; unavailable: true };

/**
 * A reader's way through a course, from the lessons they have completed. Pure,
 * so the course pages can use it in the browser and the server alike. Lessons
 * are named by their `resourceId`, the id the pages already carry in URLs.
 */

export type ProgressSummary<Step> = {
  /** Completed lessons that are still in the course. */
  done: number;
  total: number;
  /** Every lesson of the course is completed. False for a course without lessons. */
  complete: boolean;
  /** The first lesson not yet completed, in course order; null when all are. */
  next: Step | null;
};

export function progressSummary<Step extends { resourceId: string }>(
  steps: readonly Step[],
  completed: ReadonlySet<string>,
): ProgressSummary<Step> {
  const done = steps.filter((step) => completed.has(step.resourceId)).length;
  return {
    done,
    total: steps.length,
    complete: steps.length > 0 && done === steps.length,
    next: steps.find((step) => !completed.has(step.resourceId)) ?? null,
  };
}
