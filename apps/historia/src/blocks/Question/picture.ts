import type { Block } from 'payload';

/**
 * A picture in a question's case: an ECG, an X-ray, a photo. Its own block
 * rather than the image block, for the description: the image block takes its
 * alt text from the media title, which is public and may name the answer.
 * Stored in the case's rich text, so it needs no tables of its own.
 */
export const QuestionPicture: Block = {
  slug: 'questionPicture',
  interfaceName: 'QuestionPictureBlock',
  labels: { singular: 'Picture', plural: 'Pictures' },
  fields: [
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: {
        description:
          'The reader can open it larger. The file name and the media title are public, so do not name the answer there.',
      },
    },
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Description',
      admin: {
        description:
          'What the picture shows, for those who cannot see it, without giving the answer away: "12-lead ECG", not the diagnosis.',
      },
    },
  ],
};
