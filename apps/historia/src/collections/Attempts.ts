import type { CollectionConfig } from 'payload';
import { admins } from '@/access/admins';

/**
 * One go at a test: a lesson whose completion is `passed` (ADR 0012, step 3).
 * Every attempt is kept, passed or not, with the score and each answer, so the
 * pass mark can be checked afterwards and each answer said as an xAPI
 * `answered` statement. Passing also completes the lesson, as a row in
 * `progress`, which stays what the course's completion is read from.
 *
 * Access as on progress: the website's admins through the API, the person
 * themself through the course pages only.
 */
export const Attempts: CollectionConfig = {
  slug: 'attempts',
  labels: { singular: 'Test attempt', plural: 'Test attempts' },
  access: {
    create: admins,
    read: admins,
    update: admins,
    delete: admins,
  },
  admin: {
    group: 'Courses',
    defaultColumns: ['user', 'lesson', 'score', 'passed', 'submittedAt'],
    description: 'Each attempt at a test, with its score and answers.',
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'lesson',
      type: 'relationship',
      relationTo: 'lessons',
      required: true,
      index: true,
    },
    {
      name: 'course',
      type: 'relationship',
      relationTo: 'courses',
      admin: { description: 'The course the test was taken in.' },
    },
    {
      name: 'score',
      type: 'number',
      required: true,
      min: 0,
      max: 100,
      admin: { description: 'Per cent of the questions answered right.' },
    },
    {
      name: 'passed',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Whether the score reached the pass mark the test had then.' },
    },
    {
      name: 'passMark',
      type: 'number',
      min: 0,
      max: 100,
      admin: { description: 'The pass mark when the attempt was made, in per cent.' },
    },
    {
      name: 'answers',
      type: 'json',
      admin: {
        description: 'Each question with the alternatives chosen and whether the answer was right.',
      },
    },
    {
      name: 'submittedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
};
