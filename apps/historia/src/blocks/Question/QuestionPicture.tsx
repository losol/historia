'use client';

import { Image } from '@eventuras/ratio-ui-next/Image';
import { useLessonPlace } from '@/components/Course/LessonContext';
import { courseLabels } from '@/lib/courses/labels';
import type { Media, QuestionPictureBlock } from '@/payload-types';
import styles from './Question.module.css';

type Picture = { url: string; width: number; height: number; alt: string };

function pictureOf(
  media: QuestionPictureBlock['media'],
  alt: string | null | undefined,
): Picture | null {
  if (!media || typeof media !== 'object') return null;
  const { url, width, height } = media as Media;
  if (!url) return null;
  return { url, width: width || 1600, height: height || 900, alt: alt?.trim() ?? '' };
}

/**
 * A picture in a question's case, as an ECG or an X-ray. It is often too fine
 * to read in the column, so pressing it opens it as large as the screen allows,
 * with a toggle to its actual size and a link to the file itself (ratio-ui's
 * expandable `Image`). It stands on a light surface, so a transparent strip
 * stays readable in a dark theme. The description is the block's own, never
 * the media title, which may name the answer.
 */
export function QuestionPicture({ media, alt }: Readonly<QuestionPictureBlock>) {
  const place = useLessonPlace();
  const t = courseLabels(place?.locale ?? 'en');
  const image = pictureOf(media, alt);

  if (!image) return null;
  return (
    <figure className={styles.figure}>
      <Image
        src={image.url}
        alt={image.alt}
        width={image.width}
        height={image.height}
        imgClassName={styles.figureImage}
        surface="light"
        expandable
        labels={{
          expand: t.enlargeImage,
          close: t.closeImage,
          openOriginal: t.openOriginal,
          actualSize: t.actualSize,
          fitToScreen: t.fitToScreen,
        }}
        rendererProps={{ sizes: '(max-width: 768px) 100vw, 720px' }}
      />
    </figure>
  );
}
