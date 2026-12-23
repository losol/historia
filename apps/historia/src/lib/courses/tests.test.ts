import { describe, expect, it } from 'vitest';
import type { Lesson, QuestionBlock } from '@/payload-types';
import { answersShown, attemptsLeft, gradeTest, isTest, passMarkOf, testQuestions } from './tests';

const single = (id: string, right: string): QuestionBlock => ({
  id,
  blockType: 'question',
  question: `Question ${id}`,
  choice: 'single',
  alternatives: [
    { id: `${id}a`, text: 'First', correct: right === `${id}a`, feedback: 'About the first.' },
    { id: `${id}b`, text: 'Second', correct: right === `${id}b` },
  ],
  explanation: null,
});

const multiple: QuestionBlock = {
  id: 'm',
  blockType: 'question',
  question: 'All that fit',
  choice: 'multiple',
  alternatives: [
    { id: 'ma', text: 'First', correct: true },
    { id: 'mb', text: 'Second', correct: true },
    { id: 'mc', text: 'Third', correct: false },
  ],
  explanation: null,
};

const test = (overrides: Partial<Lesson> = {}) =>
  ({
    completion: 'passed',
    passMark: 75,
    story: [
      single('q1', 'q1a'),
      { blockType: 'content', id: 'text' },
      single('q2', 'q2b'),
      multiple,
      single('q4', 'q4a'),
    ],
    ...overrides,
  }) as Lesson;

describe('a test', () => {
  it('is a lesson completed by passing', () => {
    expect(isTest(test())).toBe(true);
    expect(isTest(test({ completion: 'viewed' }))).toBe(false);
    expect(isTest(null)).toBe(false);
  });

  it('has the question blocks that have a right answer as its questions', () => {
    const halfWritten = { ...single('q5', 'none'), alternatives: [{ id: 'x', text: 'X' }] };
    const lesson = test({ story: [...(test().story ?? []), halfWritten] });
    expect(testQuestions(lesson).map((block) => block.id)).toEqual(['q1', 'q2', 'm', 'q4']);
  });

  it('falls back to a pass mark of 80 per cent', () => {
    expect(passMarkOf({ passMark: 60 })).toBe(60);
    expect(passMarkOf({ passMark: null })).toBe(80);
    expect(passMarkOf({ passMark: 0 })).toBe(80);
  });
});

describe('gradeTest', () => {
  it('scores the share of questions right, all or nothing', () => {
    const grade = gradeTest(test(), { q1: ['q1a'], q2: ['q2b'], m: ['ma'], q4: ['q4a'] });
    expect(grade?.results.map((result) => result.verdict)).toEqual([
      'correct',
      'correct',
      'partly',
      'correct',
    ]);
    expect(grade).toMatchObject({ score: 75, passed: true, passMark: 75 });
  });

  it('fails below the pass mark, and counts a left-out or unfitting answer as wrong', () => {
    const grade = gradeTest(test(), { q1: ['q1a'], q2: ['q2a', 'q2b'], m: ['ma', 'mb'] });
    expect(grade?.results).toEqual([
      { question: 'q1', chosen: ['q1a'], verdict: 'correct' },
      { question: 'q2', chosen: ['q2a', 'q2b'], verdict: 'wrong' },
      { question: 'm', chosen: ['ma', 'mb'], verdict: 'correct' },
      { question: 'q4', chosen: [], verdict: 'wrong' },
    ]);
    expect(grade).toMatchObject({ score: 50, passed: false });
  });

  it('keeps the answer key of every question, also those left out', () => {
    const grade = gradeTest(test(), {});
    expect(grade?.grades.q4).toMatchObject({ verdict: 'wrong', answer: ['q4a'] });
    expect(grade?.grades.m).toMatchObject({ verdict: 'wrong', answer: ['ma', 'mb'] });
    expect(grade?.grades.q1.feedback).toEqual({ q1a: 'About the first.' });
  });

  it('has nothing to grade without questions', () => {
    expect(gradeTest(test({ story: [] }), {})).toBeNull();
  });
});

describe('attempts and answers', () => {
  it('counts the attempts left, or none for as many as needed', () => {
    expect(attemptsLeft({ maxAttempts: 3 }, 1)).toBe(2);
    expect(attemptsLeft({ maxAttempts: 3 }, 5)).toBe(0);
    expect(attemptsLeft({ maxAttempts: null }, 9)).toBeNull();
  });

  it('shows the answers once passed or out of attempts', () => {
    expect(answersShown(true, 2)).toBe(true);
    expect(answersShown(false, 0)).toBe(true);
    expect(answersShown(false, 1)).toBe(false);
    expect(answersShown(false, null)).toBe(false);
  });
});
