# SkillLearn V57 — SL AI Popup / Fullscreen Split

Date: 25 October 2026 (Africa/Lagos)

## Requested refinements
- Restored the intended compact, non-blocking popup behavior while preserving the V56 full AI workspace behind the expand/fullscreen control.
- Kept the floating launcher label as **AI**.
- Restricted the compact popup to its conversation view and composer tools: image attachment, file attachment, voice recording, and send. Advanced navigation/tools (New Chat, Search Chats, Images, Schedule, Library, Recent Chats, conversation management) remain available in expanded/fullscreen mode.
- Added local image/file selection and microphone recording with an attachment queue. Attachments are passed to `window.SKILLEARN_AI.sendMessage` as data URLs and metadata when a real provider adapter is configured. File size is limited to 15 MB per file.
- Ensured the popup and launcher use a high stacking order so the popup should render above the site navbar.
- Added animated, subtle celestial motion to the popup and expanded workspace, with reduced-motion preference support.
- Kept desktop sidebar collapse/expand and mobile drawer behavior in the expanded workspace.

## Files changed
- `src/app.js`: attachment controls, file/image readers, voice recorder, attachment payload support.
- `src/styles.css`: compact popup layout, hidden advanced sidebar in compact mode, high z-index, moving background, attachment/recording controls.
- `src/tests/slai-static-checks.cjs`: regression checks for the compact/fullscreen split and controls.

## Validation performed
- `node --check src/app.js` — passed.
- `node src/tests/slai-static-checks.cjs` — 14/14 static regression checks passed.
- CSS parser validation — recorded in the integration report.
- ZIP integrity validation — recorded after archive creation.

## Known limitations
- Browser UI interactions were not verified in a real browser in this environment.
- The project still does not include a configured live AI provider/API adapter. File and voice payloads are prepared and passed to `window.SKILLEARN_AI.sendMessage` if connected; no fake AI response is generated.
- Voice recording requires browser microphone permission and a secure context (normally HTTPS or localhost). Recording creates an audio attachment; transcription requires backend/provider support.
- Conversations are stored in browser-local storage; no cross-device synchronization was added.
