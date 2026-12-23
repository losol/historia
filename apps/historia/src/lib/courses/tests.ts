import type { Lesson, QuestionBlock } from '@/payload-types';
import { type Grade, gradeAnswer, questionView, type Verdict } from './questions';

/**
 * Tests (ADR 0012, step 3): a lesson whose completion is `passed`. Its
 * questions are the question blocks in its story, graded together when the
 * reader hands the test in. Each question scores as its QTI item does: all or
 * nothing, so a question with several right alternatives counts only when all
 * of them, and nothing else, are chosen. The score is the share of questions
 * right, in whole per cent, and the test is passed when it reaches the pass
 * mark.
 */

export const DEFAULT_PASS_MARK = 80;

/** The alternatives chosen, by question id, as the page sends them. */
export type TestAnswers = Record<string, string[]>;

export type QuestionResult = {
  question: string;
  /** What the reader chose, as sent; empty when the question was left out. */
  chosen: string[];
  verdict: Verdict;
};

export type TestGrade = {
  score: number;
  passed: boolean;
  passMark: number;
  results: QuestionResult[];
  /** The full grade of each question that has one, by question id, for when the answers may be shown. */
  grades: Record<string, Grade>;
};

export const isTest = (lesson: Pick<Lesson, 'completion'> | null | undefined): boolean =>
  lesson?.completion === 'passed';

export const passMarkOf = (lesson: Pick<Lesson, 'passMark'>): number => {
  const mark = lesson.passMark;
  return typeof mark === 'number' && mark >= 1 && mark <= 100 ? mark : DEFAULT_PASS_MARK;
};

/**
 * The questions of a test: the question blocks the page shows (`questionView`)
 * that have a right alternative. A half-written one in a draft does not count
 * against the reader.
 */
export function testQuestions(lesson: Pick<Lesson, 'story'>): QuestionBlock[] {
  return (lesson.story ?? []).filter(
    (block): block is QuestionBlock =>
      block.blockType === 'question' &&
      questionView(block) !== null &&
      Boolean(block.alternatives?.some((alternative) => alternative.correct)),
  );
}

/**
 * Grades a test handed in. A question left out, or answered with something
 * that does not fit it, is wrong. Null when the test has no question to grade.
 */
export function gradeTest(
  lesson: Pick<Lesson, 'story' | 'passMark'>,
  answers: TestAnswers,
): TestGrade | null {
  const questions = testQuestions(lesson);
  if (questions.length === 0) return null;

  const results: QuestionResult[] = [];
  const grades: Record<string, Grade> = {};
  for (const block of questions) {
    const id = block.id as string;
    const chosen = Array.isArray(answers[id]) ? answers[id] : [];
    const grade = chosen.length ? gradeAnswer(block, chosen) : null;
    const verdict = grade?.verdict ?? 'wrong';
    const full = grade ?? answerKeyOf(block);
    if (full) grades[id] = { ...full, verdict };
    results.push({ question: id, chosen, verdict });
  }

  const right = results.filter((result) => result.verdict === 'correct').length;
  const score = Math.round((100 * right) / results.length);
  const passMark = passMarkOf(lesson);
  return { score, passed: score >= passMark, passMark, results, grades };
}

/**
 * The right answer and the feedback of a question left out or answered with
 * something that does not fit, for when the answers are shown.
 */
function answerKeyOf(block: QuestionBlock): Grade | null {
  const right = block.alternatives?.find((alternative) => alternative.correct)?.id;
  return right ? gradeAnswer(block, [right]) : null;
}

/** How many more times the reader may hand it in; null for as many as they need. */
export function attemptsLeft(lesson: Pick<Lesson, 'maxAttempts'>, used: number): number | null {
  const max = lesson.maxAttempts;
  if (typeof max !== 'number' || max < 1) return null;
  return Math.max(0, max - used);
}

/**
 * Whether the right answers, the feedback and the explanations may be shown:
 * once the reader has passed, or has no attempts left. Before that they learn
 * which questions they got wrong, and not what is right.
 */
export const answersShown = (passed: boolean, left: number | null): boolean => passed || left === 0;
