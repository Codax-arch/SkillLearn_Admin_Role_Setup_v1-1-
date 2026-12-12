# SkillLearn submission backend setup

The current site is a static front-end prototype. Practical submissions and instructor feedback are saved locally in the browser so the workflow can be tested without external services. This means records are **not shared across devices or browsers** and local browser storage is not a production database.

`schema.sql` is the PostgreSQL starting schema for a hosted Supabase backend. It defines learner profiles, practical submissions, feedback, indexes and initial row-level security rules. It is deliberately not auto-connected: the current sign-in system stores accounts in `localStorage`, so enabling a remote database safely requires migrating sign-in to Supabase Auth and adding a verified instructor role before instructor review policies are enabled.

## Production connection checklist

1. Create a Supabase project.
2. Migrate sign-up/sign-in to Supabase Auth; never send or store plaintext passwords in the client.
3. Apply `schema.sql` in the Supabase SQL editor and review the policies with test learner and instructor accounts.
4. Create a private Storage bucket for evidence files; upload evidence there and save only the returned object path in `evidence_path`.
5. Add a server-verified instructor role and policies before allowing cross-learner submission reads or feedback writes.
6. Configure the project URL and public anon key in the client only after the authentication migration is complete. Never place a service-role key in browser code.
7. Test learner isolation, file access, feedback ownership, account deletion and recovery before deployment.

The local workflow in this build is useful for design and usability testing, but it should not be represented as a shared/secure production review system until these steps are completed.


## Additional product systems in this build

- Onboarding collects learning goals, experience level, preferred first course and weekly study time.
- Course search matches course names, tags and descriptions; Ctrl/Cmd+K focuses search.
- Help & Support provides searchable FAQs and a support-request prototype. Tickets are local-only until a server endpoint is configured.
- In-app notifications cover challenge completion, submission and instructor feedback. Browser-local notifications are not cross-device/push notifications.
- Certificates are only preview records in localStorage. The added `course_certificates` table is a starting point for production issuance. Public verification must use a narrow server-side verification function and verified backend identity; never claim a localStorage certificate is independently verified.
- Certificate eligibility target: every challenge in the course completed, assessment average at least 80%, and at least one practical submission in that course reviewed by an authorised instructor.
- Assessment explanations are shown after answer checks. Completion requires written work, all rubric checks, and a correct knowledge check where present.

Before production, add and test role-based RLS for instructor review and server-authoritative scoring/issuance. The current local sign-in is a prototype and must be replaced with Supabase Auth before any schema is treated as live.


## Proposed monetisation schema (not connected)
`schema.sql` now includes `course_products`, `course_purchases`, and `skilllearn_subscriptions` as a design foundation. These tables are not connected to a payment gateway or the current browser prototype. Client-side writes that mark a purchase paid are intentionally not permitted. Before production, choose a provider and use a trusted server endpoint/webhook to verify signed payment events, then issue time-limited course entitlements. Never trust localStorage or a redirect from a checkout page as proof of payment. See `../MONETIZATION_PLAN.md` for confirmed requirements and outstanding decisions.
