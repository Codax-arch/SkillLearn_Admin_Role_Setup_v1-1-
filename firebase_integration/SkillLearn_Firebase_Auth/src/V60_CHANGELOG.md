# V60 — SL AI Expand/Restore Icon Fix

**Date:** 25 October 2026

- Replaced expand/restore Font Awesome icons with inline SVG so icon rendering does not depend on the external icon font.
- Fixed invalid restore icon class that left the button clickable but visually blank in fullscreen mode.
- Added explicit sizing, visibility, stroke, and dark/light theme contrast rules.
- Kept existing popup/fullscreen logic, transitions, sizing, and unrelated SkillLearn features unchanged.
- Static checks and ZIP integrity validation performed; browser visual verification remains outstanding.
