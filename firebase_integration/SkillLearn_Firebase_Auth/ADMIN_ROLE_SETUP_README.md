# SkillLearn initial administrator setup — v1

## What this patch adds
- A one-time Firebase callable function that grants the `admin: true` and `role: "admin"` custom claims to one configured, email-verified Firebase Authentication account.
- A transaction-backed one-time lock at `_system/firstAdminBootstrap` so a different account cannot claim the first-admin bootstrap later.
- A browser page at `src/admin-bootstrap.html` that calls the backend function after the user signs in.
- Firestore profile rules that prevent users from adding arbitrary fields such as `role` or `admin` to their own profile. All other collections remain denied.

## Important limitations
This patch does **not** yet implement the complete student/instructor/admin page guards, instructor application review workflow, or rules for courses, enrollments, messages, AI, payments, and classrooms. Those must be implemented and tested separately. Do not treat the admin dashboard UI as protected until server-verified role guards are added.

## Deployment outline
1. Back up the current project and existing Firestore rules.
2. Confirm the designated first-admin Firebase Authentication account has a verified email address.
3. From the `firebase_integration/SkillLearn_Firebase_Auth` project directory, initialise Firebase Functions if needed, choosing JavaScript and Node 20. Preserve the existing Hosting and Firestore settings.
4. Ensure `firebase.json` has a `functions` source entry pointing to `functions` (for example, `{ "source": "functions" }`) alongside the existing `hosting` and `firestore` entries.
5. Install the function dependencies from the `functions` directory with `npm install`.
6. Deploy the function and Firestore rules. During deployment, set `BOOTSTRAP_ADMIN_EMAIL` to the exact email address of the designated account. Firebase Functions deployment may require the Blaze billing plan and a billing account; an authorised adult/project owner should handle any billing setup.
7. Publish the updated Hosting files, sign in to SkillLearn with the designated account, verify its email, and open `admin-bootstrap.html` once.
8. Confirm the function returns success. Then verify in Firebase Authentication using a trusted Admin SDK/server-side inspection that the custom claims contain `admin: true` and `role: "admin"`.

Never add the admin role manually to a Firestore profile document. Custom claims must be assigned only by trusted Admin SDK code.
