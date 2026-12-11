import { Logger } from '@eventuras/logger';
import { readProgress } from '@/lib/courses/readerProgress';

const logger = Logger.create({
  namespace: 'historia:course-progress',
  context: { module: 'CourseProgressRoute' },
});

/**
 * The reader's progress in a course, for the course and lesson pages, which
 * are built ahead and the same for everyone. `?course={resourceId}&locale=no`.
 * The answer is the logged-in reader's own, so it is never cached.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  try {
    const progress = await readProgress(params.get('course'), params.get('locale'));
    return Response.json(progress, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.error({ error, course: params.get('course') }, 'Could not read course progress');
    return Response.json(
      { error: 'Could not read progress' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
