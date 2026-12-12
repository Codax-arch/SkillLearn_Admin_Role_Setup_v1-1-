# SkillLearn video-hosting comparison (1 October 2026)

## Requirements
- Dedicated hosting, adaptive streaming, administrator-only uploads/publishing.
- Captions/subtitles when available, playback resume, and downloads only after explicit approval.
- An API/integration path that can be connected to the existing SkillLearn lesson page.

## Shortlist

| Provider | Relevant documented features | Cost model to estimate | Validate before selecting |
|---|---|---|---|
| **Cloudflare Stream** | Managed upload, encoding and delivery; adaptive bitrate; signed URLs; built-in player or HLS/DASH integration. | Stored minutes and delivered minutes. | Player API events for resume, caption management, and exact approved-download workflow. |
| **Bunny Stream** | Managed player, encoding and delivery; storage and CDN delivery pricing; provider advertises low entry cost and no standard encoding charge. | Storage per GB and delivery per GB. | Signed playback/download behavior and playback quality for the intended learner audience. |
| **Mux** | Developer-oriented video APIs/player tooling, adaptive streaming and playback analytics. | Model storage, encoding, delivery and any analytics/add-ons separately. | Current plan details, caption workflow and original/download asset access. |

## Official references
- Cloudflare Stream docs: https://developers.cloudflare.com/stream/ ; product and pricing overview: https://www.cloudflare.com/products/stream/.
- Bunny Stream pricing: https://bunny.net/pricing/stream/.
- Mux product/pricing: https://www.mux.com/ (verify current details before budgeting).

Prices and features can change. Do not select on headline price alone. Estimate total stored minutes/GB, monthly watch minutes, average quality/bitrate, caption languages, and original-file download needs. Test on low-bandwidth mobile connections and devices commonly used by SkillLearn learners in Nigeria.

## Proof-of-concept checklist
1. Upload two short lessons and one longer lesson.
2. Test processing, adaptive quality, seeking/current-time events, captions, and signed/private playback.
3. Verify learners cannot upload, publish, or enable downloads.
4. Verify download availability requires an administrator-set approval flag and a backend-issued short-lived URL.
5. Compare modeled monthly costs and choose after tests. This document does not select a provider yet.

## Current project status
The existing site is a static frontend prototype with browser-local accounts/progress. The existing learning page now has a provider-neutral HTML5 player integration point, caption-track support, approved-download UI, and local resume-position persistence for direct MP4 test assets. This is not yet a production provider integration. Provider-specific players (including HLS APIs), secure upload signing, protected downloads, and cross-device progress require a chosen provider and authenticated backend.

The existing `backend/schema.sql` now includes starting tables for video assets, captions, learner playback positions and a separate admin roster. Apply only after migrating to Supabase Auth; seed admin IDs through a trusted server/SQL session and test RLS. Never place provider API secrets or private tokens in client-side files.

## Current decision: deferred
As of v20, no provider has been selected or integrated. The project owner has requested that any cost-bearing features be postponed until resources are available. This comparison is for future reference only; continue using the browser-local IndexedDB workflow for development and do not create paid accounts or services now.
