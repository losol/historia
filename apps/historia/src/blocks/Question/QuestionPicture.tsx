'use client';

import { useState } from 'react';
import { Dialog } from '@eventuras/ratio-ui/layout/Dialog';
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
 * scrollable, with a link to the file itself. The description is the block's
 * own, never the media title, which may name the answer.
 */
export function QuestionPicture({ media, alt }: Readonly<QuestionPictureBlock>) {
  const place = useLessonPlace();
  const t = courseLabels(place?.locale ?? 'en');
  const image = pictureOf(media, alt);
  const [open, setOpen] = useState(false);

  if (!image) return null;
  return (
    <figure className={styles.figure}>
      <button
        type="button"
        className={styles.figureButton}
        onClick={() => setOpen(true)}
        aria-label={image.alt ? `${t.enlargeImage}: ${image.alt}` : t.enlargeImage}
      >
        <Image
          src={image.url}
          alt={image.alt}
          wrapperClassName="w-full"
          imgClassName={styles.figureImage}
          rendererProps={{
            width: image.width,
            height: image.height,
            sizes: '(max-width: 768px) 100vw, 720px',
          }}
        />
        <span className={styles.zoomHint} aria-hidden="true">
          <svg viewBox="0 0 20 20" className={styles.zoomIcon} aria-hidden="true">
            <circle
              cx="8.5"
              cy="8.5"
              r="5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path
              d="M12.5 12.5l4.5 4.5M8.5 6v5M6 8.5h5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          {t.enlargeImage}
        </span>
      </button>

      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        size="xl"
        labels={{ close: t.closeImage }}
      >
        <Dialog.Header>
          <Dialog.Heading>{image.alt || t.enlargeImage}</Dialog.Heading>
        </Dialog.Header>
        <Dialog.Content>
          <div className={styles.zoomed}>
            {/* The file as it is, at its own size: an ECG's grid needs every pixel. */}
            {/* biome-ignore lint/performance/noImgElement: the original file, unscaled, inside a scroller */}
            <img src={image.url} alt={image.alt} width={image.width} height={image.height} />
          </div>
          <p className={styles.original}>
            <a href={image.url} target="_blank" rel="noopener noreferrer">
              {t.openOriginal}
            </a>
          </p>
        </Dialog.Content>
      </Dialog>
    </figure>
  );
}
