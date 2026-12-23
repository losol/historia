import { describe, expect, it } from 'vitest';
import type { QuestionBlock } from '@/payload-types';
import {
  answeredStatement,
  attemptStatements,
  byTimestamp,
  courseActivity,
  enrollmentStatements,
  lessonCompletedStatement,
  questionActivity,
  statementId,
  VERBS,
} from './statements';

const site = { origin: 'https://example.org/', locale: 'no' };
const course = { resourceId: 'abc123', title: 'Et kurs' };
const lesson = { resourceId: 'les456', title: 'Leksjon' };

const block: Pick<QuestionBlock, 'id' | 'question' | 'alternatives'> = {
  id: 'q1',
  question: 'Which are invented?',
  alternatives: [
    { id: 'a', text: 'First', correct: true },
    { id: 'b', text: 'Second', correct: true },
    { id: 'c', text: 'Third', correct: false },
    { id: 'd', text: '  ', correct: false },
  ],
};

describe('statementId', () => {
  it('is a UUID version 5, the same as other implementations give', () => {
    // Python: uuid.uuid5(UUID('fa64fe57-…'), 'enrollment:e1:registered')
    expect(statementId('enrollment:e1:registered')).toBe('043c091d-e10f-5c3e-84fd-0e6bf0fd6c61');
    expect(statementId('hjerte 🫀')).toBe('1eb4f9c2-b63e-574f-81f4-fb8a9852676d');
  });

  it('differs between names', () => {
    expect(statementId('a')).not.toBe(statementId('b'));
  });
});

describe('activities', () => {
  it('names a course by its resourceId under the site, never by its slug', () => {
    expect(courseActivity(site, course)).toEqual({
      objectType: 'Activity',
      id: 'https://example.org/xapi/courses/abc123',
      definition: {
        type: 'http://adlnet.gov/expapi/activities/course',
        name: { no: 'Et kurs' },
      },
    });
  });

  it('makes a question a choice interaction with the right response', () => {
    const activity = questionActivity(site, lesson, block);
    expect(activity.id).toBe('https://example.org/xapi/lessons/les456/questions/q1');
    expect(activity.definition).toMatchObject({
      type: 'http://adlnet.gov/expapi/activities/cmi.interaction',
      interactionType: 'choice',
      correctResponsesPattern: ['a[,]b'],
      choices: [
        { id: 'a', description: { no: 'First' } },
        { id: 'b', description: { no: 'Second' } },
        { id: 'c', description: { no: 'Third' } },
      ],
    });
  });
});

describe('enrollmentStatements', () => {
  const enrollment = { id: 'e1', userId: 'u1', enrolledAt: '2026-12-01T10:00:00.000Z' };

  it('says the reader registered, as an account and not an e-mail address', () => {
    const [registered, ...rest] = enrollmentStatements(site, course, enrollment);
    expect(rest).toHaveLength(0);
    expect(registered).toMatchObject({
      id: '043c091d-e10f-5c3e-84fd-0e6bf0fd6c61',
      actor: { objectType: 'Agent', account: { homePage: 'https://example.org', name: 'u1' } },
      verb: VERBS.registered,
      object: { id: 'https://example.org/xapi/courses/abc123' },
      context: { registration: 'e1', platform: 'Historia', language: 'no' },
      timestamp: '2026-12-01T10:00:00.000Z',
    });
    expect(JSON.stringify(registered)).not.toMatch(/mbox|@/);
  });

  it('adds the completion, with a new id for a new date', () => {
    const first = enrollmentStatements(site, course, {
      ...enrollment,
      completedAt: '2026-12-02T10:00:00.000Z',
    });
    const again = enrollmentStatements(site, course, {
      ...enrollment,
      completedAt: '2026-12-03T10:00:00.000Z',
    });
    expect(first[1]).toMatchObject({ verb: VERBS.completed, result: { completion: true } });
    expect(first[1].id).not.toBe(again[1].id);
    expect(first[0].id).toBe(again[0].id);
  });
});

describe('lessonCompletedStatement', () => {
  it('completes the lesson with the course as its parent', () => {
    const statement = lessonCompletedStatement(
      site,
      course,
      lesson,
      { id: 'p1', userId: 'u1', completedAt: '2026-12-01T11:00:00.000Z' },
      'e1',
    );
    expect(statement).toMatchObject({
      verb: VERBS.completed,
      object: { id: 'https://example.org/xapi/lessons/les456' },
      context: {
        registration: 'e1',
        contextActivities: { parent: [{ id: 'https://example.org/xapi/courses/abc123' }] },
      },
    });
  });

  it('has no parent when the course it was done in is gone, and keeps its id', () => {
    const row = { id: 'p1', userId: 'u1', completedAt: '2026-12-01T11:00:00.000Z' };
    const orphan = lessonCompletedStatement(site, null, lesson, row);
    expect(orphan.context).not.toHaveProperty('contextActivities');
    expect(orphan.id).toBe(lessonCompletedStatement(site, course, lesson, row, 'e1').id);
  });

  it('leaves out the registration when there is no enrolment', () => {
    const statement = lessonCompletedStatement(site, course, lesson, {
      id: 'p1',
      userId: 'u1',
      completedAt: '2026-12-01T11:00:00.000Z',
    });
    expect(statement.context).not.toHaveProperty('registration');
  });
});

describe('answeredStatement', () => {
  const answer = {
    id: 'ans1',
    userId: 'u1',
    answeredAt: '2026-12-01T12:00:00.000Z',
  };

  it('scores all right as 1, with the choices as the response', () => {
    const statement = answeredStatement(site, lesson, block, {
      ...answer,
      chosen: ['a', 'b'],
      grade: { verdict: 'correct' },
    });
    expect(statement.verb).toEqual(VERBS.answered);
    expect(statement.result).toEqual({
      response: 'a[,]b',
      success: true,
      completion: true,
      score: { scaled: 1, raw: 1, min: 0, max: 1 },
    });
  });

  it('scores partly right as 0, as the QTI item does', () => {
    const statement = answeredStatement(site, lesson, block, {
      ...answer,
      chosen: ['a'],
      grade: { verdict: 'partly' },
    });
    expect(statement.result).toMatchObject({ success: false, score: { raw: 0 } });
  });
});

describe('attemptStatements', () => {
  const attempt = {
    id: 'att1',
    userId: 'u1',
    score: 50,
    passed: false,
    submittedAt: '2026-12-23T10:00:00.000Z',
    results: [
      { question: 'q1', chosen: ['a', 'b'], verdict: 'correct' as const },
      { question: 'gone', chosen: ['x'], verdict: 'wrong' as const },
    ],
  };
  const question: QuestionBlock = { ...block, choice: 'multiple', blockType: 'question' };
  const test = { ...lesson, story: [question] };

  it('says what was answered, and that the test was failed, with the score', () => {
    const statements = attemptStatements(site, course, test, attempt, 'enr1');
    expect(statements.map((statement) => statement.verb.id)).toEqual([
      VERBS.answered.id,
      VERBS.failed.id,
    ]);
    const [answered, failed] = statements;
    expect(answered.result).toMatchObject({ response: 'a[,]b', success: true });
    expect(answered.id).toBe(statementId('answer:att1:q1'));
    expect(failed).toMatchObject({
      id: statementId('attempt:att1'),
      object: { id: 'https://example.org/xapi/lessons/les456' },
      result: { success: false, completion: true, score: { scaled: 0.5, raw: 50, max: 100 } },
      context: {
        registration: 'enr1',
        contextActivities: { parent: [{ id: 'https://example.org/xapi/courses/abc123' }] },
      },
      timestamp: '2026-12-23T10:00:00.000Z',
    });
  });

  it('says passed for a pass, without a course when it is gone', () => {
    const [, passed] = attemptStatements(site, null, test, {
      ...attempt,
      passed: true,
      score: 100,
    });
    expect(passed.verb).toBe(VERBS.passed);
    expect(passed.context?.contextActivities).toBeUndefined();
  });
});

describe('byTimestamp', () => {
  it('puts the oldest first', () => {
    const enrollment = {
      id: 'e1',
      userId: 'u1',
      enrolledAt: '2026-12-01T10:00:00.000Z',
      completedAt: '2026-12-05T10:00:00.000Z',
    };
    const statements = [
      ...enrollmentStatements(site, course, enrollment),
      lessonCompletedStatement(site, course, lesson, {
        id: 'p1',
        userId: 'u1',
        completedAt: '2026-12-03T10:00:00.000Z',
      }),
    ].sort(byTimestamp);
    expect(statements.map((statement) => statement.timestamp)).toEqual([
      '2026-12-01T10:00:00.000Z',
      '2026-12-03T10:00:00.000Z',
      '2026-12-05T10:00:00.000Z',
    ]);
  });
});
