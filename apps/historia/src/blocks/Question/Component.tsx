import RichText from '@/components/RichText';
import { questionView } from '@/lib/courses/questions';
import type { QuestionBlock as QuestionBlockProps } from '@/payload-types';
import { QuestionCard } from './QuestionCard';

/**
 * A question in a lesson. The block holds the answer key; only the question and
 * the alternatives cross to the browser, and the answer is graded on the server.
 */
export function QuestionBlock(props: QuestionBlockProps & { locale: string }) {
  const view = questionView(props);
  if (!view) return null;
  // The case is part of the question, so it is on the page from the start;
  // rendered here, it keeps the site's own rich text and its image blocks.
  const body = props.body ? <RichText data={props.body} /> : null;
  return <QuestionCard view={view} locale={props.locale} body={body} />;
}
