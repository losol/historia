import { createHash } from 'node:crypto';
import type { Lesson, QuestionBlock } from '@/payload-types';
import type { Grade } from '../questions';

/**
 * Learning records as xAPI statements (ADR 0012, "Standards"). Historia keeps
 * enrolments and completed lessons in its own collections; these functions say
 * the same things in xAPI's terms, so a record store (an LRS) or a member's own
 * copy can take them without Historia changing its model. Pure: the caller
 * reads the rows and decides who may have the result.
 *
 * - The reader is an account on the website (`account.homePage` is its origin,
 *   `account.name` the user's id), never an e-mail address or a name.
 * - Activities have ids under the website's origin that do not change with a
 *   slug: `/xapi/courses/{resourceId}`, `/xapi/lessons/{resourceId}`, and a
 *   question under its lesson.
 * - An enrolment's id is the statements' `registration`: one person taking one
 *   course.
 * - Statement ids are derived from the row and the verb (UUID version 5), so
 *   the same row always gives the same statement and an LRS can drop repeats.
 */

export type LanguageMap = Record<string, string>;

export type XapiAgent = {
  objectType: 'Agent';
  account: { homePage: string; name: string };
};

export type XapiVerb = { id: string; display: LanguageMap };

export type XapiActivity = {
  objectType: 'Activity';
  id: string;
  definition?: {
    type?: string;
    name?: LanguageMap;
    description?: LanguageMap;
    interactionType?: 'choice';
    correctResponsesPattern?: string[];
    choices?: { id: string; description: LanguageMap }[];
  };
};

export type XapiResult = {
  score?: { scaled: number; raw: number; min: number; max: number };
  success?: boolean;
  completion?: boolean;
  response?: string;
};

export type XapiStatement = {
  id: string;
  actor: XapiAgent;
  verb: XapiVerb;
  object: XapiActivity;
  result?: XapiResult;
  context?: {
    registration?: string;
    platform?: string;
    language?: string;
    contextActivities?: { parent?: XapiActivity[] };
  };
  timestamp: string;
};

/** Verbs from the ADL registry, the ones most record stores know. */
export const VERBS = {
  registered: { id: 'http://adlnet.gov/expapi/verbs/registered', display: { en: 'registered' } },
  completed: { id: 'http://adlnet.gov/expapi/verbs/completed', display: { en: 'completed' } },
  answered: { id: 'http://adlnet.gov/expapi/verbs/answered', display: { en: 'answered' } },
  passed: { id: 'http://adlnet.gov/expapi/verbs/passed', display: { en: 'passed' } },
  failed: { id: 'http://adlnet.gov/expapi/verbs/failed', display: { en: 'failed' } },
} as const satisfies Record<string, XapiVerb>;

const ACTIVITY_TYPES = {
  course: 'http://adlnet.gov/expapi/activities/course',
  lesson: 'http://adlnet.gov/expapi/activities/lesson',
  question: 'http://adlnet.gov/expapi/activities/cmi.interaction',
};

const PLATFORM = 'Historia';

/** The namespace of Historia's statement ids. Never change it: ids would change. */
const NAMESPACE = 'fa64fe57-ed1e-4daa-8f0c-6e0836819347';

/** A UUID version 5 (RFC 9562) for `name` in Historia's namespace. */
export function statementId(name: string): string {
  const namespace = Buffer.from(NAMESPACE.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1').update(namespace).update(name, 'utf8').digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Where the statements come from: the website, and the language of the titles. */
export type XapiSite = { origin: string; locale: string };

type Named = { resourceId: string; title?: string | null };

const named = (site: XapiSite, title: string | null | undefined): LanguageMap | undefined =>
  title?.trim() ? { [site.locale]: title.trim() } : undefined;

const origin = (site: XapiSite) => site.origin.replace(/\/+$/, '');

export const actor = (site: XapiSite, userId: string): XapiAgent => ({
  objectType: 'Agent',
  account: { homePage: origin(site), name: userId },
});

export const courseActivity = (site: XapiSite, course: Named): XapiActivity => ({
  objectType: 'Activity',
  id: `${origin(site)}/xapi/courses/${encodeURIComponent(course.resourceId)}`,
  definition: { type: ACTIVITY_TYPES.course, name: named(site, course.title) },
});

export const lessonActivity = (site: XapiSite, lesson: Named): XapiActivity => ({
  objectType: 'Activity',
  id: `${origin(site)}/xapi/lessons/${encodeURIComponent(lesson.resourceId)}`,
  definition: { type: ACTIVITY_TYPES.lesson, name: named(site, lesson.title) },
});

/** xAPI's separator between the ids of a choice response, as in SCORM. */
const CHOICES = '[,]';

/**
 * A question as an xAPI interaction of type `choice`, with its alternatives
 * and the right response. It carries the answer key, like the QTI item: it is
 * for a record store, never for the browser.
 */
export function questionActivity(
  site: XapiSite,
  lesson: Named,
  block: Pick<QuestionBlock, 'id' | 'question' | 'alternatives'>,
): XapiActivity {
  const alternatives = (block.alternatives ?? []).filter(
    (row): row is typeof row & { id: string } => Boolean(row.id && row.text?.trim()),
  );
  const right = alternatives.filter((row) => row.correct).map((row) => row.id);
  return {
    objectType: 'Activity',
    id: `${lessonActivity(site, lesson).id}/questions/${encodeURIComponent(block.id ?? '')}`,
    definition: {
      type: ACTIVITY_TYPES.question,
      name: named(site, block.question),
      interactionType: 'choice',
      correctResponsesPattern: [right.join(CHOICES)],
      choices: alternatives.map((row) => ({
        id: row.id,
        description: { [site.locale]: (row.text ?? '').trim() },
      })),
    },
  };
}

const context = (site: XapiSite, registration?: string | null, parent?: XapiActivity) => ({
  ...(registration ? { registration } : {}),
  platform: PLATFORM,
  language: site.locale,
  ...(parent ? { contextActivities: { parent: [parent] } } : {}),
});

export type EnrollmentRow = {
  id: string;
  userId: string;
  enrolledAt: string;
  completedAt?: string | null;
};

/** An enrolment: `registered` in the course, and `completed` it if it is. */
export function enrollmentStatements(
  site: XapiSite,
  course: Named,
  enrollment: EnrollmentRow,
): XapiStatement[] {
  const object = courseActivity(site, course);
  const who = actor(site, enrollment.userId);
  const statements: XapiStatement[] = [
    {
      id: statementId(`enrollment:${enrollment.id}:registered`),
      actor: who,
      verb: VERBS.registered,
      object,
      context: context(site, enrollment.id),
      timestamp: enrollment.enrolledAt,
    },
  ];
  if (enrollment.completedAt) {
    statements.push({
      id: statementId(`enrollment:${enrollment.id}:completed:${enrollment.completedAt}`),
      actor: who,
      verb: VERBS.completed,
      object,
      result: { completion: true },
      context: context(site, enrollment.id),
      timestamp: enrollment.completedAt,
    });
  }
  return statements;
}

export type ProgressRow = { id: string; userId: string; completedAt: string };

/**
 * A completed lesson, with the course it was completed in as its parent (none
 * when that course is gone). The id depends on the row alone, so the statement
 * is the same in the export of every course that holds the lesson.
 */
export function lessonCompletedStatement(
  site: XapiSite,
  course: Named | null,
  lesson: Named,
  progress: ProgressRow,
  registration?: string | null,
): XapiStatement {
  return {
    id: statementId(`progress:${progress.id}:completed:${progress.completedAt}`),
    actor: actor(site, progress.userId),
    verb: VERBS.completed,
    object: lessonActivity(site, lesson),
    result: { completion: true },
    context: context(site, registration, course ? courseActivity(site, course) : undefined),
    timestamp: progress.completedAt,
  };
}

export type AnswerRecord = {
  /** A stable id for this attempt, such as the stored answer's row id. */
  id: string;
  userId: string;
  chosen: readonly string[];
  grade: Pick<Grade, 'verdict'>;
  answeredAt: string;
  registration?: string | null;
};

/**
 * An answer to a question (for tests, ADR 0012 step 3): the alternatives
 * chosen as the response, scored as the QTI item scores it, 1 for all right
 * and nothing wrong, otherwise 0.
 */
export function answeredStatement(
  site: XapiSite,
  lesson: Named,
  block: Pick<QuestionBlock, 'id' | 'question' | 'alternatives'>,
  answer: AnswerRecord,
): XapiStatement {
  const success = answer.grade.verdict === 'correct';
  const raw = success ? 1 : 0;
  return {
    id: statementId(`answer:${answer.id}`),
    actor: actor(site, answer.userId),
    verb: VERBS.answered,
    object: questionActivity(site, lesson, block),
    result: {
      response: answer.chosen.join(CHOICES),
      success,
      completion: true,
      score: { scaled: raw, raw, min: 0, max: 1 },
    },
    context: context(site, answer.registration, lessonActivity(site, lesson)),
    timestamp: answer.answeredAt,
  };
}

export type AttemptRow = {
  id: string;
  userId: string;
  /** Per cent, 0–100. */
  score: number;
  passed: boolean;
  submittedAt: string;
  /** How each question came out, as the attempt stored it. */
  results: readonly { question: string; chosen: readonly string[]; verdict: Grade['verdict'] }[];
};

/**
 * A test handed in (ADR 0012, step 3): `answered` for each of its questions,
 * and `passed` or `failed` for the lesson, with the score, in the course it
 * was taken in as the parent. A question no longer in the lesson is left out;
 * the score is as it was given.
 */
export function attemptStatements(
  site: XapiSite,
  course: Named | null,
  lesson: Named & { story?: Lesson['story'] },
  attempt: AttemptRow,
  registration?: string | null,
): XapiStatement[] {
  const blocks = new Map(
    (lesson.story ?? [])
      .filter((block) => block.blockType === 'question' && block.id)
      .map((block) => [block.id as string, block as QuestionBlock]),
  );
  const answered = attempt.results.flatMap((result) => {
    const block = blocks.get(result.question);
    if (!block) return [];
    return [
      answeredStatement(site, lesson, block, {
        id: `${attempt.id}:${result.question}`,
        userId: attempt.userId,
        chosen: result.chosen,
        grade: { verdict: result.verdict },
        answeredAt: attempt.submittedAt,
        registration,
      }),
    ];
  });
  const raw = Math.max(0, Math.min(100, attempt.score));
  return [
    ...answered,
    {
      id: statementId(`attempt:${attempt.id}`),
      actor: actor(site, attempt.userId),
      verb: attempt.passed ? VERBS.passed : VERBS.failed,
      object: lessonActivity(site, lesson),
      result: {
        success: attempt.passed,
        completion: true,
        score: { scaled: raw / 100, raw, min: 0, max: 100 },
      },
      context: context(site, registration, course ? courseActivity(site, course) : undefined),
      timestamp: attempt.submittedAt,
    },
  ];
}

/** Oldest first, as an LRS stores them. */
export const byTimestamp = (a: XapiStatement, b: XapiStatement) =>
  a.timestamp.localeCompare(b.timestamp);
