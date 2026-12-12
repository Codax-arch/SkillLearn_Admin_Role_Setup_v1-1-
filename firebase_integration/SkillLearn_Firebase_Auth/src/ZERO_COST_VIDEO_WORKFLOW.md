# SkillLearn video learning — zero-cost development workflow

## What is available now

- Existing `course-learning.html` and the existing course/lesson flow remain the learning experience.
- `video-admin.html` is a browser-local development tool to attach a small video file to an existing course and exact lesson title.
- Video and optional WebVTT caption files are stored in IndexedDB in the current browser profile. No video-hosting provider, paid API or external storage account is required.
- The learning page can play a locally saved, published video, show its captions when supplied, and show a download control only when that asset's download approval is checked.
- The existing local playback-position feature is retained.
- Draft assets are not exposed to the learner player.

## How to try it

1. Run the existing project from a local development server (for example, a local editor preview server). Some browsers restrict IndexedDB and media behavior when HTML is opened directly as a `file://` URL.
2. Open `video-admin.html` in the same browser and device.
3. Select the course, then enter the lesson title exactly as it appears in the course playlist.
4. Choose a small MP4/WebM/Ogg test video. Optionally attach a WebVTT `.vtt` caption file.
5. Keep “Approve video download” unchecked unless the file is intentionally allowed to be downloaded. Choose whether to publish locally, then save.
6. Open the same course in Video mode. The published video should appear on the matching lesson.
7. Test pause/resume and captions. Refresh the page and return to the lesson to test saved playback position.

## Important limitations

- This is a development convenience, not a production upload system. The page has no server-verified admin login; anyone who can open it in this browser can manage this browser's local library. Do not deploy it as a public admin tool or store confidential material in it.
- Local files are not uploaded to SkillLearn's servers, shared with other learners, or synced across devices. Browser data can be cleared, and storage limits vary by browser/device. Keep original media files elsewhere.
- The download checkbox controls the prototype interface only. It does not protect media URLs against deliberate copying. Production download permission must be enforced by the backend/hosting provider.
- Cross-device resume, real admin-only upload permissions, shared media storage, secure delivery and audit logs are postponed until funding and backend resources are available.
- No paid provider, subscription or API has been added.
