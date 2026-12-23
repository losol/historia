/**
 * The words of the course pages, in the site's languages. Norwegian is the
 * site's own language; any other locale gets English.
 */
const labels = {
  no: {
    contents: 'Innhold',
    start: 'Start kurset',
    previous: 'Forrige',
    next: 'Neste',
    backToCourse: 'Tilbake til kurset',
    finished: 'Du er ved slutten av kurset.',
    enrolledOnly: 'Leksjonene i dette kurset er for påmeldte deltakere.',
    lessonNav: 'Leksjoner',
    breadcrumbs: 'Brødsmuler',
    lesson: (number: number, total: number) => `Leksjon ${number} av ${total}`,
    lessons: (count: number) => (count === 1 ? '1 leksjon' : `${count} leksjoner`),
    hours: 't',
    continue: 'Fortsett kurset',
    startAgain: 'Se kurset fra start',
    courseCompleted: 'Du har fullført kurset.',
    progress: (done: number, total: number) => `${done} av ${total} leksjoner fullført`,
    progressLabel: 'Fremdrift i kurset',
    signInToSave: 'Logg inn for å lagre fremdriften din',
    markCompleted: 'Merk som fullført',
    lessonCompleted: 'Fullført',
    undoCompleted: 'Angre',
    completedMark: 'fullført',
    saveFailed: 'Fremdriften ble ikke lagret. Prøv igjen.',
    question: 'Spørsmål',
    questionOf: (number: number, total: number) => `Spørsmål ${number} av ${total}`,
    chooseOne: 'Velg ett svar',
    chooseAll: 'Velg alle som stemmer',
    answer: 'Svar',
    checking: 'Sjekker …',
    tryAgain: 'Prøv igjen',
    verdict: { correct: 'Riktig', partly: 'Nesten', wrong: 'Ikke riktig' },
    verdictSaid: {
      correct: 'Riktig svar.',
      partly: 'Nesten: du fant noen av de riktige, men ikke alle.',
      wrong: 'Ikke riktig.',
    },
    marked: {
      correct: 'Riktig',
      wrong: 'Feil',
      missed: 'Riktig svar',
    },
    explanation: 'Forklaring',
    answerFailed: 'Svaret kom ikke fram. Prøv igjen.',
    answerUnavailable: 'Dette spørsmålet kan ikke besvares nå. Last siden på nytt.',
    enlargeImage: 'Forstørr bildet',
    closeImage: 'Lukk',
    openOriginal: 'Åpne bildet i ny fane',
    actualSize: 'Faktisk størrelse',
    fitToScreen: 'Tilpass skjermen',
    test: 'Test',
    testFacts: (passMark: number, maxAttempts: number | null) =>
      [
        `Bestått ved ${passMark} % riktige`,
        maxAttempts ? (maxAttempts === 1 ? 'ett forsøk' : `${maxAttempts} forsøk`) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    answered: (count: number, total: number) => `${count} av ${total} besvart`,
    handIn: 'Lever testen',
    handingIn: 'Retter …',
    unanswered: 'Spørsmål du ikke svarer på, teller som feil.',
    passed: 'Bestått',
    notPassed: 'Ikke bestått',
    score: (score: number) => `${score} % riktige`,
    passedSaid: (score: number) => `Du bestod med ${score} % riktige. Leksjonen er fullført.`,
    failedSaid: (score: number, passMark: number) =>
      `Du fikk ${score} % riktige. Du trenger ${passMark} % for å bestå.`,
    attemptsLeft: (left: number) =>
      left === 1 ? 'Du har ett forsøk igjen.' : `Du har ${left} forsøk igjen.`,
    noAttemptsLeft: 'Du har brukt alle forsøkene. Her er de riktige svarene.',
    answersAfterPassing: 'De riktige svarene vises når du har bestått.',
    retake: 'Ta testen på nytt',
    signInToTest: 'Logg inn for å ta testen',
    testPreview: 'Forhåndsvisning: testen rettes, men ingenting lagres.',
    handInFailed: 'Testen kom ikke fram. Prøv igjen.',
    testUnavailable: 'Testen kan ikke leveres nå. Last siden på nytt.',
  },
  en: {
    contents: 'Contents',
    start: 'Start the course',
    previous: 'Previous',
    next: 'Next',
    backToCourse: 'Back to the course',
    finished: 'You are at the end of the course.',
    enrolledOnly: 'The lessons of this course are for enrolled participants.',
    lessonNav: 'Lessons',
    breadcrumbs: 'Breadcrumbs',
    lesson: (number: number, total: number) => `Lesson ${number} of ${total}`,
    lessons: (count: number) => (count === 1 ? '1 lesson' : `${count} lessons`),
    hours: 'h',
    continue: 'Continue the course',
    startAgain: 'Go through the course again',
    courseCompleted: 'You have completed the course.',
    progress: (done: number, total: number) => `${done} of ${total} lessons completed`,
    progressLabel: 'Course progress',
    signInToSave: 'Log in to save your progress',
    markCompleted: 'Mark as completed',
    lessonCompleted: 'Completed',
    undoCompleted: 'Undo',
    completedMark: 'completed',
    saveFailed: 'Your progress was not saved. Try again.',
    question: 'Question',
    questionOf: (number: number, total: number) => `Question ${number} of ${total}`,
    chooseOne: 'Choose one answer',
    chooseAll: 'Choose all that fit',
    answer: 'Answer',
    checking: 'Checking …',
    tryAgain: 'Try again',
    verdict: { correct: 'Correct', partly: 'Almost', wrong: 'Not quite' },
    verdictSaid: {
      correct: 'Correct answer.',
      partly: 'Almost: you found some of the right ones, but not all.',
      wrong: 'Not correct.',
    },
    marked: {
      correct: 'Right',
      wrong: 'Wrong',
      missed: 'The right answer',
    },
    explanation: 'Explanation',
    answerFailed: 'Your answer did not get through. Try again.',
    answerUnavailable: 'This question cannot be answered now. Reload the page.',
    enlargeImage: 'Enlarge the picture',
    closeImage: 'Close',
    openOriginal: 'Open the picture in a new tab',
    actualSize: 'Actual size',
    fitToScreen: 'Fit to screen',
    test: 'Test',
    testFacts: (passMark: number, maxAttempts: number | null) =>
      [
        `Passed with ${passMark} % right`,
        maxAttempts ? (maxAttempts === 1 ? 'one attempt' : `${maxAttempts} attempts`) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    answered: (count: number, total: number) => `${count} of ${total} answered`,
    handIn: 'Hand in the test',
    handingIn: 'Grading …',
    unanswered: 'Questions you leave out count as wrong.',
    passed: 'Passed',
    notPassed: 'Not passed',
    score: (score: number) => `${score} % right`,
    passedSaid: (score: number) => `You passed with ${score} % right. The lesson is completed.`,
    failedSaid: (score: number, passMark: number) =>
      `You got ${score} % right. You need ${passMark} % to pass.`,
    attemptsLeft: (left: number) =>
      left === 1 ? 'You have one attempt left.' : `You have ${left} attempts left.`,
    noAttemptsLeft: 'You have used all your attempts. Here are the right answers.',
    answersAfterPassing: 'The right answers are shown once you have passed.',
    retake: 'Take the test again',
    signInToTest: 'Log in to take the test',
    testPreview: 'Preview: the test is graded, and nothing is stored.',
    handInFailed: 'The test did not get through. Try again.',
    testUnavailable: 'The test cannot be handed in now. Reload the page.',
  },
};

export type CourseLabels = (typeof labels)['en'];

export const courseLabels = (locale: string): CourseLabels =>
  locale === 'no' ? labels.no : labels.en;

/** "45 min", "1 t", "1 t 30 min" ("1 h 30 min" in English). */
export function formatDuration(minutes: number, locale: string): string {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  const h = `${hours} ${courseLabels(locale).hours}`;
  return rest === 0 ? h : `${h} ${rest} min`;
}
