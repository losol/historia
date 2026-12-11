import {
  BlocksFeature,
  InlineToolbarFeature,
  lexicalEditor,
  OrderedListFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical';
import type { ArrayFieldValidation, Block } from 'payload';
import { QuestionPicture } from './picture';

type AlternativeRow = { correct?: boolean | null };

/**
 * The alternatives need two to choose between, and as many right ones as the
 * kind of question allows: one for "choose one", at least one for "choose all
 * that fit". Checked here rather than with `minRows`, as one message is clearer
 * than two.
 */
export const validateAlternatives: ArrayFieldValidation = (value, { siblingData }) => {
  const rows = (Array.isArray(value) ? value : []) as AlternativeRow[];
  if (rows.length < 2) return 'Give at least two alternatives.';

  const right = rows.filter((row) => row?.correct).length;
  const multiple = (siblingData as { choice?: string } | undefined)?.choice === 'multiple';
  if (right === 0) return 'Mark the right alternative.';
  if (!multiple && right > 1) {
    return 'Only one alternative can be right when the reader chooses one. Choose "All that fit" to allow more.';
  }
  return true;
};

/**
 * A question in a lesson, as a knowledge check: the question, the alternatives,
 * which of them are right, and what to say once the reader has answered. The
 * page shows the question and the alternatives; which are right, the feedback
 * and the explanation stay on the server until the reader answers
 * (`lib/courses/answers.ts`).
 */
export const Question: Block = {
  slug: 'question',
  interfaceName: 'QuestionBlock',
  labels: { singular: 'Question', plural: 'Questions' },
  fields: [
    {
      name: 'question',
      type: 'textarea',
      localized: true,
      required: true,
    },
    {
      name: 'body',
      type: 'richText',
      localized: true,
      label: 'Case or details',
      admin: {
        description:
          'Optional: what the reader needs before the question, such as a case, with lists, links and pictures (an ECG, an X-ray) the reader can open larger. Shown above the question.',
      },
      editor: lexicalEditor({
        features: ({ rootFeatures }) => [
          ...rootFeatures,
          UnorderedListFeature(),
          OrderedListFeature(),
          InlineToolbarFeature(),
          BlocksFeature({ blocks: [QuestionPicture] }),
        ],
      }),
    },
    {
      name: 'choice',
      type: 'radio',
      defaultValue: 'single',
      options: [
        { label: 'One answer', value: 'single' },
        { label: 'All that fit', value: 'multiple' },
      ],
      admin: {
        layout: 'horizontal',
        description:
          'Whether the reader chooses one alternative, or every alternative that is right.',
      },
    },
    {
      name: 'alternatives',
      type: 'array',
      required: true,
      maxRows: 8,
      validate: validateAlternatives,
      labels: { singular: 'Alternative', plural: 'Alternatives' },
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'text',
              type: 'text',
              localized: true,
              required: true,
              admin: { width: '80%' },
            },
            {
              name: 'correct',
              type: 'checkbox',
              label: 'Right',
              defaultValue: false,
              admin: { width: '20%', style: { alignSelf: 'flex-end' } },
            },
          ],
        },
        {
          name: 'feedback',
          type: 'textarea',
          localized: true,
          admin: {
            description:
              'Optional. Shown under this alternative after answering, when the reader chose it or it was a right one they missed.',
            rows: 2,
          },
        },
      ],
    },
    {
      name: 'explanation',
      type: 'richText',
      localized: true,
      admin: {
        description: 'Shown to everyone after answering, right or not.',
      },
    },
  ],
};
