# ADR 0012 — Courses and Lessons: an LMS in Historia

## Status

Accepted for the data model: the two collections are registered in the Payload
config, with the migration `20261115_202548_courses_and_lessons`. They are in
the admin and the API, and on the site under `/{locale}/c/kurs` (see "1. Open
courses"). Enrolment and progress are registered too, with the migration
`20261209_222613_course_progress` (see "2. Members and progress"). The
standards courses follow are decided, and questions and learning records can be
exported in two of them, QTI and xAPI (see "Standards"). Everything after "The
road from here" is a plan, not a decision, except what a step records as done.

## Context

Doctors are to make courses in Historia, small ones and large ones, and
colleagues are to take them at their own pace. The authors are clinicians, not
editors: they write a course between other things, and whatever takes more than
one screen to explain will not be used.

What is already here:

- Content collections with a shared shape (title, lead, image, `story` blocks,
  drafts with autosave), and an editor the organisation already knows.
- Members: people can log in without getting the admin (#223), and a login
  comes back to the page it started from.
- Eventuras, where events of type `onlineCourse` take registrations, and
  `externalEvent`, which ties a document here to an event there by uuid.
- Commerce: products, orders and Vipps.

What was not here: enrolment, progress, tests and certificates. When this was
written there was no frontend for courses either; step 1 below added it, and
step 2 enrolment and progress for open courses.

## Principles

1. **A course is one document.** The smallest course is a title and a story,
   published with one button.
2. **A course grows; it does not change kind.** A small course becomes a large
   one by adding lessons, not by starting over in another tool.
3. **The author stays on the course.** Lessons are made from the course page,
   not by travelling to another list and back.
4. **One editor.** A lesson is edited like an article. A new kind of content is
   a new block in that editor, not a new kind of document.
5. **The course is the door.** Who may read a lesson is the course's decision,
   and readers reach lessons through the course.

## Decision: the model

### `courses`

| Field                                            | What it is                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `title`, `lead`, `image`                         | As on other content.                                                   |
| `story`                                          | The course itself in a small course; the front page of a larger one.   |
| `syllabus`                                       | Sections in order. Empty in a small course.                            |
| `access`                                         | `public` (default) or `enrolled`. Stored now, enforced with enrolment. |
| `durationMinutes`                                | Optional. Empty means the sum of the lessons.                          |
| `contributors`, `topics`                         | Instructors and subjects.                                              |
| `externalEvent`                                  | The Eventuras `onlineCourse` event, by uuid.                           |
| slug, `publishedAt`, `resourceId`, `config`, SEO | As on other content.                                                   |

### `syllabus` (an array on the course)

| Field   | What it is                                                                                                |
| ------- | --------------------------------------------------------------------------------------------------------- |
| `title` | Optional. One section without a title is a course without parts.                                          |
| `items` | The steps of the section, in order: a polymorphic `hasMany` relationship. Today it allows `lessons` only. |

### `lessons`

| Field                                            | What it is                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------- |
| `title`, `lead`, `image`, `story`                | As on other content. A video is a lesson with a video block in its story. |
| `durationMinutes`                                | About how long it takes.                                                  |
| `courses`                                        | A join: the courses whose syllabus holds this lesson. Read-only.          |
| slug, `publishedAt`, `resourceId`, `config`, SEO | As on other content.                                                      |

### Why it is shaped this way

- **A lesson does not point at a course.** The syllabus says which lessons a
  course has, so the same lesson can be used in several courses. The `courses`
  join shows an author where a lesson is used before they change it.
- **The syllabus is an array, not blocks.** There is one kind of section, and a
  join field follows a relationship through an array but not through blocks:
  with blocks, the join on lessons made every query on lessons fail in the
  Drizzle adapter (Payload 3.92). An array also has no `blockName`, which showed
  as a second, unexplained "Untitled" beside the section's own title.
- **`items` is polymorphic from the start.** Another kind of step is another
  slug in `relationTo`. Making a single-collection relationship polymorphic
  after the first migration is a data conversion; having it so from the start
  costs nothing.
- **Lessons are closed in the API to all but those who write them**, the
  website's admins and editors. It was `read: authenticated` at first, which the
  multi-tenant plugin narrows to people with a role on the website; once lessons
  held the answers to their questions (step 3), a member of the website could
  read them there, so it is now the same rule as for writing. A
  lesson can be in a public course and an enrolled one, so no rule on the lesson
  itself can say who may read it. The course route checks the course and then
  reads the lesson with the Local API. Opening this later is easy; closing it
  after people have built on it is not.

### Verified in the running admin

With the collections registered locally (SQLite, not committed):

- A small course is one document: title, lead, a Content block, Publish.
- In a larger course, "Add Section", then the **+** beside Steps opens a lesson
  in a drawer. Three lessons were made without leaving the course, and they
  land in the section in order.
- A lesson's "Used in" tab lists the course and its status.
- A visitor on the site's own domain gets published courses from the API, with
  the lessons as ids only, and 403 from `/api/lessons`.

### Verified on Postgres

With the migration applied to an empty Postgres database, through the API:

- Sections and the lessons in them keep their order, also after the sections
  are swapped and the lessons of one are reversed.
- A lesson in two courses is in both; the section title is per locale and the
  lessons are the same in every locale.
- A visitor gets published courses only, with the lessons as ids, and 403 from
  `/api/lessons`. So does a signed-in user without a role, who gets 403 from
  `/api/courses` as well, as from the other content.
- A lesson of one website cannot be put in a course of another: the syllabus
  refuses it, for a system admin too.
- A course cannot be published with the same lesson in its syllabus twice.
- In the admin: a course with a section, a lesson made from the **+** in a
  drawer, published.

## What is not easy yet

Found in those runs, and the first things to fix:

1. **Publishing a course does not publish its lessons.** Each lesson is its own
   draft, so a course with ten lessons takes eleven publishes, and a published
   course can point at lessons no reader can see. Proposed: publishing a course
   also publishes the lessons in its syllabus that have never been published,
   and the course page shows which lessons have unpublished changes with one
   button to publish them. Changes to an already published lesson are not
   pushed out silently, since the lesson may be in someone else's course.
2. **A section's row reads "Section 01".** A row label that shows the title and
   the number of lessons needs a small client component.
3. **There is no video block.** It is the first block doctors will ask for.
4. ~~**No preview.**~~ Done with the routes: courses preview as other content
   does, and a lesson previews under the oldest course whose syllabus holds it.
   A lesson in no course has no page, and so no preview.
5. **Authors need the `editor` role**, which opens all content on the website.
   Whether courses want a narrower role is an open question below.
6. **"Used in" is right in the admin only.** Read through the API, the `courses`
   join on a lesson repeats a course once for every section of its syllabus
   (Payload 3.92, Postgres), and its count is wrong with it. The admin lists the
   courses with a query of its own and shows each once. Code that needs the
   courses of a lesson queries courses where `syllabus.items.value` is the
   lesson.
7. **Deleting a lesson takes it out of every course, without a word.** The
   syllabus of a published course loses the step, and so do the course's stored
   versions. Only admins can delete, but nothing warns them.
8. **A lesson in a published course can be unpublished.** The course route
   leaves out the steps a reader cannot see, as for lessons never published:
   they are not in the syllabus, not in previous and next, and their URL is a
   404. A section left empty is left out.
9. **Slugs are not unique.** Two lessons on a website can have the same slug, as
   two articles can. The lesson's URL carries its `resourceId`, as the other
   content does, and the route finds it by that among the lessons of the course
   in the URL. A wrong or old slug redirects to the right one.

## Standards

Courses follow a standard where it costs little now and would cost a migration
later. Three are decided; the rest wait until something needs them.

### Accessibility: WCAG, by law

The Norwegian regulation on universal design of ICT requires WCAG 2.1 AA of the
course pages as of the rest of the site, and the aim is 2.2. Questions and tests
are where it most often fails: where focus goes after an answer, time limits,
colour as the only signal, and what a screen reader hears. The question block
was built to it (step 3), and tests must be too: no time limit without a way to
extend it, and a verdict that is announced.

### Questions: QTI 3.0

Historia does not run QTI (1EdTech's Question and Test Interoperability), but a
question here must be one QTI can express, so questions can leave Historia and,
one day, arrive. How the question block maps:

| Historia                      | QTI 3.0                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| A `question` block            | A `qti-assessment-item` with one `qti-choice-interaction`                                                     |
| "One answer" / "All that fit" | `max-choices` 1 / 0; a response of cardinality `single` / `multiple`, base type `identifier`                  |
| The question line             | `qti-prompt`                                                                                                  |
| The case                      | XHTML in `qti-item-body` before the interaction; a `questionPicture` is an `img` with its own description     |
| The alternatives, and "Right" | `qti-simple-choice`; the right ones are the `qti-correct-response`                                            |
| An alternative's feedback     | `qti-feedback-inline`, shown on the alternatives chosen and on the right ones                                 |
| The explanation               | `qti-modal-feedback`, shown after any answer                                                                  |
| The score                     | 1 for an answer that matches exactly, otherwise 0, as `match_correct` scores. "Partly" is feedback, not score |
| A lesson's questions          | A `qti-assessment-test`, one section in the lesson's order, `SCORE` as the sum                                |

New kinds of question take QTI's interactions and names (order, match, text
entry), not kinds of Historia's own. Tests score each question as its QTI item
does, all or nothing, unless partial credit is decided later, with a QTI
`qti-mapping`.

Done: `GET /api/lessons/:id/qti?locale=no` (`&draft=true` for the draft) gives
the lesson's questions as a QTI 3.0 package, a zip with the manifest, the test
and one item per question (`lib/courses/qti`, `collections/Lessons/qtiExport`).
It holds the answer key, so the lesson is read with the collection's own access,
which keeps it to the website's admins and editors. The lesson's sidebar in the
admin links to it. Identifiers are Payload's ids with a prefix (`Q_`, `C_`,
`F_`, `T_`), and pictures are linked, not packed. A question that cannot be
graded yet (a draft without a right alternative) is left out. The files are
well-formed XML and follow QTI 3.0's reference items; they have not been
validated against 1EdTech's schemas or imported into another platform yet.

### Learning records: xAPI

Enrolments, completed lessons and, with tests, answers are shaped as xAPI
statements (xAPI 2.0, IEEE 9274.1.1), so a learning record store (LRS) or a
member's own copy can take them without Historia changing its model:

- **The reader is an account on the website**: `account.homePage` is its origin
  and `account.name` the user's id. Never an e-mail address or a name.
- **Activities are named by `resourceId`**, under the website's origin and
  independent of slugs and of the course a lesson is read in:
  `/xapi/courses/{resourceId}`, `/xapi/lessons/{resourceId}` and
  `/xapi/lessons/{resourceId}/questions/{blockId}`, typed with ADL's `course`,
  `lesson` and `cmi.interaction`.
- **Verbs from ADL's registry:** `registered` (an enrolment), `completed` (a
  lesson, a course), `answered` (a question), and `passed` or `failed` (a test).
- **An enrolment's id is the statements' `registration`**: one person taking one
  course.
- **Statement ids are UUID version 5** from the row, the verb and, for a
  completion, its date, so the same record gives the same statement and an LRS
  can drop repeats.
- **A question is a `choice` interaction** whose `correctResponsesPattern` and
  `response` are the alternatives' ids joined with `[,]`, scored as its QTI item
  scores. QTI and xAPI agree on what a right answer is and what it is worth.

Done: `GET /api/courses/:id/xapi?locale=no` gives the course's records as
statements, oldest first (`lib/courses/xapi`, `collections/Courses/xapiExport`).
A lesson the reader completed in another course that
shares it is done here too, as progress is per lesson; it comes with the course
it was done in as its parent, and the same statement id as in that course's
export. They are personal data, so they are read with the access of
`enrollments`, `progress` and `attempts`, which keeps them to the website's admins. The course's sidebar in
the admin links to it. It is a snapshot of the records as they are: an undone
lesson is not there, and nothing says it was once done. Sending statements as
things happen, with a voiding statement for an undo, waits for a record store.

Each test handed in (step 3) is in the export too: `answered` for each of its
questions, with the alternatives chosen and whether they were right, and
`passed` or `failed` for the lesson, with the score out of 100, in the course it
was taken in (`attemptStatements`).

### Later, when something needs them

- **Certificates:** Open Badges 3.0 or W3C Verifiable Credentials, so a
  certificate can be checked by machine (step 4, open question 5).
- **Search:** schema.org `Course`, `LearningResource` and `Quiz` in the pages.
- **Courses approved for doctors' training:** if a course is to count towards
  further or specialist training, the requirements of the Norwegian Medical
  Association and the Directorate of Health for tests, pass marks and
  documentation decide the test model. They are not researched here; check them
  before settling tests.
- **Privacy:** stored answers are personal data about named professionals. What
  is stored, for how long and who sees it is decided before tests store anything.

### Not followed

- **SCORM and cmi5:** packages for running a course inside another learning
  platform. Historia is where courses are made and read.
- **LTI 1.3:** for courses embedded in Canvas or Moodle, or tools embedded here.
  Not until someone asks.
- **IMS Common Cartridge and Caliper:** nothing to gain here.

## The road from here

Each step can ship by itself.

### 1. Open courses

The two collections are registered, and in the multi-tenant plugin's
`collections` (without that, publishing fails on "Assigned Tenant").

Done:

- **The routes are under `/c/`, as the other content's.** A course is
  `/no/c/kurs/{slug}--{resourceId}` (`/en/c/courses/…`), and a lesson is below
  it: `/no/c/kurs/{course}--{id}/{lesson}--{id}`. The plan was `courses/[course]`
  with a rewrite from `/no/kurs`, but a top-level `kurs` would hide a page with
  that slug on every website, and a website about courses is likely to have
  one. Under `/c/` the list (`/no/c/kurs`), the sitemap, the redirects between
  the languages' names and the preview come with the collection.
- **The course page** shows the story, then the syllabus: the sections with
  their titles, the lessons numbered through the whole course, with their
  durations. Above the story: the number of lessons, the duration (the
  course's own, or the sum of the lessons') and "Start kurset", to the first
  lesson. A course without a syllabus is its story alone.
- **The lesson page** shows where it is ("Leksjon 2 av 5 · section"), the
  story, and previous and next from the syllabus; after the last lesson, back
  to the course. It is found as described under item 9 above, and read with
  the Local API past access control: only lessons of that course's syllabus,
  on this website, published (or their drafts in a preview).
- **`access: enrolled` closes the lessons now.** The course page and its
  syllabus are public, without links, and a lesson's URL is a 404 for
  everyone but an editor's preview. Serving them publicly until enrolment
  exists would open what the author meant to keep closed.
- **Courses are in the search index**, with the migration
  `20261120_175713_courses_in_search` (a column on `search_rels`). Lessons are
  not, and not in the sitemap either: they are reached through the course.

Left from this step: a video block, which waits for open question 4, and the
publishing help (item 1 above), which waits for open question 1.

### 2. Members and progress

Done for open courses:

- **Two collections, `enrollments` and `progress`**, with the migration
  `20261209_222613_course_progress`. An enrolment is a user and a course, with
  `source` (`self`, `eventuras`, `order`, `manual`), when they enrolled and when
  they completed it. A progress row is a user and a lesson they have completed,
  one per lesson whichever course it was done in, so a lesson done in one course
  is done in every course that uses it; `course` records where it happened.
  Both have a unique index on the pair, and both are on the website's tenant.
- **Only the website's admins read them through the API.** A member reads
  their own with `GET /next/course-progress` and changes it through server
  actions (`app/actions/courseProgress.ts`), both through
  `lib/courses/readerProgress.ts`. It acts for the user who is logged in and
  never for one the browser names, and only on a published course of this
  website whose lessons are open, and a lesson that is in it.
- **The pages stay the same for everyone.** The course page is built ahead,
  so the progress is read from the browser and shown in three places: the
  intro ("Start the course", then "Continue the course" to the first lesson not
  completed, with how many are done), a tick by each completed lesson in the
  syllabus, and "Mark as completed" under a lesson, with "Undo". A visitor gets
  a link to log in that comes back to the page.
- **Opening a lesson enrols a signed-in reader** in the course, with `source:
  self`, but not in an editor's preview.
- **An enrolment's `completedAt` follows the course as it is now:** set when
  every lesson the reader can see in it is completed, cleared when one is not.
  It is brought in line whenever the reader opens the course or a lesson in
  it, and after every change, for every course of theirs on the website that
  holds the lesson. A lesson added to a course after it was completed takes the
  mark away; undo and redo gives a new date. Certificates (step 4) should be
  issued from it when it is set, not read back later as a fixed record.
- **Deleting cleans up.** The relationships are required, so the database cannot
  keep a row whose user, course or lesson is gone: a user takes their
  enrolments, progress and test attempts with them, a course its enrolments
  (progress and attempts keep the lesson, without the course), and a lesson the
  progress and attempts on it.

Not done: a page that lists a member's courses ("My courses"). Scores and
attempts came with tests in step 3, in a collection of their own. A course for
enrolled participants keeps no progress until step 4 opens its lessons.

Progress is shaped so each change can be said as an xAPI statement, and the
course's records can be exported as statements (see "Standards"). Both
collections hold personal data about named professionals: readable by the
person themself and by admins of the website, never by other members.

### 3. Checks and completion

A `question` block for the lesson story: the question, the alternatives, which
are right, and an explanation shown after answering. That is a knowledge check,
and writing one is adding a block.

Done for knowledge checks:

- **The block** (`blocks/Question`), in the lesson story only, with the
  migration `20261211_180037_question_block`. The author writes the question
  as one short line (it names the alternatives for a screen reader), and before
  it, if needed, a case in rich text: lists, links and pictures, such as an ECG
  or an X-ray, that the reader can open as large as the screen allows. A picture
  there is its own block (`questionPicture`) with its own description, as the
  image block takes its alt text from the media title, which is public and may
  name the answer. The author chooses "One answer" or "All that fit", and gives
  two to eight alternatives, each with a "Right" box and optional feedback; the
  explanation is rich text. A video in the case waits for the video block (open
  question 4).
  Publishing checks that there are two alternatives, a right one, and only one
  right one for "One answer". A draft may be half-written; it is not graded.
- **The page holds the case, the question and the alternatives only.** The
  block's component runs on the server, renders the case, and hands the browser
  `questionView`, which leaves out which alternatives are right, the feedback and the explanation.
  Lessons are readable through the API only by the website's admins and
  editors (see above), so that is the only way the block reaches a reader's
  browser.
- **The server grades** (`app/actions/questions.tsx`, through
  `lib/courses/answers.ts`). It reads the lesson the way the page does: through
  the course in the page's URL, on this website, published, or its draft in an
  editor's preview. An answer that does not fit the question (an unknown id,
  two for "One answer") is not graded. The verdict is `correct`, `partly` (some
  of the right ones and nothing wrong, for "All that fit") or `wrong`; the
  answer, the feedback and the explanation, rendered on the server, come with it.
- **Anyone the lesson is open to may answer, and try again until it is
  right;** after a right answer there is nothing to try again, and focus moves
  to the explanation. Nothing is stored: a knowledge check is practice, not a
  record.
- **Checked for leaks** with a visitor, a signed-in user without a role, a
  member of the website, and an admin as control: the page, its RSC payload,
  the JS bundles, the REST API (lessons, their versions, courses at any depth)
  and GraphQL. Only the admin sees the answer key, through the API. The member
  of the website was added later: lessons were readable to them through the API
  until reading was narrowed to admins and editors (see "Why it is shaped this
  way").
- **After answering**, the alternatives show what was right, chosen or missed,
  with the author's feedback, and the explanation follows in a callout. The
  alternatives are a ratio-ui `ChoiceGroup`, and the explanation is a ratio-ui
  `Callout`. A right answer throws a few sparkles, and a wrong one shakes the
  card (ratio-ui `fx`). Under reduced motion only a ring shows, and nothing moves.

Done for tests:

- **A test is a lesson with a pass mark.** `completion` on the lesson is
  `viewed` (the default: the reader marks it) or `passed`, with a pass mark in
  per cent (default 80) and, if wanted, a number of attempts (empty: as many as
  needed). Its questions are the question blocks in its story; publishing a
  test without one is refused. Migration `20261223_131636_lesson_tests`.
- **Handed in as a whole, graded on the server** (`app/actions/tests.tsx`,
  through `lib/courses/testAttempts.ts` and the pure `lib/courses/tests.ts`).
  Inside a test the question blocks gather the reader's choices instead of
  being answered one at a time, and the per-question action refuses a test's
  questions, which would give the answers away. Each question scores as its QTI
  item does, all or nothing, so "almost" counts as wrong, and so does a
  question left out. The score is the share right, in whole per cent; the test
  is passed at the pass mark or above.
- **A signed-in member hands it in.** A visitor sees the questions and a link
  to log in. In an editor's preview it is graded and shown, and nothing is
  stored.
- **Every attempt is kept** in `attempts` (user, lesson, course, score, passed,
  the pass mark at the time, and each question's choices and verdict), not on
  the progress row: a progress row means "completed", and a failed attempt is a
  record too, for the reader and for xAPI. Passing completes the lesson in
  `progress`, as marking does, and brings the reader's enrolments in line, in
  every course that holds the lesson. A test cannot be marked completed by hand
  from the page; an admin can still do it in `progress`. Once passed, it is not
  handed in again.
- **The answers come once they can no longer help:** when the reader has
  passed, or has no attempts left. Before that, each question says only right
  or not right ("almost" reads as not right), with the score and the attempts
  left. Then the alternatives show what was right, with the feedback and the
  explanation, as after a knowledge check. Checked for leaks in the page, its
  RSC payload and the actions' responses.
- **On the page**, the facts under the title say the pass mark and the
  attempts, each question is numbered "Question 2 of 10", and a panel under the
  story hands the test in, then shows the score, a stamp for passed or not, and
  a button to take it again while attempts are left. The syllabus marks a test
  with a "Test" tag.

Not done: a time limit, questions drawn at random from a bank, and an admin
view of a reader's attempts beyond the collection's list.

This replaces the earlier plan of a `quizzes` collection as a step of its own.
A separate collection would give authors a second editor and a second list for
something that is, to them, "a lesson with questions". `items` stays
polymorphic for the day something truly is another kind of document, such as a
bank of questions drawn at random.

A course is complete when every step in its syllabus is.

### 4. Closed courses, Eventuras and certificates

Enforce `access: enrolled`: the course page and syllabus stay public, the
lessons need an enrolment. Enrolments come from an Eventuras registration for
the course's `externalEvent`, or from a paid order here. Completion is reported
back so the certificate can be issued where registrations live.

## Open questions

1. **Publishing together.** Is "publishing a course publishes its unpublished
   lessons" the right rule, or should it always be an explicit button?
2. **Who may author.** The `editor` role, or a narrower one for courses only?
3. **How Historia learns of an Eventuras registration.** Asking Eventuras when a
   member opens a closed course (by the identity both share), or Eventuras
   telling Historia when someone registers.
4. **Where videos live.** Uploaded to the media library, or embedded from a
   video host. It decides what the video block stores.
5. **Certificates.** Issued by Eventuras from a reported completion, or by
   Historia.
6. **A forum.** A discussion attached to a course or a lesson, in its own
   collection. Not a step in the syllabus, and not needed for any step above.

## Consequences

- A doctor can make a small course without learning what a lesson is, and a
  large one without leaving the course page.
- Lessons are reusable, at the cost of one more thing to think about when
  editing a shared lesson; the "Used in" tab is there for that.
- Lessons are not available through the public API or the SDK. Anything that
  wants lesson content goes through the course route, which reads them with
  `lib/courses/queries`.
- Nothing here needs a schema change on courses or lessons when enrolment comes:
  `access` and `externalEvent` are already stored.
