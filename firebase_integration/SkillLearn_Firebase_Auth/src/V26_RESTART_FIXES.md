# SkillLearn restart fixes (based on uploaded v25)

- Deduplicates repeated notifications by account + exact title/message and repairs existing duplicate records in local storage.
- Normalizes usernames consistently and derives valid usernames from names when a username is left blank.
- Reads text and video lesson progress from their separate storage keys, deduplicates completed lesson indices for overall course progress, and keeps legacy progress readable.
- Calculates profile XP and level from recorded completed lessons, completed challenges and reviewed practical work; displays XP remaining to the next level.
- Replaces dashboard demo numbers/progress with recorded learner data and accurate lesson counts.
- Corrects reduced-motion preference parsing so the string "false" cannot accidentally disable motion, and preserves the floating AI assistant's pulse/entrance animation when motion is enabled.

Note: this is a browser-only prototype. Progress and notifications remain local to the current browser until a secure backend is connected.
