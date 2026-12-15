import { describe, expect, it } from 'vitest';
import { validateAlternatives } from '@/blocks/Question/config';
import type { QuestionBlock } from '@/payload-types';
import { gradeAnswer, questionView } from './questions';

const block = (overrides: Partial<QuestionBlock> = {}): QuestionBlock => ({
  id: 'q1',
  blockType: 'question',
  question: 'Which of these are invented examples?',
  choice: 'single',
  alternatives: [
    { id: 'a', text: 'First', correct: false, feedback: 'Not this one.' },
    { id: 'b', text: 'Second', correct: true, feedback: 'Yes, this one.' },
    { id: 'c', text: 'Third', correct: false },
  ],
  explanation: null,
  ...overrides,
});

const multiple = () =>
  block({
    choice: 'multiple',
    alternatives: [
      { id: 'a', text: 'First', correct: true },
      { id: 'b', text: 'Second', correct: true },
      { id: 'c', text: 'Third', correct: false },
    ],
  });

describe('questionView', () => {
  it('gives the question and the alternatives, and nothing that tells the answer', () => {
    const view = questionView(block());
    expect(view).toEqual({
      id: 'q1',
      question: 'Which of these are invented examples?',
      choice: 'single',
      alternatives: [
        { id: 'a', text: 'First' },
        { id: 'b', text: 'Second' },
        { id: 'c', text: 'Third' },
      ],
    });
    expect(JSON.stringify(view)).not.toMatch(/correct|feedback|explanation|Yes, this one/);
  });

  it('leaves out alternatives without text, and a question with fewer than two', () => {
    const view = questionView(
      block({
        alternatives: [
          { id: 'a', text: 'Only' },
          { id: 'b', text: '  ' },
        ],
      }),
    );
    expect(view).toBeNull();
    expect(questionView(block({ question: ' ' }))).toBeNull();
  });
});

describe('gradeAnswer', () => {
  it('grades the right alternative as correct', () => {
    expect(gradeAnswer(block(), ['b'])).toEqual({
      verdict: 'correct',
      answer: ['b'],
      feedback: { a: 'Not this one.', b: 'Yes, this one.' },
    });
  });

  it('grades a wrong alternative as wrong, and still gives the answer', () => {
    expect(gradeAnswer(block(), ['a'])).toMatchObject({ verdict: 'wrong', answer: ['b'] });
  });

  it('grades all that fit: all right, some right, or a wrong one among them', () => {
    expect(gradeAnswer(multiple(), ['b', 'a'])?.verdict).toBe('correct');
    expect(gradeAnswer(multiple(), ['a'])?.verdict).toBe('partly');
    expect(gradeAnswer(multiple(), ['a', 'b', 'c'])?.verdict).toBe('wrong');
    expect(gradeAnswer(multiple(), ['c'])?.verdict).toBe('wrong');
  });

  it('does not grade an answer that does not fit the question', () => {
    expect(gradeAnswer(block(), [])).toBeNull();
    expect(gradeAnswer(block(), ['x'])).toBeNull();
    expect(gradeAnswer(block(), ['a', 'b'])).toBeNull();
    expect(gradeAnswer(multiple(), ['a', 'a'])).toBeNull();
  });

  it('does not grade a question with no right alternative, as a half-written draft', () => {
    const draft = block({
      alternatives: [
        { id: 'a', text: 'First' },
        { id: 'b', text: 'Second' },
      ],
    });
    expect(gradeAnswer(draft, ['a'])).toBeNull();
  });
});

describe('validateAlternatives', () => {
  // The validator reads only `siblingData` of its options.
  type Options = Parameters<typeof validateAlternatives>[1];
  const run = (rows: unknown[], choice = 'single') =>
    validateAlternatives(rows, { siblingData: { choice } } as unknown as Options);

  it('asks for two alternatives and a right one', () => {
    expect(run([{ correct: true }])).toMatch(/two/);
    expect(run([{}, {}])).toMatch(/right alternative/);
    expect(run([{ correct: true }, {}])).toBe(true);
  });

  it('allows several right ones only for "all that fit"', () => {
    const rows = [{ correct: true }, { correct: true }];
    expect(run(rows)).toMatch(/Only one/);
    expect(run(rows, 'multiple')).toBe(true);
  });
});
