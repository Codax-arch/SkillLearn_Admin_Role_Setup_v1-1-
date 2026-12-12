/* SkillLearn monetisation requirements — proposed, zero-cost prototype config.
 * No prices or payment gateway are active. Amounts and purchase duration require owner approval.
 */
window.SKILLEARN_MONETIZATION = Object.freeze({
  status: 'proposed',
  checkoutEnabled: false,
  defaultCurrency: 'NGN',
  currencies: [
    { code: 'NGN', name: 'Nigerian naira', symbol: '₦' },
    { code: 'USD', name: 'US dollar', symbol: '$' },
    { code: 'GBP', name: 'British pound', symbol: '£' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$' },
    { code: 'GHS', name: 'Ghanaian cedi', symbol: 'GH₵' },
    { code: 'KES', name: 'Kenyan shilling', symbol: 'KSh' }
  ],
  products: {
    individualCourse: { enabled: true, priceByCurrency: {}, accessDurationDays: null },
    subscription: {
      enabled: true,
      plans: {
        monthly: { interval: 'month', priceByCurrency: {} },
        annual: { interval: 'year', priceByCurrency: {} }
      }
    }
  },
  sampleLessonCount: 1,
  eligibleCertificatesIncluded: true,
  paymentsProvider: null
});
