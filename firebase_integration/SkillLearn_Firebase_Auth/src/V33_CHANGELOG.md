# SkillLearn v33 Changelog

**Date:** 6 October 2026
**Change:** Official SkillLearn logo integration

## Decision
The first approved logo concept — the flowing **S + open book** emblem — is now the official SkillLearn logo.

## Integration
- Replaced the previous logo asset with the approved emblem extracted from the selected first concept reference.
- Updated the shared navigation/header logo, public-home footer logo, sign-in, get-started and onboarding branding.
- Updated the favicon to use the same official emblem.
- Replaced the certificate placeholder `S` with the official emblem.
- Replaced the onboarding welcome placeholder `S` with the official emblem.
- Updated the wordmark styling so `Skill` and the cyan-to-purple `Learn` treatment match the selected concept more closely.
- Removed the old rounded-square logo treatment; the emblem now uses its transparent silhouette so it remains faithful to the approved concept.

## Engineering approach
The existing SkillLearn project was modified directly. The authoritative existing logo definitions were changed instead of stacking another logo override or duplicate branding system.

## Testing
- `node --check app.js`: passed.
- `node --check pricing.js`: passed.
- Static assertions confirmed all active logo references use `skillearn-logo.png`.
- Confirmed the old certificate `S` placeholder is removed.
- Confirmed the onboarding welcome placeholder now uses the official emblem.
- Confirmed the selected logo asset renders as a transparent 512×512 PNG.
- Full live browser/device testing is not available in this environment.
