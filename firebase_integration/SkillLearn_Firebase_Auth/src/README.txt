SkillLearn final merged build

Base files preserved from the latest uploaded project files.

Merged functionality:
- Persistent accounts keyed by email, with sign-in validation.
- Profile name, username, bio and profile photo persist across logout/login.
- Square profile-photo crop editor with drag, zoom, rotate, reset and 1:1 saved output.
- New accounts enter the existing five-slide onboarding flow once, then go to the signed-in dashboard.
- Protected platform pages redirect unauthenticated visitors to the public landing page.
- Public landing page shows only branding + Sign In + Get Started when logged out.
- Signed-in pages receive Home/Courses/Instructor/Challenges navigation.
- Left hamburger drawer with profile, notifications and the existing slide-down Account Settings accordion.
- Drawer locks background scrolling while open and overlays the page instead of changing page scroll position.
- AI Help is fixed, draggable, position-persistent and opens its popup beside the current float position.
- Account Settings saves password, email, phone, location, appearance, notifications, privacy and connection preferences locally.
- Light/Dark/System theme, font and reduced-motion settings are persisted.
- Existing onboarding visual design, gradients and transitions are preserved.
- Existing dark-mode gradients and theme-safe component rules are preserved.

Prototype note: account credentials are stored in localStorage. This is suitable only for a frontend prototype, not production authentication.


FOREX COURSE INTEGRATION:
- No new course page was created. The existing course.html and course-learning.html were extended.
- Forex Trading now contains 8 modules and 40 lessons based on the cleaned Forex PDF.
- The actual lesson text and the PDF's non-broker-branded visuals are rendered inside the existing learning page.
- 78 usable PDF visuals were extracted; the Vantage-branded cover was intentionally excluded.
- Lesson completion and current lesson are saved in localStorage under the Skillearn Forex progress key.
- Video mode remains available in the existing learning page and is ready for future tutorial video attachments.

PRACTICAL ASSESSMENTS & PROFILE PORTFOLIO (2026-09-29):
- Each lesson challenge now has a scenario-based knowledge check for its course, with distractors and an explanation after checking the answer.
- Non-Forex lesson bodies now use topic-specific workflows, practical tasks and common pitfalls for design, video editing, picture editing, web development, Word, Excel and PowerPoint; the Forex lesson content remains based on the integrated course source.
- Challenge work can be submitted with written notes and optional evidence attachment (1 MB limit for local browser storage).
- Submissions appear under Profile > My Portfolio with their evidence, status and instructor feedback.
- The Instructor page has a local review queue to leave feedback, mark submissions reviewed, and return that feedback to the learner's portfolio.
- Local prototype records are stored in this browser only. A production database schema and migration checklist are in backend/schema.sql and backend/README.md. The current localStorage sign-in must be migrated to secure hosted authentication before remote multi-device storage and role-protected instructor review can be enabled.

VIDEO LEARNING IMPLEMENTATION (2026-10-01):
- Extended the existing course-learning.html video mode with a direct-video player integration point, caption-track support, approved-download UI, and local resume-position persistence.
- No video assets are published in this build; lessons remain on the “Video not published yet” state until approved media metadata is connected.
- Provider comparison and proof-of-concept checklist: VIDEO_HOSTING_COMPARISON.md.
- Implementation steps and production security limitations: VIDEO_LEARNING_IMPLEMENTATION.md.
- Local test metadata contract: video-lessons.js. Do not place secrets or private long-lived tokens in client-side files.
- backend/schema.sql contains proposed video, captions, admin-roster, and playback-progress tables. These are not connected to the frontend; migrate to Supabase Auth and test row-level security before production.

ZERO-COST VIDEO DEVELOPMENT (v20)
- Added video-admin.html and video-admin.js as a browser-local video/caption manager for development only.
- Video and optional WebVTT captions are stored in IndexedDB on the current device; no paid hosting or external API is used.
- Published local videos are read by the existing course-learning page. Draft videos remain hidden from playback. Download UI is shown only when explicitly approved in the local record.
- Existing playback-position saving remains browser-local.
- Read ZERO_COST_VIDEO_WORKFLOW.md for setup and testing steps.
- SECURITY LIMIT: the local manager is NOT protected by server authentication and must not be deployed as a real admin tool. True admin-only access and download enforcement require a backend, which is postponed until resources are available.

VIDEO/TEXT SEPARATION UPDATE
- Text & Images and Video are separate learning modes with separate DOM containers. Video mode does not render the text/image lesson body.
- Optional video-specific notes are authored separately in the local video library.
- Reading completion and video playback progress use different local storage keys.
- Local video administration is development-only and is not secure administrator authentication.

MONETISATION FOUNDATION (proposed, zero-cost prototype)
- Added pricing.html and pricing.js for individual course purchases, monthly subscriptions and annual subscriptions.
- Added monetization-config.js with multiple display currency options. Prices and time-limited purchase duration remain intentionally unconfigured until approved.
- Checkout buttons are disabled. No gateway, transaction processing, or paid service has been activated.
- Course detail pages explain the free sample and link to pricing. Learning routes expose the first lesson only unless a valid prototype entitlement exists; course challenge routes are also gated.
- Certificates remain included for eligible courses, subject to existing course completion, assessment and reviewed-practical-work criteria.
- Text & Images and Video modes remain separate and keep separate progress state.
- backend/schema.sql includes proposed course product, purchase and subscription tables with no browser-client write policies for payment records.
- Read MONETIZATION_PLAN.md for requirements, future payment-method evaluation, unresolved decisions and production-security limitations.
- IMPORTANT: browser-local entitlement records are prototype wiring only and are not secure payment verification. Production access must be granted only after trusted server-side payment confirmation.
