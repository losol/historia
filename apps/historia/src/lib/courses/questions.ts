import type { QuestionBlock } from '@/payload-types';

/**
 * A question block as the page may show it, and as the server grades it. The
 * page gets `questionView`: the question and the alternatives, nothing that
 * tells which are right. `gradeAnswer` sees the whole block, on the server,
 * once the reader has answered.
 */

export type QuestionChoice = 'single' | 'multiple';

export type QuestionView = {
  id: string;
  question: string;
  choice: QuestionChoice;
  alternatives: { id: string; text: string }[];
};

/** All right; some right and nothing wrong chosen; or anything else. */
export type Verdict = 'correct' | 'partly' | 'wrong';

export type Grade = {
  verdict: Verdict;
  /** The ids of the right alternatives. */
  answer: string[];
  /** Feedback by alternative id, for those the author wrote some for. */
  feedback: Record<string, string>;
};

type Alternative = NonNullable<QuestionBlock['alternatives']>[number];

const alternativesOf = (
  block: Pick<QuestionBlock, 'alternatives'>,
): (Alternative & { id: string })[] =>
  (block.alternatives ?? []).filter((alternative): alternative is Alternative & { id: string } =>
    Boolean(alternative.id && alternative.text?.trim()),
  );

const choiceOf = (block: Pick<QuestionBlock, 'choice'>): QuestionChoice =>
  block.choice === 'multiple' ? 'multiple' : 'single';

/** What the page sends the browser: never `correct`, `feedback` or `explanation`. */
export function questionView(block: QuestionBlock): QuestionView | null {
  const question = block.question?.trim();
  const alternatives = alternativesOf(block);
  if (!block.id || !question || alternatives.length < 2) return null;
  return {
    id: block.id,
    question,
    choice: choiceOf(block),
    alternatives: alternatives.map(({ id, text }) => ({ id, text })),
  };
}

/**
 * Grades the alternatives the reader chose. Null when the answer does not fit
 * the question: nothing chosen, an id that is not one of its alternatives, or
 * more than one for a question with one answer. A question without a right
 * alternative (a draft can be saved half-written) has no grade either.
 */
export function gradeAnswer(block: QuestionBlock, chosen: readonly string[]): Grade | null {
  const alternatives = alternativesOf(block);
  const known = new Set(alternatives.map((alternative) => alternative.id));
  const picked = new Set(chosen);

  if (picked.size === 0 || picked.size !== chosen.length) return null;
  if ([...picked].some((id) => !known.has(id))) return null;
  if (choiceOf(block) === 'single' && picked.size > 1) return null;

  const answer = alternatives.filter((alternative) => alternative.correct).map(({ id }) => id);
  if (answer.length === 0) return null;

  const right = answer.filter((id) => picked.has(id)).length;
  const wrong = picked.size - right;
  let verdict: Verdict = 'wrong';
  if (wrong === 0 && right === answer.length) verdict = 'correct';
  else if (wrong === 0 && right > 0) verdict = 'partly';

  const feedback: Record<string, string> = {};
  for (const alternative of alternatives) {
    const text = alternative.feedback?.trim();
    if (text) feedback[alternative.id] = text;
  }

  return { verdict, answer, feedback };
}
