'use client';

import type React from 'react';
import { createContext, useCallback, useContext, useEffect, useState, useTransition } from 'react';
import { Button } from '@eventuras/ratio-ui/core/Button';
import { ProgressBar } from '@eventuras/ratio-ui/visuals/Progress';
import { Link as RatioLink } from '@eventuras/ratio-ui-next';
import { usePathname } from 'next/navigation';
import {
  type CourseProgress,
  markLessonCompleted,
  readCourseProgress,
} from '@/app/actions/courseProgress';
import { courseLabels } from '@/lib/courses/labels';
import { progressSummary } from '@/lib/courses/progress';
import styles from './Course.module.css';

/**
 * The reader's progress through a course, on its pages. The pages themselves
 * are the same for everyone and can be built ahead; the progress is the one
 * part that is the reader's own, so it is asked for from the browser, once per
 * page, and shown where it belongs: in the course's intro, as marks in the
 * syllabus, and under a lesson.
 */

type ProgressContextValue = {
  locale: string;
  /** Null until the server has answered. */
  progress: CourseProgress | null;
  completed: ReadonlySet<string>;
  saving: boolean;
  failed: boolean;
  setCompleted: (lessonResourceId: string, completed: boolean) => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

const NONE: ReadonlySet<string> = new Set();

export function CourseProgressProvider({
  courseResourceId,
  locale,
  enroll = false,
  children,
}: Readonly<{
  courseResourceId: string;
  locale: string;
  /** On a lesson page: opening it enrols a signed-in reader in the course. */
  enroll?: boolean;
  children: React.ReactNode;
}>) {
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [saving, startSaving] = useTransition();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    readCourseProgress(courseResourceId, locale, { enroll })
      .then((result) => {
        if (current) setProgress(result);
      })
      // Without an answer the pages read as they do for a visitor.
      .catch(() => {
        if (current) setProgress({ signedIn: false });
      });
    return () => {
      current = false;
    };
  }, [courseResourceId, locale, enroll]);

  const setCompleted = useCallback(
    (lessonResourceId: string, completed: boolean) => {
      setFailed(false);
      startSaving(async () => {
        try {
          setProgress(
            await markLessonCompleted(courseResourceId, lessonResourceId, locale, completed),
          );
        } catch {
          setFailed(true);
        }
      });
    },
    [courseResourceId, locale],
  );

  const completed = progress && 'completed' in progress ? new Set(progress.completed) : NONE;

  return (
    <ProgressContext.Provider value={{ locale, progress, completed, saving, failed, setCompleted }}>
      {children}
    </ProgressContext.Provider>
  );
}

const useProgress = () => useContext(ProgressContext);

/** Where a login should come back to: this page. */
function useLoginHref(): string {
  const pathname = usePathname();
  return `/admin/login?redirect=${encodeURIComponent(pathname)}`;
}

type StepLink = { resourceId: string; href: string };

/**
 * The way into the course under its title: "Start" for a visitor and for a
 * reader who has not begun, "Continue" to the first lesson not completed, and
 * how far they have come.
 */
export function CourseProgressIntro({
  steps,
  locale,
}: Readonly<{ steps: StepLink[]; locale: string }>) {
  const context = useProgress();
  const loginHref = useLoginHref();
  if (steps.length === 0) return null;

  const t = courseLabels(locale);
  const progress = context?.progress ?? null;
  const completed = context?.completed ?? NONE;
  const tracking = progress?.signedIn === true && 'completed' in progress;
  const summary = progressSummary(steps, completed);
  const started = tracking && summary.done > 0;

  return (
    <div className={styles.progressIntro}>
      <div className={styles.progressActions}>
        {started && summary.next ? (
          <RatioLink href={summary.next.href} variant="button-primary">
            {t.continue}
          </RatioLink>
        ) : (
          <RatioLink
            href={steps[0].href}
            variant={summary.complete ? 'button-outline' : 'button-primary'}
          >
            {summary.complete ? t.startAgain : t.start}
          </RatioLink>
        )}
        {progress?.signedIn === false && (
          <a href={loginHref} className={styles.signIn}>
            {t.signInToSave}
          </a>
        )}
      </div>
      {started && (
        <div className={styles.progress}>
          <ProgressBar
            value={summary.done}
            max={summary.total}
            height={6}
            label={t.progressLabel}
            color="success"
          />
          <p className={styles.facts}>
            {summary.complete ? t.courseCompleted : t.progress(summary.done, summary.total)}
          </p>
        </div>
      )}
    </div>
  );
}

/** A tick by a completed lesson in the syllabus. */
export function StepCompletedMark({ resourceId }: Readonly<{ resourceId: string }>) {
  const context = useProgress();
  if (!context?.completed.has(resourceId)) return null;
  return (
    <span className={styles.check}>
      <span aria-hidden="true">✓</span>
      <span className={styles.visuallyHidden}>{courseLabels(context.locale).completedMark}</span>
    </span>
  );
}

/** Under a lesson: mark it completed, or ask a visitor to log in to keep their progress. */
export function LessonCompletion({ resourceId }: Readonly<{ resourceId: string }>) {
  const context = useProgress();
  const loginHref = useLoginHref();
  if (!context?.progress) return <div className={styles.completion} />;

  const t = courseLabels(context.locale);
  const { progress, completed, saving, failed, setCompleted } = context;

  if (!progress.signedIn) {
    return (
      <div className={styles.completion}>
        <a href={loginHref} className={styles.signIn}>
          {t.signInToSave}
        </a>
      </div>
    );
  }
  if (!('completed' in progress)) return null;

  const done = completed.has(resourceId);
  return (
    <div className={styles.completion}>
      {done ? (
        <>
          <p className={styles.completed} role="status">
            <span aria-hidden="true">✓ </span>
            {t.lessonCompleted}
          </p>
          <Button
            variant="text"
            size="sm"
            loading={saving}
            onClick={() => setCompleted(resourceId, false)}
          >
            {t.undoCompleted}
          </Button>
        </>
      ) : (
        <Button variant="primary" loading={saving} onClick={() => setCompleted(resourceId, true)}>
          {t.markCompleted}
        </Button>
      )}
      {failed && (
        <p className={styles.failed} role="alert">
          {t.saveFailed}
        </p>
      )}
    </div>
  );
}
