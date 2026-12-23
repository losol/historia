import type { CollectionConfig } from 'payload';
import { admins } from '@/access/admins';
import { siteEditors } from '@/access/siteRoleAccess';
import { accessOR } from '@/access/utils/accessOR';
import { Content } from '@/blocks/Content/config';
import { Image } from '@/blocks/Image/config';
import { Question } from '@/blocks/Question/config';
import { config } from '@/fields/config';
import { image } from '@/fields/image';
import { lead } from '@/fields/lead';
import { publishedAt } from '@/fields/publishedAt';
import resourceId from '@/fields/resourceId';
import { seoTab } from '@/fields/seo';
import { slugField } from '@/fields/slug';
import { storyField } from '@/fields/story';
import { title } from '@/fields/title';
import { deleteProgressOfLesson } from '@/hooks/deleteLearningRecords';
import type { Lesson } from '@/payload-types';
import { lessonPreviewUrl } from './previewUrl';
import { qtiExport } from './qtiExport';

/**
 * One lesson. The content is the `story`; a video is a lesson whose story holds
 * a video block. A lesson does not point at a course: a course's `syllabus`
 * places it in a section and orders it, so the same lesson can be used in more
 * than one course. The slug is not unique, here as on the other content: two
 * lessons on a website can share one. The course route has to find a lesson
 * through the course in the URL, among the lessons of its syllabus.
 *
 * Lessons are not readable through the API by visitors. Who may read a lesson
 * is the course's decision (`access` on the course), and a lesson can be in
 * several courses, so the course route is the one door: it checks the course
 * and then reads the lesson itself (`c/[collection]/[slug]/[lesson]`, through
 * lib/courses/queries). The website's admins and editors read them in the admin
 * and the API, as they write them; a member of the website does not, since a
 * lesson holds the answers to its questions.
 *
 * `courses` ("Used in") is right in the admin, which lists the courses with a
 * query of its own. Read through the API, the join repeats a course once for
 * every section of its syllabus (Payload 3.92, Postgres): to find the courses of
 * a lesson in code, query courses where `syllabus.items.value` is the lesson.
 */
export const Lessons: CollectionConfig = {
  slug: 'lessons',
  access: {
    create: accessOR(admins, siteEditors),
    // Not `authenticatedOrPublished`, and not every signed-in user either: a
    // lesson holds the answer key to its questions, so only those who write
    // lessons on the website read them here. See above.
    read: accessOR(admins, siteEditors),
    readVersions: admins,
    update: accessOR(admins, siteEditors),
    delete: admins,
  },
  admin: {
    defaultColumns: ['title', 'durationMinutes', 'updatedAt'],
    group: 'Courses',
    // Under the oldest course that holds the lesson; none when it is in no course.
    livePreview: {
      url: ({ data, req }) => lessonPreviewUrl(data, req),
    },
    preview: (data, { req }) => lessonPreviewUrl(data, req),
    useAsTitle: 'title',
  },
  // The lesson's questions as a QTI package, for those who may read it here.
  endpoints: [qtiExport],
  hooks: {
    beforeDelete: [deleteProgressOfLesson()],
  },
  fields: [
    {
      // A link to the lesson's questions as QTI (`./qtiExport`).
      name: 'exportQuestions',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/ExportLink#QtiExportLink' },
      },
    },
    {
      name: 'durationMinutes',
      type: 'number',
      min: 0,
      admin: {
        position: 'sidebar',
        step: 1,
        description: 'About how long the lesson takes, in minutes.',
      },
    },
    {
      // ADR 0012, step 3: a test is a lesson with a pass mark.
      name: 'completion',
      type: 'select',
      required: true,
      defaultValue: 'viewed',
      // On publishing; a draft may be a test before its questions are written.
      validate: (value: unknown, { data }: { data: Partial<Lesson> }) =>
        value !== 'passed' || data?.story?.some((block) => block.blockType === 'question')
          ? true
          : 'A test needs at least one question block in the story.',
      options: [
        { label: 'The reader marks it completed', value: 'viewed' },
        { label: 'A test: completed when passed', value: 'passed' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'A test is graded as a whole when the reader hands it in. Its questions are the question blocks in the story.',
      },
    },
    {
      name: 'passMark',
      label: 'Pass mark (%)',
      type: 'number',
      min: 1,
      max: 100,
      defaultValue: 80,
      admin: {
        position: 'sidebar',
        step: 1,
        condition: (data) => data?.completion === 'passed',
        description: 'The share of questions that must be answered right to pass.',
      },
    },
    {
      name: 'maxAttempts',
      label: 'Attempts',
      type: 'number',
      min: 1,
      admin: {
        position: 'sidebar',
        step: 1,
        condition: (data) => data?.completion === 'passed',
        description:
          'How many times a reader may hand it in. Empty: as many as they need. The right answers are shown once they pass or have no attempts left.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [title, lead, image, storyField([Content, Image, Question])],
        },
        {
          label: 'Used in',
          description:
            'The courses this lesson is part of. A change here shows in every one of them.',
          fields: [
            {
              name: 'courses',
              label: 'Courses',
              type: 'join',
              collection: 'courses',
              on: 'syllabus.items',
              admin: {
                allowCreate: false,
                defaultColumns: ['title', '_status', 'updatedAt'],
              },
            },
          ],
        },
        {
          label: 'Meta',
          fields: [publishedAt, ...slugField(), resourceId, config],
        },
        seoTab(),
      ],
    },
  ],
  versions: {
    drafts: {
      autosave: {
        interval: 1000,
      },
    },
  },
};
