---
'@eventuras/historia': patch
---

Courses follow three standards, written down in ADR 0012: WCAG, QTI 3.0 for questions and xAPI for learning records. A lesson's questions can be downloaded as a QTI 3.0 package (`/api/lessons/:id/qti`), with the right answers, feedback and explanations, for another learning platform. A course's enrolments and completed lessons can be downloaded as xAPI statements (`/api/courses/:id/xapi`), naming each reader by user id only. Both are linked from the sidebar in the admin. The questions go to people with a role on the website, as lessons do through the API; the records to the website's admins only.

Lessons are now readable through the API by the website's admins and editors only. A member of the website could read them, and so the answers to their questions; the course pages read lessons themselves and are not affected.
