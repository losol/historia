'use client';

import type React from 'react';
import { createContext, useCallback, useContext, useEffect, useState, useTransition } from 'react';
import { Button } from '@eventuras/ratio-ui/core/Button';
import { ProgressBar } from '@eventuras/ratio-ui/visuals/Progress';
import { Link as RatioLink } from '@eventuras/ratio-ui-next';
import { usePathname } from 'next/navigation';
import { enrollInCourse, markLessonCompleted } from '@/app/actions/courseProgress';
import { courseLabels } from '@/lib/courses/labels';
import { type CourseProgress, progressSummary } from '@/lib/courses/progress';
import styles from './Course.module.css';

/**
 * The reader's progress through a course, on its pages. The pages themselves
 * are the same for everyone and can be built ahead; the progress is the one
 * part that is the reader's own, so it is read from the browser, once per page,
 * and shown where it belongs: in the course's intro, as marks in the syllabus,
 * and under a lesson.
 */

/** Null while loading; `error` when it could not be read, which shows as nothing. */
type ProgressState = CourseProgress | { error: true } | null;

type ProgressContextValue = {
  locale: string;
  progress: ProgressState;
  completed: ReadonlySet<string>;
  saving: boolean;
  failed: boolean;
  setCompleted: (lessonResourceId: string, completed: boolean) => void;
  /** A lesson the server has completed, such as a test just passed: shown without asking again. */
  noteCompleted: (lessonResourceId: string) => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

const NONE: ReadonlySet<string> = new Set();

const isSignedOut = (progress: ProgressState) =>
  progress !== null && 'signedIn' in progress && !progress.signedIn;

const completedOf = (progress: ProgressState): ReadonlySet<string> =>
  progress && 'completed' in progress ? new Set(progress.completed) : NONE;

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
  const [progress, setProgress] = useState<ProgressState>(null);
  const [saving, startSaving] = useTransition();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ course: courseResourceId, locale });
    fetch(`/next/course-progress?${query}`, {
      signal: controller.signal,
      credentials: 'same-origin',
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<CourseProgress>;
      })
      .then((result) => {
        setProgress(result);
        if (enroll && 'completed' in result) void enrollInCourse(courseResourceId, locale);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProgress({ error: true });
      });
    return () => controller.abort();
  }, [courseResourceId, locale, enroll]);

  const setCompleted = useCallback(
    (lessonResourceId: string, completed: boolean) => {
      setFailed(false);
      startSaving(async () => {
        try {
          const result = await markLessonCompleted(
            courseResourceId,
            lessonResourceId,
            locale,
            completed,
          );
          if ('unavailable' in result) setFailed(true);
          else setProgress(result);
        } catch {
          setFailed(true);
        }
      });
    },
    [courseResourceId, locale],
  );

  const noteCompleted = useCallback((lessonResourceId: string) => {
    setProgress((current) =>
      current && 'completed' in current && !current.completed.includes(lessonResourceId)
        ? { ...current, completed: [...current.completed, lessonResourceId] }
        : current,
    );
  }, []);

  return (
    <ProgressContext.Provider
      value={{
        locale,
        progress,
        completed: completedOf(progress),
        saving,
        failed,
        setCompleted,
        noteCompleted,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export const useProgress = () => useContext(ProgressContext);

/** Where a login should come back to: this page. */
export function useLoginHref(): string {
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
  const summary = progressSummary(steps, context?.completed ?? NONE);
  const tracking = progress !== null && 'completed' in progress;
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
        {isSignedOut(progress) && (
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
      <span className="sr-only">{courseLabels(context.locale).completedMark}</span>
    </span>
  );
}

/**
 * Under a lesson: mark it completed, or ask a visitor to log in to keep their
 * progress. One button that changes its words, so it keeps the focus when
 * pressed, and a status line that is always there, so what it says is read out.
 */
export function LessonCompletion({ resourceId }: Readonly<{ resourceId: string }>) {
  const context = useProgress();
  const loginHref = useLoginHref();
  const progress = context?.progress ?? null;
  if (!context || progress === null || 'error' in progress || 'unavailable' in progress) {
    return <div className={styles.completion} />;
  }

  const t = courseLabels(context.locale);
  if (!progress.signedIn) {
    return (
      <div className={styles.completion}>
        <a href={loginHref} className={styles.signIn}>
          {t.signInToSave}
        </a>
      </div>
    );
  }

  const { completed, saving, failed, setCompleted } = context;
  const done = completed.has(resourceId);

  return (
    <div className={styles.completion}>
      <Button
        variant={done ? 'outline' : 'primary'}
        aria-busy={saving}
        onClick={() => {
          if (saving) return;
          setCompleted(resourceId, !done);
        }}
      >
        {done ? t.undoCompleted : t.markCompleted}
      </Button>
      <p className={styles.completed} role="status">
        {done ? (
          <>
            <span aria-hidden="true">✓ </span>
            {t.lessonCompleted}
          </>
        ) : null}
      </p>
      {failed && (
        <p className={styles.failed} role="alert">
          {t.saveFailed}
        </p>
      )}
    </div>
  );
}
