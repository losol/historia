import configPromise from '@payload-config';
import { draftMode } from 'next/headers';
import { getPayload, type Payload } from 'payload';
import type { Attempt, Lesson, QuestionBlock } from '@/payload-types';
import { completedLessons, ensureEnrollment, recordLesson } from './progressStore';
import { findLesson } from './queries';
import type { Grade } from './questions';
import {
  member,
  type OpenCourse,
  openCourse,
  RESOURCE_ID,
  reconcileCourses,
} from './readerProgress';
import {
  answersShown,
  attemptsLeft,
  gradeTest,
  isTest,
  passMarkOf,
  type QuestionResult,
  type TestAnswers,
  testQuestions,
} from './tests';

/**
 * Handing in a test, and reading how the reader stands with it (ADR 0012, step
 * 3). Each acts for the user who is logged in, never for one the browser
 * names, on a test in a course of this website whose lessons are open, as the
 * page found it. The answers are graded here, from the lesson; the page never
 * holds which alternatives are right.
 *
 * Every attempt is kept in `attempts`. Passing completes the lesson in
 * `progress`, as marking a lesson does, and brings the reader's courses in
 * line. Once the reader has passed, or has no attempts left, the right answers,
 * the feedback and the explanations come with the status; before that, only
 * which questions were right.
 *
 * In an editor's preview the test is graded and the answers shown, and nothing
 * is stored.
 */

/** A question or alternative id, as Payload makes them. */
const BLOCK_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** More than any test needs, and few enough to grade at once. */
const MAX_QUESTIONS = 200;
const MAX_CHOSEN = 16;

/** What may be shown of one question once the answers are shown. */
export type ShownAnswer = Grade & { explanation: QuestionBlock['explanation'] };

export type TestStatus =
  | { signedIn: false }
  | { signedIn: true; unavailable: true }
  | {
      signedIn: true;
      /** An editor's preview: graded, shown, not stored. */
      preview?: boolean;
      passMark: number;
      questions: number;
      attempts: number;
      /** Null for as many as the reader needs. */
      left: number | null;
      passed: boolean;
      /** The last attempt: its score and which questions were right. */
      last: { score: number; passed: boolean; results: QuestionResult[] } | null;
      /** By question id, once the answers may be shown. */
      answers: Record<string, ShownAnswer> | null;
    };

const isId = (value: unknown): value is string => typeof value === 'string' && BLOCK_ID.test(value);

/** The answers as the page sends them, or null when they are anything else. */
export function parseAnswers(value: unknown): TestAnswers | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > MAX_QUESTIONS) return null;
  const answers: TestAnswers = {};
  for (const [question, chosen] of entries) {
    if (!isId(question) || !Array.isArray(chosen) || chosen.length > MAX_CHOSEN) return null;
    if (!chosen.every(isId)) return null;
    answers[question] = chosen;
  }
  return answers;
}

type Found = { payload: Payload; open: OpenCourse; lesson: Lesson; draft: boolean };

/** The test a page names, in its course on this website, or null. */
async function findTest(course: unknown, lesson: unknown, locale: unknown): Promise<Found | null> {
  if (typeof lesson !== 'string' || !RESOURCE_ID.test(lesson)) return null;
  const { isEnabled: draft } = await draftMode();
  const payload = await getPayload({ config: configPromise });
  const open = await openCourse(payload, course, locale, draft);
  const step = open?.steps.find((candidate) => candidate.resourceId === lesson);
  if (!open || !step) return null;
  const doc = await findLesson(step.id, locale as string, draft);
  if (!doc || !isTest(doc) || testQuestions(doc).length === 0) return null;
  return { payload, open, lesson: doc, draft };
}

/** The person's attempts at the lesson, newest first, in any course. */
async function attemptsAt(payload: Payload, userId: string, lessonId: string): Promise<Attempt[]> {
  const { docs } = await payload.find({
    collection: 'attempts',
    depth: 0,
    pagination: false,
    overrideAccess: true,
    sort: '-submittedAt',
    where: { and: [{ user: { equals: userId } }, { lesson: { equals: lessonId } }] },
  });
  return docs;
}

const resultsOf = (attempt: Attempt): QuestionResult[] => {
  const stored = (attempt.answers as { results?: unknown } | null)?.results;
  return Array.isArray(stored) ? (stored as QuestionResult[]) : [];
};

/**
 * Before the answers are shown, "almost" says too much: that some of what was
 * chosen is right. It scores as wrong, so it reads as wrong until then.
 */
const withoutHints = (results: QuestionResult[]): QuestionResult[] =>
  results.map((result) =>
    result.verdict === 'partly' ? { ...result, verdict: 'wrong' as const } : result,
  );

/** The answer key of each question, graded against what the reader chose last. */
function shownAnswers(lesson: Lesson, results: QuestionResult[]): Record<string, ShownAnswer> {
  const chosen: TestAnswers = Object.fromEntries(results.map((r) => [r.question, r.chosen]));
  const grade = gradeTest(lesson, chosen);
  const blocks = new Map(testQuestions(lesson).map((block) => [block.id as string, block]));
  const shown: Record<string, ShownAnswer> = {};
  for (const [id, questionGrade] of Object.entries(grade?.grades ?? {})) {
    shown[id] = { ...questionGrade, explanation: blocks.get(id)?.explanation ?? null };
  }
  return shown;
}

/** How the person stands with the test, from their attempts and their progress. */
async function statusOf(
  payload: Payload,
  userId: string,
  lesson: Lesson,
): Promise<Extract<TestStatus, { passMark: number }>> {
  const attempts = await attemptsAt(payload, userId, lesson.id);
  // An admin may also have marked it completed by hand.
  const passed =
    attempts.some((attempt) => attempt.passed) ||
    (await completedLessons(payload, userId, [lesson.id])).has(lesson.id);
  const left = attemptsLeft(lesson, attempts.length);
  const shown = answersShown(passed, left);
  const latest = attempts[0];
  const last = latest
    ? {
        score: latest.score,
        passed: Boolean(latest.passed),
        results: shown ? resultsOf(latest) : withoutHints(resultsOf(latest)),
      }
    : null;
  return {
    signedIn: true,
    passMark: passMarkOf(lesson),
    questions: testQuestions(lesson).length,
    attempts: attempts.length,
    left,
    passed,
    last,
    answers: shown ? shownAnswers(lesson, last?.results ?? []) : null,
  };
}

/** How the reader stands with the test. */
export async function readTestStatus(
  course: unknown,
  lesson: unknown,
  locale: unknown,
): Promise<TestStatus> {
  const found = await findTest(course, lesson, locale);
  if (!found) return { signedIn: true, unavailable: true };
  const { payload, lesson: doc, draft } = found;
  const user = await member(payload);
  if (!user) return { signedIn: false };
  if (draft) {
    return {
      signedIn: true,
      preview: true,
      passMark: passMarkOf(doc),
      questions: testQuestions(doc).length,
      attempts: 0,
      left: null,
      passed: false,
      last: null,
      answers: null,
    };
  }
  return statusOf(payload, user.id, doc);
}

/**
 * Grades the test the reader hands in, keeps the attempt, and completes the
 * lesson when it is passed. A reader who has passed, or has no attempts left,
 * gets their status back and nothing is stored.
 */
export async function submitTest(
  course: unknown,
  lesson: unknown,
  answers: unknown,
  locale: unknown,
): Promise<TestStatus> {
  const parsed = parseAnswers(answers);
  const found = parsed ? await findTest(course, lesson, locale) : null;
  if (!parsed || !found) return { signedIn: true, unavailable: true };
  const { payload, open, lesson: doc, draft } = found;
  const user = await member(payload);
  if (!user) return { signedIn: false };

  const grade = gradeTest(doc, parsed);
  if (!grade) return { signedIn: true, unavailable: true };

  if (draft) {
    const last = { score: grade.score, passed: grade.passed, results: grade.results };
    return {
      signedIn: true,
      preview: true,
      passMark: grade.passMark,
      questions: grade.results.length,
      attempts: 0,
      left: null,
      passed: grade.passed,
      last,
      answers: shownAnswers(doc, grade.results),
    };
  }

  const before = await statusOf(payload, user.id, doc);
  if (before.passed || before.left === 0) return before;

  const person = { userId: user.id, websiteId: open.websiteId };
  await ensureEnrollment(payload, person, open.course.id);
  await payload.create({
    collection: 'attempts',
    overrideAccess: true,
    data: {
      user: user.id,
      lesson: doc.id,
      course: open.course.id,
      tenant: open.websiteId,
      score: grade.score,
      passed: grade.passed,
      passMark: grade.passMark,
      answers: { results: grade.results },
      submittedAt: new Date().toISOString(),
    },
  });

  if (grade.passed) {
    await recordLesson(payload, person, {
      courseId: open.course.id,
      lessonId: doc.id,
      completed: true,
    });
    await reconcileCourses(payload, person, open, doc.id, locale as string);
  }

  return statusOf(payload, user.id, doc);
}
