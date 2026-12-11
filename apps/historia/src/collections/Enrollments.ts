import type { CollectionConfig } from 'payload';
import { admins } from '@/access/admins';

/**
 * A person taking a course (ADR 0012, step 2). One per user and course.
 *
 * It is personal data about a named professional, so only the website's admins
 * may read it through the API. The person reads and writes their own through
 * the course pages (`app/actions/courseProgress.ts`), which act for the user
 * who is logged in and never for anyone else.
 */
export const Enrollments: CollectionConfig = {
  slug: 'enrollments',
  access: {
    create: admins,
    read: admins,
    update: admins,
    delete: admins,
  },
  admin: {
    group: 'Courses',
    defaultColumns: ['user', 'course', 'source', 'enrolledAt', 'completedAt'],
    description: 'Who takes which course. Made when someone starts a course on the site.',
  },
  indexes: [{ fields: ['user', 'course'], unique: true }],
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'course',
      type: 'relationship',
      relationTo: 'courses',
      required: true,
      index: true,
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'self',
      options: [
        { label: 'Started it themselves', value: 'self' },
        { label: 'Eventuras registration', value: 'eventuras' },
        { label: 'Order', value: 'order' },
        { label: 'Added by an admin', value: 'manual' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'enrolledAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'completedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'When the last lesson of the course was completed.',
      },
    },
  ],
};
