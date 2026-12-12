# SkillLearn v31 Changelog

**Build time:** 2026-10-06 00:19 WAT

## Changes
- Fixed Instructor-page dark-mode text that could remain black.
- Made the AI assistant spark icon black in dark mode while keeping its tile readable.
- Replaced the old SK square with a defined reusable SkillLearn SVG logo.
- Applied the new logo to dynamic header, landing/footer, sign-in, get-started and onboarding branding.
- Added the new SVG as favicon on the static branded pages.
- Removed obsolete brand-mark styling instead of stacking another override.

## Validation
- Old `.brand-mark` markup removed from main HTML/JS surfaces.
- New `skillearn-logo.png` exists.
- `app.js` and `pricing.js` syntax checked.
- ZIP integrity checked after packaging.
- Full browser automation was not available, so live device testing is not claimed.

## Ongoing convention
Every future SkillLearn ZIP includes an updated dated integration/changelog document.
