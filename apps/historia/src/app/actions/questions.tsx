'use server';

import type React from 'react';
import { Logger } from '@eventuras/logger';
import RichText from '@/components/RichText';
import { answerQuestion } from '@/lib/courses/answers';
import type { Grade } from '@/lib/courses/questions';

const logger = Logger.create({
  namespace: 'historia:questions',
  context: { module: 'QuestionActions' },
});

/** The grade, with the explanation already rendered; or why there is none. */
export type AnswerResult = (Grade & { explanation: React.ReactNode }) | { unavailable: true };

/**
 * Grades the reader's answer to a question in a lesson. The explanation is
 * rendered here and sent as part of the answer, so the page never holds it
 * before. See `lib/courses/answers.ts` for what is checked.
 */
export async function answer(
  course: string,
  lesson: string,
  question: string,
  chosen: string[],
  locale: string,
): Promise<AnswerResult> {
  try {
    const graded = await answerQuestion({ course, lesson, question, chosen, locale });
    if (!graded) return { unavailable: true };
    const { explanation, ...grade } = graded;
    return {
      ...grade,
      explanation: explanation ? <RichText data={explanation} /> : null,
    };
  } catch (error) {
    logger.error({ error, course, lesson, question }, 'Could not grade an answer');
    throw new Error('Could not check your answer');
  }
}
