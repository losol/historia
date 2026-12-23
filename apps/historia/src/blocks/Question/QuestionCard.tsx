'use client';

import type React from 'react';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { Button } from '@eventuras/ratio-ui/core/Button';
import { Callout } from '@eventuras/ratio-ui/core/Callout';
import { Stamp, type StampTone } from '@eventuras/ratio-ui/core/Stamp';
import { ChoiceGroup } from '@eventuras/ratio-ui/forms/ChoiceGroup';
import { shake, sparkles, useFx } from '@eventuras/ratio-ui/fx';
import { type AnswerResult, answer } from '@/app/actions/questions';
import { useLessonPlace } from '@/components/Course/LessonContext';
import { useTest } from '@/components/Course/Test';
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

/** The tile's verdict, as `ChoiceGroup` draws it: right is green whether chosen or not. */
const STATUS = {
  correct: 'success',
  missed: 'success',
  wrong: 'error',
  other: 'neutral',
} as const satisfies Record<Mark, string>;

const KEYS = 'ABCDEFGHIJKLMNOP';

function markOf(id: string, chosen: readonly string[], graded: Graded | null): Mark | null {
  if (!graded) return null;
  const right = graded.answer.includes(id);
  if (chosen.includes(id)) return right ? 'correct' : 'wrong';
  return right ? 'missed' : 'other';
}

/**
 * A question to answer in a lesson: the reader chooses, answers, and the server
 * says how it went. The alternatives are a ratio-ui `ChoiceGroup`; once graded
 * it is read-only and each tile carries its verdict and the author's feedback.
 * A right answer throws a few sparkles, a wrong one shakes the card, and the
 * explanation follows. A reader may try again until they get it right: nothing
 * is stored.
 *
 * In a test it is answered with the others: the choices go to the test, which
 * hands them in together, and the verdict, and later the right answer, come
 * back from it (`components/Course/Test`).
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
  const test = useTest();
  const fx = useFx();
  const id = useId();
  const card = useRef<HTMLElement>(null);

  const [ownChosen, setChosen] = useState<string[]>([]);
  const [ownGraded, setGraded] = useState<Graded | null>(null);
  const chosen = test ? test.chosenOf(view.id) : ownChosen;
  // In a test the alternatives are marked only once the answers may be shown;
  // until then the stamp alone says how the question went.
  const graded = test ? test.shownOf(view.id) : ownGraded;
  const verdict = test ? test.verdictOf(view.id) : (ownGraded?.verdict ?? null);
  const number = test ? test.questionIds.indexOf(view.id) + 1 : 0;
  const [problem, setProblem] = useState<'failed' | 'unavailable' | null>(null);
  const [checking, startChecking] = useTransition();
  // After "Try again" the button turns back into "Answer", disabled until a
  // choice is made, so focus moves to the first alternative instead.
  const firstAlternative = useRef<HTMLInputElement>(null);
  const [refocus, setRefocus] = useState(false);

  // A right answer takes the button away (there is nothing to try again), so
  // focus moves to the result: the explanation, or else the card.
  const result = useRef<HTMLElement>(null);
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

  const choose = (next: string[]) => {
    if (test) return test.choose(view.id, next);
    setProblem(null);
    setChosen(next);
  };

  const submit = () => {
    if (!place || chosen.length === 0 || checking) return;
    startChecking(async () => {
      try {
        const response = await answer(
          place.courseResourceId,
          place.lessonResourceId,
          view.id,
          chosen,
          place.locale,
        );
        if ('unavailable' in response) {
          setProblem('unavailable');
          return;
        }
        setProblem(null);
        setGraded(response);
        if (response.verdict === 'correct') {
          setShowResult(true);
          if (card.current) fx(sparkles, { origin: card.current });
        } else if (card.current) {
          fx(shake, { origin: card.current, distance: 5, turns: 2 });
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

  const items = view.alternatives.map((alternative, index) => {
    const mark = markOf(alternative.id, chosen, graded);
    const feedback = graded?.feedback[alternative.id];
    const showFeedback = feedback && mark !== null && mark !== 'other';
    return (
      <ChoiceGroup.Item
        key={alternative.id}
        value={alternative.id}
        status={mark ? STATUS[mark] : 'neutral'}
        inputRef={index === 0 ? firstAlternative : undefined}
        className={mark === 'other' ? `${styles.choice} ${styles.passedOver}` : styles.choice}
      >
        <span className={styles.key} aria-hidden="true">
          {KEYS[index] ?? index + 1}
        </span>
        <ChoiceGroup.ItemLabel>{alternative.text}</ChoiceGroup.ItemLabel>
        {mark && mark !== 'other' && (
          <>
            <ChoiceGroup.ItemMeta>
              <MarkIcon mark={mark} />
            </ChoiceGroup.ItemMeta>
            <ChoiceGroup.ItemStatus>{t.marked[mark]}</ChoiceGroup.ItemStatus>
          </>
        )}
        {showFeedback && (
          <ChoiceGroup.ItemDescription className={styles.feedback}>
            {feedback}
          </ChoiceGroup.ItemDescription>
        )}
      </ChoiceGroup.Item>
    );
  });

  const group = (
    <>
      <ChoiceGroup.Label id={`${id}-question`} className={styles.question}>
        {view.question}
      </ChoiceGroup.Label>
      <ChoiceGroup.Description>{multiple ? t.chooseAll : t.chooseOne}</ChoiceGroup.Description>
      {items}
    </>
  );

  // Read-only once graded and while the answer is checked: the tiles stay as
  // they are, and can still be reached and read.
  const readOnly = test ? !test.open : graded !== null || checking;

  return (
    <section
      ref={card}
      tabIndex={-1}
      className={styles.card}
      data-verdict={verdict ?? undefined}
      aria-labelledby={`${id}-question`}
    >
      <div className={styles.head}>
        <span className={styles.eyebrow}>
          {number > 0 ? t.questionOf(number, test?.questionIds.length ?? 0) : t.question}
        </span>
        {verdict && (
          <Stamp tone={STAMP_TONE[verdict]} size="md" decorative className="animate-land">
            {t.verdict[verdict]}
          </Stamp>
        )}
      </div>

      {body && <div className={styles.body}>{body}</div>}

      {multiple ? (
        <ChoiceGroup
          selectionMode="multiple"
          value={chosen}
          onChange={choose}
          isReadOnly={readOnly}
          className={styles.choices}
        >
          {group}
        </ChoiceGroup>
      ) : (
        <ChoiceGroup
          value={chosen[0] ?? null}
          onChange={(value) => choose([value])}
          isReadOnly={readOnly}
          className={styles.choices}
        >
          {group}
        </ChoiceGroup>
      )}

      <p className="sr-only" role="status">
        {verdict ? t.verdictSaid[verdict] : ''}
      </p>

      {graded?.explanation && (
        <Callout
          ref={result}
          tabIndex={-1}
          type={solved ? 'tip' : 'note'}
          className={styles.explanation}
        >
          <Callout.Title>{t.explanation}</Callout.Title>
          {graded.explanation}
        </Callout>
      )}

      {place && !test && !solved && (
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

function MarkIcon({ mark }: Readonly<{ mark: Mark }>): React.ReactNode {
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
