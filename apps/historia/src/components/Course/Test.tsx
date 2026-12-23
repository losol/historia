'use client';

import type React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import { Button } from '@eventuras/ratio-ui/core/Button';
import { Stamp } from '@eventuras/ratio-ui/core/Stamp';
import { sparkles, useFx } from '@eventuras/ratio-ui/fx';
import {
  handInTest,
  type TestAnswerView,
  type TestStatusView,
  testStatus,
} from '@/app/actions/tests';
import { courseLabels } from '@/lib/courses/labels';
import type { Verdict } from '@/lib/courses/questions';
import styles from './Course.module.css';
import { useLoginHref, useProgress } from './CourseProgress';

/**
 * A test on its lesson page (ADR 0012, step 3). The questions are the
 * question blocks in the story; inside a test they gather the reader's choices
 * here instead of being answered one at a time, and the panel under the story
 * hands them in together. The server grades them and says how the reader
 * stands: the score, whether they passed, and how many attempts are left.
 *
 * After handing in, each question shows whether it was right. The right
 * answers, the feedback and the explanations come only once the reader has
 * passed or has no attempts left, and then from the server, as with a single
 * question.
 */

type Loaded = Extract<TestStatusView, { passMark: number }>;
type StatusState = TestStatusView | { error: true } | null;

/** Answering: choices can be made. Review: the last attempt's results are shown. */
type Mode = 'answering' | 'review';

type TestContextValue = {
  locale: string;
  questionIds: readonly string[];
  status: StatusState;
  mode: Mode;
  /** The choices can be changed now. */
  open: boolean;
  submitting: boolean;
  problem: 'failed' | 'unavailable' | null;
  answeredCount: number;
  chosenOf: (question: string) => string[];
  choose: (question: string, chosen: string[]) => void;
  /** How a question came out in the last attempt, while it is shown. */
  verdictOf: (question: string) => Verdict | null;
  /** The answer key of a question, once the answers may be shown. */
  shownOf: (question: string) => TestAnswerView | null;
  handIn: () => void;
  retake: () => void;
};

const TestContext = createContext<TestContextValue | null>(null);

/** The test a question block is in, or null for a knowledge check. */
export const useTest = (): TestContextValue | null => useContext(TestContext);

const loaded = (status: StatusState): status is Loaded => status !== null && 'passMark' in status;

/** Passed, or out of attempts: nothing more to hand in. A preview can always go again. */
const finished = (status: Loaded) => !status.preview && (status.passed || status.left === 0);

export function TestProvider({
  courseResourceId,
  lessonResourceId,
  locale,
  questionIds,
  children,
}: Readonly<{
  courseResourceId: string;
  lessonResourceId: string;
  locale: string;
  /** The test's questions, in the order of the story. */
  questionIds: string[];
  children: React.ReactNode;
}>) {
  const progress = useProgress();
  const [status, setStatus] = useState<StatusState>(null);
  const [mode, setMode] = useState<Mode>('answering');
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState<TestContextValue['problem']>(null);
  const [submitting, startSubmitting] = useTransition();

  useEffect(() => {
    let current = true;
    testStatus(courseResourceId, lessonResourceId, locale)
      .then((result) => {
        if (!current) return;
        setStatus(result);
        // Back on the page after handing it in: show how it went.
        if (loaded(result) && result.last) setMode('review');
      })
      .catch(() => {
        if (current) setStatus({ error: true });
      });
    return () => {
      current = false;
    };
  }, [courseResourceId, lessonResourceId, locale]);

  const { noteCompleted } = progress ?? {};
  const handIn = useCallback(() => {
    setProblem(null);
    startSubmitting(async () => {
      try {
        const result = await handInTest(courseResourceId, lessonResourceId, answers, locale);
        if ('unavailable' in result) {
          setProblem('unavailable');
          return;
        }
        setStatus(result);
        if (loaded(result)) {
          setMode('review');
          if (result.passed && !result.preview) noteCompleted?.(lessonResourceId);
        }
      } catch {
        setProblem('failed');
      }
    });
  }, [answers, courseResourceId, lessonResourceId, locale, noteCompleted]);

  const retake = useCallback(() => {
    setAnswers({});
    setProblem(null);
    setMode('answering');
  }, []);

  const value = useMemo<TestContextValue>(() => {
    const last = loaded(status) && mode === 'review' ? status.last : null;
    const byQuestion = new Map(last?.results.map((result) => [result.question, result]));
    const shown = loaded(status) && last ? status.answers : null;
    const done = loaded(status) && finished(status);
    return {
      locale,
      questionIds,
      status,
      mode,
      open: mode === 'answering' && !submitting && !done,
      submitting,
      problem,
      answeredCount: questionIds.filter((id) => answers[id]?.length).length,
      chosenOf: (question) =>
        mode === 'review' ? (byQuestion.get(question)?.chosen ?? []) : (answers[question] ?? []),
      choose: (question, chosen) => {
        setProblem(null);
        setAnswers((current) => ({ ...current, [question]: chosen }));
      },
      verdictOf: (question) => byQuestion.get(question)?.verdict ?? null,
      shownOf: (question) => shown?.[question] ?? null,
      handIn,
      retake,
    };
  }, [locale, questionIds, status, mode, submitting, problem, answers, handIn, retake]);

  return <TestContext.Provider value={value}>{children}</TestContext.Provider>;
}

/** Under a test's story: hand it in, and how it went. In place of "Mark as completed". */
export function TestPanel() {
  const test = useTest();
  const loginHref = useLoginHref();
  const fx = useFx();
  const panel = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const status = test?.status ?? null;
  const reviewKey =
    test?.mode === 'review' && loaded(status) ? `${status.attempts}-${status.passed}` : null;

  // A result just in: move focus to it, and throw a few sparkles for a pass.
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!reviewKey || !loaded(status)) return;
    if (seen.current === null) {
      seen.current = reviewKey; // As it was when the page opened: no fuss.
      return;
    }
    if (seen.current === reviewKey) return;
    seen.current = reviewKey;
    result.current?.focus();
    if (status.passed && panel.current) fx(sparkles, { origin: panel.current });
  }, [reviewKey, status, fx]);

  if (!test || status === null || 'error' in status || 'unavailable' in status) {
    return <div className={styles.completion} />;
  }
  const t = courseLabels(test.locale);

  if (!status.signedIn) {
    return (
      <div className={styles.completion}>
        <a href={loginHref} className={styles.signIn}>
          {t.signInToTest}
        </a>
      </div>
    );
  }

  const total = test.questionIds.length;
  const last = test.mode === 'review' ? status.last : null;
  const done = finished(status);

  return (
    <div ref={panel} className={styles.testPanel}>
      {status.preview && <p className={styles.testNote}>{t.testPreview}</p>}

      {last && (
        <div ref={result} tabIndex={-1} className={styles.testResult} role="status">
          <Stamp tone={last.passed ? 'success' : 'error'} size="md" decorative>
            {last.passed ? t.passed : t.notPassed}
          </Stamp>
          <p className={styles.testScore}>{t.score(last.score)}</p>
          <p className={styles.testSaid}>
            {last.passed ? t.passedSaid(last.score) : t.failedSaid(last.score, status.passMark)}
          </p>
        </div>
      )}

      {!last && status.passed && (
        <p className={styles.completed} role="status">
          <span aria-hidden="true">✓ </span>
          {t.lessonCompleted}
        </p>
      )}

      {last && !status.passed && !status.preview && (
        <p className={styles.testNote}>
          {status.left === 0
            ? t.noAttemptsLeft
            : [status.left ? t.attemptsLeft(status.left) : null, t.answersAfterPassing]
                .filter(Boolean)
                .join(' ')}
        </p>
      )}

      {test.mode === 'answering' && !done && (
        <div className={styles.testActions}>
          <Button
            variant="primary"
            isDisabled={test.answeredCount === 0}
            loading={test.submitting}
            aria-busy={test.submitting}
            onPress={test.handIn}
          >
            {test.submitting ? t.handingIn : t.handIn}
          </Button>
          <p className={styles.testNote}>
            {t.answered(test.answeredCount, total)}
            {test.answeredCount < total ? ` · ${t.unanswered}` : ''}
          </p>
        </div>
      )}

      {test.mode === 'review' && !done && (
        <div className={styles.testActions}>
          <Button variant="outline" onPress={test.retake}>
            {t.retake}
          </Button>
        </div>
      )}

      {test.problem && (
        <p className={styles.failed} role="alert">
          {test.problem === 'failed' ? t.handInFailed : t.testUnavailable}
        </p>
      )}
    </div>
  );
}
