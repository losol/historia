---
'@eventuras/historia': minor
---

Tests in courses. A lesson can be a test: set Completion to "A test: completed when passed", a pass mark in per cent (80 by default) and, if wanted, a number of attempts. Its questions are the question blocks in the story. The reader answers them all and hands the test in; the server grades it, all or nothing per question, and passing completes the lesson and counts towards the course. Every attempt is kept in the new Test attempts collection. Until the reader has passed or has no attempts left, they see only which questions were right, never the answers; then the right answers, the feedback and the explanations are shown. Handing in needs a signed-in member. Tests are marked "Test" in the syllabus, and the course's xAPI export now holds `answered`, `passed` and `failed` statements for each attempt.
