import type { CollectionConfig } from 'payload';
import { admins } from '@/access/admins';

/**
 * A lesson someone has completed (ADR 0012, step 2). One per user and lesson,
 * whichever course it was completed in: a lesson used in two courses is done in
 * both. `course` records where it happened, nothing more.
 *
 * Access as on enrollments: the website's admins through the API, the person
 * themself through the course pages only.
 */
export const Progress: CollectionConfig = {
  slug: 'progress',
  labels: { singular: 'Progress', plural: 'Progress' },
  access: {
    create: admins,
    read: admins,
    update: admins,
    delete: admins,
  },
  admin: {
    group: 'Courses',
    defaultColumns: ['user', 'lesson', 'course', 'completedAt'],
    description: 'The lessons each person has completed.',
  },
  indexes: [{ fields: ['user', 'lesson'], unique: true }],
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
      admin: { description: 'The course it was completed in.' },
    },
    {
      name: 'completedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
};
