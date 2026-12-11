'use client';

import type React from 'react';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { Button } from '@eventuras/ratio-ui/core/Button';
import { Stamp, type StampTone } from '@eventuras/ratio-ui/core/Stamp';
import { sparkles, useFx } from '@eventuras/ratio-ui/fx';
import { type AnswerResult, answer } from '@/app/actions/questions';
import { useLessonPlace } from '@/components/Course/LessonContext';
import { courseLabels } from '@/lib/courses/labels';
import type { QuestionView, Verdict } from '@/lib/courses/questions';
import styles from './Question.module.css';

type Graded = Exclude<AnswerResult, { unavailable: true }>;

/** How an alternative came out: chosen and right, chosen and wrong, right and missed. */
type Mark = 'correct' | 'wrong' | 'missed' | 'other';

const STAMP_TONE: Record<Verdict, StampTone> = {
  correct: 'success',
  partly: 'warning',
  wrong: 'error',
};

const KEYS = 'ABCDEFGHIJKLMNOP';

function markOf(id: string, chosen: readonly string[], graded: Graded | null): Mark | null {
  if (!graded) return null;
  const right = graded.answer.includes(id);
  if (chosen.includes(id)) return right ? 'correct' : 'wrong';
  return right ? 'missed' : 'other';
}

/**
 * A question to answer in a lesson: the reader chooses, answers, and the server
 * says how it went. A right answer throws a few sparkles; then the alternatives
 * show what was right, with the author's feedback, and the explanation follows.
 * A reader may try again until they get it right: nothing is stored.
 */
export function QuestionCard({
  view,
  locale,
  body,
}: Readonly<{
  view: QuestionView;
  locale: string;
  /** The case or details before the question, rendered on the server. */
  body?: React.ReactNode;
}>) {
  const t = courseLabels(locale);
  const place = useLessonPlace();
  const fx = useFx();
  const id = useId();
  const card = useRef<HTMLElement>(null);

  const [chosen, setChosen] = useState<string[]>([]);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [problem, setProblem] = useState<'failed' | 'unavailable' | null>(null);
  const [checking, startChecking] = useTransition();
  // After "Try again" the button turns back into "Answer", disabled until a
  // choice is made, so focus moves to the first alternative instead.
  const firstAlternative = useRef<HTMLInputElement>(null);
  const [refocus, setRefocus] = useState(false);

  // A right answer takes the button away (there is nothing to try again), so
  // focus moves to the result: the explanation, or else the card.
  const result = useRef<HTMLDivElement>(null);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (!showResult || !graded) return;
    (result.current ?? card.current)?.focus();
    setShowResult(false);
  }, [showResult, graded]);

  useEffect(() => {
    if (!refocus || graded) return;
    firstAlternative.current?.focus();
    setRefocus(false);
  }, [refocus, graded]);

  const multiple = view.choice === 'multiple';
  const solved = graded?.verdict === 'correct';
  const locked = graded !== null || checking;

  const choose = (alternative: string, on: boolean) => {
    setProblem(null);
    setChosen((current) => {
      if (!multiple) return [alternative];
      const without = current.filter((candidate) => candidate !== alternative);
      return on ? [...without, alternative] : without;
    });
  };

  const submit = () => {
    if (!place || chosen.length === 0 || checking) return;
    startChecking(async () => {
      try {
        const result = await answer(
          place.courseResourceId,
          place.lessonResourceId,
          view.id,
          chosen,
          place.locale,
        );
        if ('unavailable' in result) {
          setProblem('unavailable');
          return;
        }
        setProblem(null);
        setGraded(result);
        if (result.verdict === 'correct') {
          setShowResult(true);
          if (card.current) fx(sparkles, { origin: card.current });
        }
      } catch {
        setProblem('failed');
      }
    });
  };

  const tryAgain = () => {
    setGraded(null);
    setChosen([]);
    setProblem(null);
    setRefocus(true);
  };

  return (
    <section
      ref={card}
      tabIndex={-1}
      className={styles.card}
      data-verdict={graded?.verdict}
      aria-labelledby={`${id}-question`}
    >
      <div className={styles.head}>
        <span className={styles.eyebrow}>{t.question}</span>
        {graded && (
          <Stamp tone={STAMP_TONE[graded.verdict]} size="md" decorative className={styles.stamp}>
            {t.verdict[graded.verdict]}
          </Stamp>
        )}
      </div>

      {body && <div className={styles.body}>{body}</div>}

      <fieldset className={styles.fieldset} aria-busy={checking}>
        <legend id={`${id}-question`} className={styles.question}>
          {view.question}
        </legend>
        <p className={styles.hint}>{multiple ? t.chooseAll : t.chooseOne}</p>

        <ol className={styles.alternatives}>
          {view.alternatives.map((alternative, index) => {
            const mark = markOf(alternative.id, chosen, graded);
            const feedback = graded?.feedback[alternative.id];
            const showFeedback =
              feedback && (mark === 'correct' || mark === 'wrong' || mark === 'missed');
            return (
              <li key={alternative.id} className={styles.item}>
                <label className={styles.alternative} data-mark={mark ?? undefined}>
                  <input
                    ref={index === 0 ? firstAlternative : undefined}
                    className={styles.input}
                    type={multiple ? 'checkbox' : 'radio'}
                    name={`${id}-alternative`}
                    value={alternative.id}
                    checked={chosen.includes(alternative.id)}
                    disabled={locked}
                    onChange={(event) => choose(alternative.id, event.target.checked)}
                  />
                  <span className={styles.key} aria-hidden="true">
                    {KEYS[index] ?? index + 1}
                  </span>
                  <span className={styles.text}>
                    {alternative.text}
                    {mark && mark !== 'other' && (
                      <span className="sr-only"> ({t.marked[mark]})</span>
                    )}
                  </span>
                  <MarkIcon mark={mark} />
                </label>
                {showFeedback && <p className={styles.feedback}>{feedback}</p>}
              </li>
            );
          })}
        </ol>
      </fieldset>

      <p className="sr-only" role="status">
        {graded ? t.verdictSaid[graded.verdict] : ''}
      </p>

      {graded?.explanation && (
        <div ref={result} tabIndex={-1} className={styles.explanation}>
          <p className={styles.explanationLabel}>{t.explanation}</p>
          {graded.explanation}
        </div>
      )}

      {place && !solved && (
        <div className={styles.actions}>
          <Button
            variant={graded ? 'outline' : 'primary'}
            isDisabled={!graded && chosen.length === 0}
            loading={checking}
            aria-busy={checking}
            onPress={graded ? tryAgain : submit}
          >
            {graded ? t.tryAgain : checking ? t.checking : t.answer}
          </Button>
          {problem && (
            <p className={styles.problem} role="alert">
              {problem === 'failed' ? t.answerFailed : t.answerUnavailable}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function MarkIcon({ mark }: Readonly<{ mark: Mark | null }>): React.ReactNode {
  if (mark === 'correct' || mark === 'missed') {
    return (
      <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
        <path
          d="M4.5 10.5l3.5 3.5 7.5-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (mark === 'wrong') {
    return (
      <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
        <path
          d="M5.5 5.5l9 9m0-9l-9 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return null;
}
