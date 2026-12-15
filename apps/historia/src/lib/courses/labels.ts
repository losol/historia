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
