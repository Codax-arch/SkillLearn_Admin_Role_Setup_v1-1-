# SkillLearn v25 — Interaction, Subscription & Motion Fixes

## Changes
- Subscription page is now protected: signed-out users are redirected to the public landing page. The page remains linked from Account Settings only, and the existing price-tag icon is preserved.
- Renamed the account-settings label from “Pricing & Plans” to “Subscription”; changed the page title and main heading to subscription/access language.
- Added a subscription-management panel and cancel button. It can cancel an active local prototype subscription record; it explicitly explains that no live billing provider is connected.
- Sign-in and account creation now show an animated orbital loader for three seconds before navigation (new accounts continue through onboarding).
- Invalid/missing sign-in email and wrong password now trigger a blurred warning modal with a warning icon and a specific message.
- Added fade/slide transitions for the hamburger drawer, AI Help popup and clear-chat menu, course/lesson/instructor/challenge surfaces, and settings accordion.
- Clear-chat menu is allowed to remain for two seconds after pointer exit and stays open while the pointer returns to or remains over its control/menu.
- Extended hover transition timing, aligned back links and arrows, adjusted instructor-page dark-mode text, and gave the dashboard “Your Proof of Skill” panel a dark background.
- Motion preference now explicitly defaults to motion enabled; choosing Reduced motion still suppresses transitions and animations.

## Prototype limitations
- Authentication and subscription records remain browser-local. Cancellation updates only the local demo record, not a real payment or renewal. Secure account enforcement and real billing require a backend/payment provider and remain deferred under the zero-cost-first plan.
- Automated syntax, link and archive checks are run for this package. Full visual browser/device testing is still outstanding.
