# SkillLearn Firebase Authentication integration (initial stage)

This package connects the existing `getstarted.html` registration and `signin.html` sign-in screens to Firebase Authentication using the Firebase compat CDN SDK, and writes a minimal profile to Cloud Firestore at `users/{uid}`. It also connects the Forgot Password link to Firebase password-reset email. The website's visual design and the rest of the existing application files are retained.

## Before testing
1. In Firebase Console, open Authentication → Sign-in method and ensure Email/Password is enabled.
2. In Firestore Database → Rules, publish the contents of `firestore.rules` from this package. These rules allow each authenticated user to access only their own `/users/{uid}` profile. All other collections remain denied by default. Do not loosen the rules to public read/write.
3. In Firebase Console → Authentication → Settings → Authorized domains, verify `skillearn-ad2cd.web.app` is present. Add any custom domain you use.
4. Serve the site through Firebase Hosting or localhost over HTTP(S), not by opening files with `file://`.

## Test flow
1. Deploy this package to a separate preview project or test locally first if possible.
2. Open `getstarted.html`, register using an email address, name, username and a password of at least 6 characters. Email is required by this first implementation; phone-only registration is not supported yet.
3. Confirm the user appears in Firebase Authentication → Users and the profile appears in Firestore → `users`.
4. Sign out, then sign in using the same email/password. Test Forgot Password with the same email.
5. Check browser developer console for errors before deploying to the live site.

## Important scope and migration notes
- This is an initial authentication/profile integration, not a full migration of every SkillLearn feature. Other app data (learning progress, AI chat history, marketplace records, notifications, submissions, certificates and subscriptions) still use existing local browser storage unless separately migrated. Local storage does not sync between devices.
- Existing prototype accounts stored in `localStorage` are not automatically converted to Firebase accounts. Users need to create Firebase accounts or a controlled migration plan must be designed.
- New Firebase account passwords are never saved into SkillLearn's local account record. Old prototype records may still contain old password fields in the user's existing browser storage; do not treat those old local accounts as secure Firebase accounts.
- Username uniqueness is checked only against accounts in the current browser for now. Global username uniqueness needs a server-side trusted implementation or a carefully secured reservation design.
- Firestore rules here deliberately allow only a user's own profile document. Additional collections need purpose-built rules before they can be used.
- Never put Firebase service-account credentials, private API keys, or AI-provider secrets in browser code.
- This package uses the Firebase JS SDK compat CDN version 10.14.1. It requires an internet connection to load Firebase libraries.

## Deployment
Use the existing Firebase project and the `src` directory as the Hosting public directory, as in the previous deployment. Keep the backup folder untouched. Review the changes and test before running `firebase deploy --only hosting`.
