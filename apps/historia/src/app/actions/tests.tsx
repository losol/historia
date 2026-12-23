'use server';

import type React from 'react';
import { Logger } from '@eventuras/logger';
import RichText from '@/components/RichText';
import type { Grade } from '@/lib/courses/questions';
import { readTestStatus, submitTest, type TestStatus } from '@/lib/courses/testAttempts';

const logger = Logger.create({
  namespace: 'historia:tests',
  context: { module: 'TestActions' },
});

/** A question's answer as the page shows it, with the explanation rendered here. */
export type TestAnswerView = Grade & { explanation: React.ReactNode };

/** The status as the page gets it: explanations rendered, never raw rich text. */
export type TestStatusView =
  | Exclude<TestStatus, { answers: unknown }>
  | (Omit<Extract<TestStatus, { answers: unknown }>, 'answers'> & {
      answers: Record<string, TestAnswerView> | null;
    });

function view(status: TestStatus): TestStatusView {
  if (!('answers' in status)) return status;
  const { answers, ...rest } = status;
  if (!answers) return { ...rest, answers: null };
  return {
    ...rest,
    answers: Object.fromEntries(
      Object.entries(answers).map(([id, { explanation, ...grade }]) => [
        id,
        { ...grade, explanation: explanation ? <RichText data={explanation} /> : null },
      ]),
    ),
  };
}

/**
 * How the reader stands with a test, and handing one in. See
 * `lib/courses/testAttempts.ts` for what each checks before it acts.
 */
export async function testStatus(
  course: string,
  lesson: string,
  locale: string,
): Promise<TestStatusView> {
  try {
    return view(await readTestStatus(course, lesson, locale));
  } catch (error) {
    logger.error({ error, course, lesson }, 'Could not read a test');
    throw new Error('Could not read the test');
  }
}

export async function handInTest(
  course: string,
  lesson: string,
  answers: Record<string, string[]>,
  locale: string,
): Promise<TestStatusView> {
  try {
    return view(await submitTest(course, lesson, answers, locale));
  } catch (error) {
    logger.error({ error, course, lesson }, 'Could not grade a test');
    throw new Error('Could not hand in the test');
  }
}
