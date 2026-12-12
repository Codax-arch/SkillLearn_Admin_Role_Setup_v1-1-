# SkillLearn V56 — SL AI Popup + Desktop App Window

**Implementation date:** 25 October 2026 (UTC)

## Changes
- Restored the floating SL AI launcher as a non-blocking popup so learners can use the website and AI together.
- Changed the launcher text to **AI** only (kept SL AI branding inside the assistant workspace).
- Added a workspace expand/restore control so the popup can become a full-page overlay when desired.
- Added an installable Progressive Web App (PWA) manifest configured to launch directly into the AI workspace in a standalone window.
- Added a browser-supported Install AI app action, including a fallback explanation for Chromium browsers that do not expose the install prompt event.
- Added a service worker with network-first fetching and a small application shell cache; registration is limited to HTTPS or localhost.
- Added 192×192 and 512×512 app icons.
- Added mobile sizing, drawer behavior, and safe-area handling for the restored popup.
- Preserved the existing SkillLearn project structure, course pages, and existing app shell.

## How the separate window works
1. Host SkillLearn on HTTPS (or run it on localhost during development).
2. Sign in, open the AI popup, and use the install icon if the browser offers the native install prompt.
3. If the native prompt is not offered, use the browser menu's install-as-app option.
4. Launch the installed **SL AI** app from Windows. It opens the dashboard route with `openAI=1`, which automatically opens the AI workspace.

The installed PWA runs in a separate app-like window. It is not an always-on-top overlay above unrelated Windows applications; that would require a dedicated native desktop wrapper (Option C).

## Known limitations
- Installation requires a secure origin (HTTPS or localhost); opening the project as `file://` does not support service workers or PWA installation.
- Browser install behavior varies by browser and policy; native installation was not end-to-end verified in a hosted HTTPS environment.
- A real AI provider/backend is still not configured in the supplied project, so the UI does not fabricate generated answers.
- Conversation history continues to use the existing browser-local storage implementation; it is not yet synced across devices.

## Tests run
- `node --check src/app.js` — PASS.
- `node --check src/sw.js` — PASS.
- `node src/tests/slai-static-checks.cjs` — 12/12 PASS.
- PostCSS parse of `src/styles.css` — PASS.
- PWA manifest parsed as JSON; required icons, service worker, and launch route checked — PASS.
- Full live browser installation test — NOT RUN; no hosted HTTPS origin/browser install flow was available in this environment.
