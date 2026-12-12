(() => {
  'use strict';
  if (document.body?.dataset.page !== 'pricing') return;
  const config = window.SKILLEARN_MONETIZATION;
  if (!config) return;
  const params = new URLSearchParams(window.location.search);
  const courseName = params.get('course') || '';
  const currencySelect = document.getElementById('pricingCurrency');
  const context = document.getElementById('pricingCourseContext');
  const preview = document.getElementById('pricingPreviewLink');
  const currencyKey = 'skillearn_display_currency_v1';
  let selectedCurrency = localStorage.getItem(currencyKey) || config.defaultCurrency;
  if (!config.currencies.some(item => item.code === selectedCurrency)) selectedCurrency = config.defaultCurrency;
  currencySelect.innerHTML = config.currencies.map(item => `<option value="${item.code}">${item.code} — ${item.name} (${item.symbol})</option>`).join('');
  currencySelect.value = selectedCurrency;
  const safe = value => String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  if (courseName) {
    context.innerHTML = `<i class="fa-solid fa-book-open" aria-hidden="true"></i><span>Access options for <strong>${safe(courseName)}</strong>. You can preview the first sample lesson free; full lessons and challenges require an active entitlement.</span>`;
    preview.href = `course.html?course=${encodeURIComponent(courseName)}`;
    preview.innerHTML = 'Preview this course <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
  }
  function renderCurrency() {
    const currency = config.currencies.find(item => item.code === currencySelect.value) || config.currencies[0];
    const labels = {course: config.products.individualCourse.priceByCurrency, monthly: config.products.subscription.plans.monthly.priceByCurrency, annual: config.products.subscription.plans.annual.priceByCurrency};
    Object.entries(labels).forEach(([key, prices]) => {
      const node = document.querySelector(`[data-price-label="${key}"]`);
      if (!node) return;
      const amount = prices[currency.code];
      const suffix = key === 'monthly' ? ' <small>/ month</small>' : key === 'annual' ? ' <small>/ year</small>' : '';
      node.innerHTML = amount == null ? `Price to be set${suffix}` : `${currency.symbol}${Number(amount).toLocaleString(undefined,{maximumFractionDigits:2})}${suffix}`;
    });
    localStorage.setItem(currencyKey, currency.code);
  }
  currencySelect.addEventListener('change', renderCurrency);
  renderCurrency();

  const subscriptionKey = 'skillearn_subscriptions_v1';
  const currentEmail = String(localStorage.getItem('skillearn_active_account') || '').trim().toLowerCase();
  const statusNode = document.getElementById('currentSubscriptionStatus');
  const cancelButton = document.getElementById('cancelSubscriptionButton');
  function readSubscriptions() {
    try { const rows = JSON.parse(localStorage.getItem(subscriptionKey) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  }
  function activeSubscription(rows) {
    const now = Date.now();
    return rows.find(row => String(row?.userEmail || '').trim().toLowerCase() === currentEmail && row?.status === 'active' && (!row?.expiresAt || (Number.isFinite(Date.parse(row.expiresAt)) && Date.parse(row.expiresAt) > now)));
  }
  function renderSubscriptionStatus() {
    if (!statusNode || !cancelButton) return;
    const rows = readSubscriptions();
    const plan = activeSubscription(rows);
    if (!plan) {
      statusNode.textContent = 'No active subscription is recorded for this account.';
      cancelButton.disabled = true;
      cancelButton.setAttribute('aria-disabled', 'true');
      return;
    }
    const label = plan.plan === 'annual' ? 'Annual subscription' : plan.plan === 'monthly' ? 'Monthly subscription' : 'Subscription';
    statusNode.textContent = `${label} is active${plan.expiresAt ? ` until ${new Date(plan.expiresAt).toLocaleDateString()}` : ''}. You can cancel the demo subscription below.`;
    cancelButton.disabled = false;
    cancelButton.removeAttribute('aria-disabled');
  }
  cancelButton?.addEventListener('click', () => {
    const rows = readSubscriptions();
    const plan = activeSubscription(rows);
    if (!plan) return renderSubscriptionStatus();
    if (!window.confirm('Cancel this subscription? This changes only the local SkillLearn prototype record; no payment or renewal is active.')) return;
    plan.status = 'cancelled';
    plan.cancelledAt = new Date().toISOString();
    localStorage.setItem(subscriptionKey, JSON.stringify(rows));
    renderSubscriptionStatus();
    statusNode.textContent = 'Subscription cancelled for this prototype account. No live billing was changed.';
  });
  const accessForm = document.getElementById('accessKeyForm');
  const accessInput = document.getElementById('accessKeyInput');
  const accessStatus = document.getElementById('accessKeyStatus');
  const globalAccessKey = 'skillearn_global_access_v1';
  const validKeyword = 'codaxisawesome';
  function renderAccessStatus() {
    let record = null;
    try { record = JSON.parse(localStorage.getItem(globalAccessKey) || 'null'); } catch {}
    const active = !!record && String(record.userEmail || '').trim().toLowerCase() === currentEmail && record.active === true;
    if (accessStatus) accessStatus.textContent = active ? 'Full access is active for this account: all courses and challenges are unlocked.' : '';
    if (accessInput && active) accessInput.value = '';
  }
  accessForm?.addEventListener('submit', event => {
    event.preventDefault();
    const entered = String(accessInput?.value || '').trim().toLowerCase();
    if (!entered) { if (accessStatus) accessStatus.textContent = 'Enter an access keyword first.'; return; }
    if (entered !== validKeyword) {
      if (accessStatus) accessStatus.textContent = 'That access keyword is not recognised.';
      return;
    }
    localStorage.setItem(globalAccessKey, JSON.stringify({userEmail: currentEmail, active: true, grantedAt: new Date().toISOString()}));
    if (accessStatus) accessStatus.textContent = 'Access granted. Redirecting you to Home…';
    accessInput.value = '';
    window.dispatchEvent(new Event('skillearn-access-updated'));
    document.body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = 'dashboard.html'; }, 260);
  });
  renderAccessStatus();

  renderSubscriptionStatus();
})();
