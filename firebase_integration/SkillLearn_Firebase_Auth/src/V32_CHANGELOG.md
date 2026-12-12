# SkillLearn v32 Changelog

**Date:** 6 October 2026  
**Change:** Instructor page dark-mode text correction

## Bug
The `Teach.` heading on the Instructor page used the `.dad` class with a hard-coded dark text color. In dark mode this caused the word `Teach.` to remain black against the dark interface.

## Fix
Added a theme-specific rule for `.dad` so that the heading turns white when `data-theme="dark"`. The existing light-mode styling remains unchanged.

## Scope
Only the Instructor page heading styling was changed. No additional override stylesheet or JavaScript workaround was introduced.

## Testing
- CSS source assertion: passed.
- Confirmed the Instructor page contains `Teach.` using the `.dad` class.
- Confirmed the dark-mode rule targets `.dad` directly.
- Full live browser testing is not available in this environment.
