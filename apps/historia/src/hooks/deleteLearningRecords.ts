import type { CollectionBeforeDeleteHook } from 'payload';

/**
 * Enrolments and completed lessons point at their user, course and lesson with
 * required relationships, so the database cannot keep them once one of those
 * is gone. These delete them first (ADR 0012):
 *
 * - a user takes their enrolments and completed lessons with them;
 * - a course takes its enrolments; a completed lesson stays done, without the
 *   course it was done in;
 * - a lesson takes the record of who completed it.
 */
const deleteWhere =
  (targets: ReadonlyArray<{ collection: 'enrollments' | 'progress'; field: string }>) =>
  (): CollectionBeforeDeleteHook =>
  async ({ id, req }) => {
    // One statement each, in the delete's own transaction. Neither collection
    // has hooks or versions, so nothing is skipped by going to the database.
    for (const { collection, field } of targets) {
      await req.payload.db.deleteMany({ collection, where: { [field]: { equals: id } }, req });
    }
  };

export const deleteLearningRecordsOfUser = deleteWhere([
  { collection: 'progress', field: 'user' },
  { collection: 'enrollments', field: 'user' },
]);

export const deleteEnrollmentsOfCourse = deleteWhere([
  { collection: 'enrollments', field: 'course' },
]);

export const deleteProgressOfLesson = deleteWhere([{ collection: 'progress', field: 'lesson' }]);
