# SkillLearn v28 — Header and responsive CSS consolidation

- Consolidated `.header` transform and transition into the base header rule (one authoritative motion definition).
- Removed the page allow-list and login check from `setupSmartHeader`; all pages with a `.header` now share scroll-up/scroll-down behaviour.
- Removed the course-detail non-sticky exception so the header can behave consistently there.
- Honoured an explicit saved reduced-motion setting; when no setting exists, follows the operating-system preference.
- Removed duplicate global reduced-motion blanket and redundant reduced-motion override for the header; the root preference attribute is the central global duration control.
- Merged responsive shrink/width guardrails into `styles.css`, removed `responsive-overrides.css`, and removed its links from HTML pages.
- Kept targeted reduced-motion rules for decorative effects.
