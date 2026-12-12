# SkillLearn V59 — SL AI Composer & Capture Fixes

**Date:** 25 October 2026  
**Version base:** SkillLearn V58 — AI Resize & Tool Menu

## Implemented

1. Moved voice recording out of the plus menu and placed its icon directly beside Send in the compact AI composer. The microphone changes to a stop icon while recording; labels remain accessible.
2. Replaced the plus-menu voice item with **Take photo of screen**. The menu retains image upload and file upload.
3. Added user-approved screen capture using `getDisplayMedia`. The browser asks the user to select a browser tab, window, or entire screen. One captured frame is converted to a PNG attachment in the chat composer, and capture tracks are stopped immediately afterward.
4. Removed the prominent focus-within border/shadow change that made the composer look like a new box when tapped to type, while retaining a subtle resting border and keyboard accessibility.
5. Hardened the fullscreen/restore button visibility and flex sizing; its accessible label and tooltip update with the state.
6. Preserved the V58 popup resizing, attachment menu animation, conversation UI, existing courses, and app navigation.

## Important browser limitation

A website cannot silently photograph arbitrary apps or pages outside itself. The Take photo of screen action uses the browser's native screen-sharing permission prompt. The user must explicitly choose a tab/window/screen. It requires a browser that supports `getDisplayMedia`, generally in a secure HTTPS context. Some browsers or managed devices may restrict capture.

## Files changed

- `src/app.js` — composer markup, screen-capture flow, voice icon state, fullscreen toggle visibility.
- `src/styles.css` — composer focus styling, voice control layout, screen-photo menu item, fullscreen toggle sizing/visibility.
- `src/tests/slai-static-checks.cjs` — regression coverage for voice placement, screen capture, focus styling, and fullscreen visibility.
- `src/V59_CHANGELOG.md` — release notes.
- `SL_AI_V59_INTEGRATION_REPORT.md`, `SL_AI_V59_STATIC_TEST_RESULTS.json`, `SL_AI_V59_CSS_PARSE_RESULT.txt` — integration and test artifacts.

## Validation performed

- `node --check src/app.js`: passed.
- Static regression checks: **20/20 passed**.
- PostCSS parse: passed; 2,443 CSS rules parsed.
- ZIP integrity: checked after packaging.
- Split archive reconstruction: checked against the original archive byte-for-byte.
- Live visual/browser tests: not performed in this environment. In particular, the native screen-share prompt and fullscreen button persistence still need confirmation in the user's target browser.

## Backend notes

As with V58, real AI analysis of attached images/files and speech-to-text/voice understanding require a configured AI backend. This change makes the capture and attachment available in the composer; it does not fabricate a response service.
