# SkillLearn v24 — Interface polish and account settings

## Implemented
- Help & Support is available inside the hamburger drawer with a headset/microphone icon, and a headset shortcut sits beside notifications in the signed-in header.
- Pricing was removed from the public landing/header navigation and added under Account Settings and the settings overview.
- Pricing, Help & Support, account settings, and other secondary pages now use a continuous fixed celestial background with dark/light theme support and subtle background motion. Home/dashboard, Courses, Instructor, and Challenges remain excluded as requested.
- Navbar hide/reveal threshold and transition timing were softened; dark-mode account name is explicitly white and header surfaces are theme-safe.
- Navigation/page entrance, controls, cards, and help FAQ opening now use consistent transitions; reduced-motion preferences are respected.
- Account Settings is now an icon-based overview with dedicated pages for Password & Security, Email, Phone Number, Location, Appearance, Notifications, Privacy, and Connected Accounts. Pricing & Plans is also available from the overview.
- Phone/location/appearance controls use rounded, bordered settings rows and subtle hover slide feedback.
- Sign-up now includes Confirm Password. Mismatched passwords show a blurred modal with a warning icon and message.
- Successful sign-in shows an animated orbiting ring loader for about 4.5 seconds before navigating.
- Updated the SkillLearn monogram across headers/auth pages to a stylized SK celestial mark.

## Important limitations
- This remains a static frontend prototype. Account data, settings, and sign-in are browser-local; they are not secure production authentication.
- The sign-in animation is presentation only and does not add server-side authentication.
- Pricing/payment integrations remain disabled.
