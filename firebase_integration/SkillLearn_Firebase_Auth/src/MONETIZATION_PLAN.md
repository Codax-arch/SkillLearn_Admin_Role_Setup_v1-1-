# SkillLearn monetisation requirements — proposed (zero-cost development)

Status: requirements and front-end prototype only. No payment gateway, live prices, checkout, or real payment processing is configured.

## Owner-confirmed product rules
- Revenue model: individual course purchases plus monthly and annual subscriptions.
- Launch currency strategy: multiple currencies. Currency selection in the prototype is display-only; no exchange-rate conversion is performed.
- Individual course purchases are time-limited. The exact duration remains a product decision and is intentionally not invented.
- Certificates are included for courses marked certificate-eligible and only after the existing completion/assessment/review criteria are met.
- Visitors can access one sample lesson per course for free. Remaining lesson content and course challenges require an active course purchase or subscription.
- Text & Images and Video remain separate modes. Each mode keeps its own content container and progress state.
- Payment processing remains disabled until funding and provider selection are available.

## Prototype behaviour
- `pricing.html` provides individual-course, monthly-membership and annual-membership cards.
- `monetization-config.js` contains supported display-currency options and intentionally empty price maps.
- Checkout buttons are disabled; the page does not collect card/bank details, create a payment, or grant course access.
- Course detail pages promote the free sample and link to pricing.
- The first lesson remains available as a sample. Further lessons and course challenge pages redirect to the pricing/access page unless an unexpired prototype entitlement is present in local browser storage.
- Local entitlement keys exist only to support prototype wiring; users can edit browser storage. They are not payment proof or production access control.
- `backend/schema.sql` includes proposed product, purchase, and subscription tables. These tables are not connected to the UI or a payment provider. There are intentionally no client write policies for purchases/subscriptions.

## Currency shortlist for future validation
NGN, USD, GBP, EUR, CAD, GHS and KES are included as display options only. Before launch, validate target markets, provider-supported settlement/presentment currencies, exchange-rate policy, taxes, refunds and reconciliation. Do not imply that every currency is currently accepted.

## Payment methods to evaluate later
Evaluate local debit/credit cards, bank transfer, USSD where supported, and international card payments where supported by the selected provider and business account. No provider or payment method is activated in this build.

## Decisions required before launch
1. Set each course price per currency or define a transparent base-currency conversion policy.
2. Choose the time-limited purchase duration and explain when the access clock starts.
3. Define monthly/annual subscription prices, renewals, cancellation, failed payments and grace periods.
4. Choose a payment gateway based on business eligibility, supported currencies/methods, settlement, fees, refunds and webhooks.
5. Implement signed server-side payment verification before granting entitlements.
6. Define tax, invoice/receipt, privacy, refund and dispute policies for target countries.
7. Connect secure authentication, entitlements and subscription status to the backend.

## Security note
Do not deploy the local prototype entitlement checks as security. Production authorization must be enforced by a trusted backend on every lesson, video, challenge, download and certificate request. A browser flag or client-side transaction result must never grant access.
