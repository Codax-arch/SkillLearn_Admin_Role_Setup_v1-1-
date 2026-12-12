# SkillLearn V48 — Landing Motion & AI Dismissal

Date: 2026-10-07

## Implemented
- Added landing-page section fade/glide reveal as sections enter and leave the viewport.
- Added a distinct first-hero glide-in on initial landing.
- Kept the existing celestial background and page structure intact.
- Added outside-click dismissal for the AI popup while preserving clicks on the AI trigger itself.
- Preserved reduced-motion behaviour.

## Deliberately not changed
- Existing landing-page content and layout.
- Existing AI composer, attachments, voice recorder, positioning and navigation registry.
- Existing global sidebar/navbar and unrelated pages.

## Validation
- `node --check app.js` passed.
- ZIP integrity checked after packaging.
- Browser/device visual testing is not available in this environment.
