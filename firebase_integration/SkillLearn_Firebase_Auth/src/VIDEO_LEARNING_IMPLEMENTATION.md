# SkillLearn video-learning implementation — v20

## Zero-cost changes in the existing project
- Reused the existing `course-learning.html`, course modules, lesson navigation, lesson notes and completion flow. No separate learner website was created.
- Added `video-admin.html` and `video-admin.js` as a local development utility to attach video files and optional WebVTT captions to existing course/lesson titles.
- Added an IndexedDB-based local video library in `video-lessons.js`. Local video files are not uploaded to a provider or server.
- The existing learner page can read a published local asset, render supplied captions, show the download action only when that asset's approval is enabled, and restore browser-local playback progress.
- Draft assets are hidden from the learner player.
- Added `ZERO_COST_VIDEO_WORKFLOW.md` with setup and testing instructions.
- No paid hosting, paid API, subscription, cloud storage or provider integration was added.

## Critical limitations
- `video-admin.html` is a local development tool, NOT an authenticated administrator portal. Anyone who can open it in that browser can modify that browser's local library. Do not deploy it as a real admin tool or store private content in it.
- IndexedDB media is device/browser-local. It is not uploaded, shared across accounts/devices or backed up by SkillLearn. Browser storage limits vary; keep original media files elsewhere.
- The download approval control changes the prototype UI only; it cannot stop a determined user from copying media available to their browser. Production download rules need backend/provider enforcement.
- Cross-device resume, secure admin-only permissions, shared media storage, provider playback, secure download delivery and audit logs remain postponed until resources are available.

## Cost-aware future sequence (no paid work now)
1. Continue UI and accessibility improvements locally.
2. Test local video playback and caption behavior using media the project owner has permission to use.
3. When funding is available, compare hosting providers against actual storage and bandwidth needs.
4. Add trusted authentication and backend-enforced admin roles before enabling real uploads.
5. Implement secure hosting, signed playback access, server-side download permissions and cross-device progress.
6. Test authorization failures, mobile behavior, captions and interrupted playback before launch.

## Optional direct-URL metadata
`window.SKILLEARN_VIDEO_LESSONS` still supports manually configured direct URLs for development. Never put private tokens or secrets in this public JavaScript file. For production, use a trusted backend to issue short-lived playback URLs.


## Separation rule (updated)
- `mode=text` is the only route that renders the text-and-image lesson body and image lightbox.
- Text and video lessons use separate DOM containers; only the active mode container is shown.
- `mode=video` never calls the text lesson renderer and never copies text/image lesson content into the video page.
- Optional notes are authored independently in the video library and are stored as `videoNotes` on that specific video record.
- Text and video modes use separate local progress keys. Existing progress is migrated into text mode only; video playback positions stay with video mode.
- The local admin page remains a development-only tool. It is not secure administrator authentication and must not be presented as production access control.
