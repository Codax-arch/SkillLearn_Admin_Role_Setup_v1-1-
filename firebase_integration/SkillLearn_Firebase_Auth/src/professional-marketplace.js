(() => {
  'use strict';
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || '') || fallback; } catch { return fallback; } };
  const accountEmail = String(localStorage.getItem('skillearn_active_account') || '').trim().toLowerCase();
  const accounts = read('skillearn_accounts', {});
  const legacy = read('skillearn_account', {});
  const account = accounts?.[accountEmail] || legacy || {};
  const name = String(account.name || account.username || 'Learner').trim();
  const initials = name.split(/\s+/).slice(0,2).map(x => x[0] || '').join('').toUpperCase() || 'SL';
  const escapeHTML = v => String(v ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

  document.querySelectorAll('[data-pro-name]').forEach(el => el.textContent = name);
  document.querySelectorAll('[data-pro-initials]').forEach(el => el.textContent = initials);
  document.querySelectorAll('[data-portfolio-name]').forEach(el => el.textContent = `${name}'s portfolio`);

  const bio = String(account.bio || '').trim();
  document.querySelectorAll('[data-pro-bio]').forEach(el => { if (bio) el.textContent = bio; });
  const location = String(account.location || '').trim();
  document.querySelectorAll('[data-pro-location]').forEach(el => { if (location) el.textContent = location; });

  const submissions = read('skillearn_practical_submissions_v1', []);
  const own = Array.isArray(submissions) ? submissions.filter(x => String(x.userEmail || '').trim().toLowerCase() === accountEmail) : [];
  const grid = document.getElementById('professionalPortfolioGrid');
  if (!grid) return;
  if (!own.length) {
    grid.innerHTML = `<article class="professional-portfolio-empty"><div class="empty-portfolio-icon"><i class="fa-solid fa-folder-open"></i></div><span class="section-kicker">NO PROJECTS YET</span><h3>Your professional portfolio starts with practical work.</h3><p>Complete a SkillLearn practical challenge and submit your work. Submitted evidence will be available here for your account, while public publishing and verification remain separate review steps.</p><a class="btn btn-primary" href="challenges.html">Start a practical challenge <i class="fa-solid fa-arrow-right"></i></a></article>`;
    return;
  }
  grid.innerHTML = own.map(item => {
    const course = escapeHTML(item.course || 'SkillLearn project');
    const lesson = escapeHTML(item.lesson || 'Practical project');
    const status = escapeHTML(item.status || 'submitted');
    const feedback = item.feedback ? `<p class="portfolio-item-feedback"><i class="fa-solid fa-message"></i> ${escapeHTML(item.feedback)}</p>` : '';
    const attachment = item.fileName ? `<span><i class="fa-solid fa-paperclip"></i> ${escapeHTML(item.fileName)}</span>` : `<span><i class="fa-solid fa-file-lines"></i> Written evidence</span>`;
    return `<article class="professional-portfolio-item"><div class="portfolio-item-top"><span class="portfolio-item-icon"><i class="fa-solid fa-folder"></i></span><span class="portfolio-status">${status}</span></div><span class="section-kicker">${course}</span><h3>${lesson}</h3><p>${escapeHTML(item.response || 'Practical evidence submitted through SkillLearn.')}</p><div class="portfolio-item-meta">${attachment}<span><i class="fa-solid fa-clock"></i> ${item.submittedAt ? new Date(item.submittedAt).toLocaleDateString() : 'Recently submitted'}</span></div>${feedback}</article>`;
  }).join('');
})();
