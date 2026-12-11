import { questionView } from '@/lib/courses/questions';
import type { QuestionBlock as QuestionBlockProps } from '@/payload-types';
import { QuestionCard } from './QuestionCard';

/**
 * A question in a lesson. The block holds the answer key; only the question and
 * the alternatives cross to the browser, and the answer is graded on the server.
 */
export function QuestionBlock(props: QuestionBlockProps & { locale: string }) {
  const view = questionView(props);
  return view ? <QuestionCard view={view} locale={props.locale} /> : null;
}
