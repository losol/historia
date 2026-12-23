import configPromise from '@payload-config';
import { draftMode } from 'next/headers';
import { getPayload } from 'payload';
import type { QuestionBlock } from '@/payload-types';
import { findLesson } from './queries';
import { type Grade, gradeAnswer } from './questions';
import { openCourse, RESOURCE_ID } from './readerProgress';
import { isTest } from './tests';

/**
 * Grading a question in a lesson. The page has only the question and the
 * alternatives; which are right, the feedback and the explanation are read here,
 * from the lesson as the page showed it: through its course, on this website,
 * published, or its draft in an editor's preview. Anyone the lesson is open to
 * may answer; nothing is stored. Not for a test, whose questions are graded
 * together (`./testAttempts`).
 */

/** A block or alternative id, as Payload makes them (a 24-character hex id). */
const BLOCK_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** At most this many alternatives in an answer; the block allows eight. */
const MAX_CHOSEN = 16;

export type Graded = Grade & { explanation: QuestionBlock['explanation'] };

export type AnswerArgs = {
  course: unknown;
  lesson: unknown;
  question: unknown;
  chosen: unknown;
  locale: unknown;
};

const isId = (value: unknown): value is string => typeof value === 'string' && BLOCK_ID.test(value);

/** The grade and the explanation, or null when there is nothing to grade. */
export async function answerQuestion(args: AnswerArgs): Promise<Graded | null> {
  const { course, lesson, question, chosen, locale } = args;
  if (typeof lesson !== 'string' || !RESOURCE_ID.test(lesson) || !isId(question)) return null;
  if (!Array.isArray(chosen) || chosen.length > MAX_CHOSEN || !chosen.every(isId)) return null;

  const { isEnabled: draft } = await draftMode();
  const payload = await getPayload({ config: configPromise });
  const open = await openCourse(payload, course, locale, draft);
  const step = open?.steps.find((candidate) => candidate.resourceId === lesson);
  if (!step) return null;

  const doc = await findLesson(step.id, locale as string, draft);
  // A test's questions are graded together when it is handed in, and their
  // answers shown only after (`./testAttempts`); one at a time would give them away.
  if (isTest(doc)) return null;
  const block = doc?.story?.find(
    (candidate): candidate is QuestionBlock =>
      candidate.blockType === 'question' && candidate.id === question,
  );
  if (!block) return null;

  const grade = gradeAnswer(block, chosen);
  return grade ? { ...grade, explanation: block.explanation ?? null } : null;
}
