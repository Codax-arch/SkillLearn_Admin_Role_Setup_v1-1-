/* ===================== SKILLEARN APP LOGIC ===================== */
(() => {
  'use strict';

  let deferredAIInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredAIInstallPrompt = event;
    document.querySelectorAll('.slai-install-app').forEach(button => { button.hidden = false; button.title = 'Install SL AI as a desktop app'; });
  });
  window.addEventListener('appinstalled', () => {
    deferredAIInstallPrompt = null;
    document.querySelectorAll('.slai-install-app').forEach(button => { button.hidden = true; });
  });

  const SKILLEARN_NAVIGATION = [
    { id:'home', label:'Home', url:'dashboard.html', keys:['home','home page','dashboard','main page'] },
    { id:'courses', label:'Courses', url:'courses.html', keys:['courses','course page','learning page','my courses'] },
    { id:'challenges', label:'Challenges', url:'challenges.html', keys:['challenges','challenge tab','challenge page','challenge'] },
    { id:'marketplace', label:'Marketplace', url:'marketplace.html', keys:['marketplace','market place','skills marketplace'] },
    { id:'browse-professionals', label:'Explore Professionals', url:'browse-professionals.html', keys:['explore professionals','professionals','browse professionals','find professionals'] },
    { id:'instructor', label:'Instructor', url:'instructor.html', keys:['instructor','instructors','teach'] },
    { id:'profile', label:'Profile', url:'profile.html', keys:['profile','my profile','my portfolio','certificates'] },
    { id:'settings', label:'Account Settings', url:'account-settings.html', keys:['settings','account settings','account'] },
    { id:'notifications', label:'Notifications', url:'notifications.html', keys:['notifications','notification'] },
    { id:'phone', label:'Phone Number settings', url:'settings-phone.html', keys:['phone number','change phone','update phone'] },
    { id:'email', label:'Email settings', url:'settings-email.html', keys:['email settings','change email','update email'] },
    { id:'subscription', label:'Subscription', url:'pricing.html', keys:['subscription','pricing','membership'] },
    { id:'marketplace-create', label:'Create Marketplace Listing', url:'marketplace-create.html', keys:['create marketplace listing','create listing','sell a product','offer a service','post a marketplace listing'] },
    { id:'jobs', label:'Jobs', url:'jobs.html', keys:['jobs','job posts','find work','post a job'] },
    { id:'services', label:'My Services', url:'service-create.html', keys:['my services','advertise your skills','advertise skills','services'] },
    { id:'projects', label:'My Projects', url:'projects.html', keys:['my projects','projects','engagements'] },
    { id:'marketplace-transactions', label:'Marketplace Transactions', url:'marketplace-transactions.html', keys:['transactions','marketplace transactions','payment records'] },
    { id:'messages', label:'Messages', url:'messages.html', keys:['messages','private chat','chat'] },
    { id:'verification', label:'Verification', url:'verification.html', keys:['verification','verify my skill'] },
    { id:'help', label:'Help & Support', url:'help.html', keys:['help','support','help and support'] }
  ];

  const KEY = {
    accounts: 'skillearn_accounts',
    active: 'skillearn_active_account',
    legacy: 'skillearn_account',
    logged: 'skillearn_logged_in',
    onboarding: 'skillearn_onboarding_complete',
    newUser: 'skillearn_new_user',
    settings: 'skillearn_account_settings',
    ai: 'skillearn_ai_position',
    aiChats: 'skillearn_ai_chats',
    aiMemory: 'skillearn_ai_memory',
    aiGreeting: 'skillearn_ai_greeting_pending'
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const normalizeEmail = v => String(v || '').trim().toLowerCase();
  const normalizePhone = v => String(v || '').trim().replace(/[\s().-]/g, '');
  const looksLikePhone = v => { const n = normalizePhone(v); return /^\+?\d{7,15}$/.test(n); };
  const accountMatchesIdentifier = (account, identifier) => {
    const raw = String(identifier || '').trim();
    if (!raw) return false;
    if (looksLikePhone(raw)) return normalizePhone(account?.phone) === normalizePhone(raw);
    return normalizeEmail(account?.email) === normalizeEmail(raw);
  };
  const normalizeUsername = v => String(v || '').trim().toLowerCase().replace(/^@+/, '');
  const usernameFromName = v => normalizeUsername(v).replace(/\s+/g, '.').replace(/[^a-z0-9._-]/g, '').replace(/^[._-]+|[._-]+$/g, '').slice(0, 20);
  const esc = v => String(v ?? '');

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || '') || fallback; }
    catch { return fallback; }
  }
  function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  const htmlSafe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const SUBMISSIONS_KEY = 'skillearn_practical_submissions_v1';
  function getSubmissions() { const rows = readJSON(SUBMISSIONS_KEY, []); return Array.isArray(rows) ? rows : []; }
  function saveSubmissions(rows) { writeJSON(SUBMISSIONS_KEY, rows); }
  function activeEmail() { return getActiveEmail(); }
  const MONETIZATION_ENTITLEMENTS_KEY = 'skillearn_course_entitlements_v1';
  const MONETIZATION_SUBSCRIPTIONS_KEY = 'skillearn_subscriptions_v1';
  const GLOBAL_ACCESS_KEY = 'skillearn_global_access_v1';
  const GLOBAL_ACCESS_KEYWORD = 'codaxisawesome';
  function hasGlobalAccess(email = activeEmail()) {
    const target = normalizeEmail(email);
    if (!target) return false;
    const record = readJSON(GLOBAL_ACCESS_KEY, null);
    return !!record && normalizeEmail(record.userEmail) === target && record.active === true;
  }
  function hasCourseAccess(courseName, email = activeEmail()) {
    const target = normalizeEmail(email);
    if (!target || !courseName) return false;
    if (hasGlobalAccess(target)) return true;
    const now = Date.now();
    const purchases = readJSON(MONETIZATION_ENTITLEMENTS_KEY, []);
    const hasPurchase = Array.isArray(purchases) && purchases.some(row =>
      normalizeEmail(row?.userEmail) === target && row?.course === courseName && row?.status === 'paid' &&
      Number.isFinite(Date.parse(row?.accessUntil || '')) && Date.parse(row.accessUntil) > now
    );
    if (hasPurchase) return true;
    const subscriptions = readJSON(MONETIZATION_SUBSCRIPTIONS_KEY, []);
    return Array.isArray(subscriptions) && subscriptions.some(row =>
      normalizeEmail(row?.userEmail) === target && row?.status === 'active' &&
      ['monthly','annual'].includes(row?.plan) && Number.isFinite(Date.parse(row?.expiresAt || '')) && Date.parse(row.expiresAt) > now
    );
  }
  function formatShortDate(value) { try { return new Date(value).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}); } catch { return 'Recently'; } }
  function statusLabel(status) { return status === 'reviewed' ? 'Reviewed' : status === 'submitted' ? 'Awaiting review' : 'Draft'; }
  const NOTIFICATIONS_KEY = 'skillearn_notifications_v1';
  const CERTIFICATES_KEY = 'skillearn_certificates_v1';
  const SUPPORT_KEY = 'skillearn_support_tickets_v1';
  function getNotifications() {
    const stored = readJSON(NOTIFICATIONS_KEY, []);
    if (!Array.isArray(stored)) return [];
    // Repair duplicates left by earlier builds: one notification per account and
    // exact message, keeping the newest copy so repeated announcements cannot spam.
    const seen = new Set();
    const unique = stored.filter(item => {
      if (!item || typeof item !== 'object') return false;
      const key = [normalizeEmail(item.userEmail), String(item.title || '').trim().toLowerCase(), String(item.message || '').trim().toLowerCase()].join('::');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (unique.length !== stored.length) writeJSON(NOTIFICATIONS_KEY, unique.slice(0, 500));
    return unique;
  }
  function unreadNotificationCount(email = activeEmail()) { return getNotifications().filter(n => normalizeEmail(n.userEmail) === normalizeEmail(email) && !n.read).length; }
  function addNotification(email, title, message, href = 'notifications.html', type = 'info') {
    const target = normalizeEmail(email);
    const account = getAccounts()[target];
    if (!target || account?.notifications === false) return;
    const rows = getNotifications();
    const titleKey = String(title || '').trim().toLowerCase();
    const messageKey = String(message || '').trim().toLowerCase();
    const alreadyExists = rows.some(item => normalizeEmail(item.userEmail) === target && String(item.title || '').trim().toLowerCase() === titleKey && String(item.message || '').trim().toLowerCase() === messageKey);
    if (alreadyExists) return;
    rows.unshift({id:`ntf_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,userEmail:target,title:String(title || ''),message:String(message || ''),href,type,createdAt:new Date().toISOString(),read:false});
    writeJSON(NOTIFICATIONS_KEY, rows.slice(0,500));
  }
  function getCertificates() { const rows = readJSON(CERTIFICATES_KEY, []); return Array.isArray(rows) ? rows : []; }
  function saveCertificates(rows) { writeJSON(CERTIFICATES_KEY, rows); }
  function certificateCourseRows(course) {
    const groups = window.SKILLEARN_CHALLENGES?.[course] || [];
    return groups.flatMap(group => (group.lessons || []).map(lesson => ({course, lesson})));
  }
  function challengeStateKey(course, lesson, email = activeEmail()) {
    return `skillearn_challenge_work_${slugifyCourse(email || 'guest')}_${slugifyCourse(course)}_${slugifyCourse(lesson)}`;
  }
  function maybeAwardCourseCertificate(course, learnerEmail = activeEmail()) {
    const targetEmail = normalizeEmail(learnerEmail);
    const lessons = certificateCourseRows(course);
    if (!lessons.length || !targetEmail) return null;
    const states = lessons.map(item => readJSON(challengeStateKey(course, item.lesson, targetEmail), {}));
    const completed = states.filter(state => state.status === 'done').length;
    const scored = states.filter(state => typeof state.score === 'number');
    const average = scored.length ? scored.reduce((sum, state) => sum + state.score, 0) / scored.length : 0;
    const reviewedProject = getSubmissions().some(item => normalizeEmail(item.userEmail) === targetEmail && item.course === course && item.status === 'reviewed');
    if (completed !== lessons.length || average < 80 || !reviewedProject) return null;
    const certificates = getCertificates();
    let certificate = certificates.find(item => normalizeEmail(item.userEmail) === targetEmail && item.course === course);
    if (!certificate) {
      const account = getAccounts()[targetEmail] || {};
      certificate = {id:`SL-${course.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,5)}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`,userEmail:targetEmail,learnerName:account.name || 'Learner',course,issuedAt:new Date().toISOString(),lessonCount:lessons.length,assessmentAverage:Math.round(average),status:'preview'};
      certificates.unshift(certificate); saveCertificates(certificates);
      addNotification(activeEmail(), 'Certificate criteria completed', `You met the current ${course} certificate criteria. Your certificate is saved in Profile for preview; public verification activates after the secure backend is connected.`, 'profile.html#certificates', 'success');
    }
    return certificate;
  }

  function getAccounts() {
    const accounts = readJSON(KEY.accounts, {});
    if (accounts && typeof accounts === 'object' && !Array.isArray(accounts) && Object.keys(accounts).length) return accounts;
    const legacy = readJSON(KEY.legacy, null);
    if (legacy?.email) {
      const migrated = { [normalizeEmail(legacy.email)]: legacy };
      writeJSON(KEY.accounts, migrated);
      return migrated;
    }
    return {};
  }
  function saveAccounts(accounts) { writeJSON(KEY.accounts, accounts); }
  function usernameTaken(username, exceptIdentifier = '') {
    const wanted = normalizeUsername(username);
    const except = normalizeEmail(exceptIdentifier);
    const exceptPhone = normalizePhone(exceptIdentifier);
    return Object.values(getAccounts()).some(a =>
      normalizeUsername(a?.username) === wanted &&
      normalizeEmail(a?.email) !== except &&
      normalizePhone(a?.phone) !== exceptPhone
    );
  }
  function accountKey(account) {
    const email = normalizeEmail(account?.email);
    if (email) return email;
    const phone = normalizePhone(account?.phone);
    return phone ? `phone:${phone}` : '';
  }
  function getActiveAccountKey() { return String(localStorage.getItem(KEY.active) || '').trim(); }
  function getActiveEmail() {
    const account = getAccounts()[getActiveAccountKey()];
    return normalizeEmail(account?.email || account?.phone || '');
  }
  function getAccount() {
    const key = getActiveAccountKey();
    return key ? (getAccounts()[key] || null) : null;
  }
  function setAccount(account, oldIdentifier) {
    const accounts = getAccounts();
    const key = accountKey(account);
    if (!key) return null;
    const oldEmail = normalizeEmail(oldIdentifier);
    const oldPhoneKey = `phone:${normalizePhone(oldIdentifier)}`;
    if (oldEmail && oldEmail !== normalizeEmail(account.email)) delete accounts[oldEmail];
    if (oldIdentifier && oldPhoneKey !== key && accounts[oldPhoneKey]) delete accounts[oldPhoneKey];
    accounts[key] = account;
    saveAccounts(accounts);
    localStorage.setItem(KEY.active, key);
    localStorage.setItem(KEY.logged, 'true');
    return account;
  }
  function updateAccount(patch) {
    const current = getAccount();
    if (!current) return null;
    return setAccount({ ...current, ...patch }, current.email);
  }
  function isLoggedIn() { return localStorage.getItem(KEY.logged) === 'true' && !!getAccount(); }
  function setLoggedIn(account) {
    localStorage.setItem(KEY.active, accountKey(account));
    localStorage.setItem(KEY.logged, 'true');
  }
  function logout() {
    localStorage.removeItem(KEY.active);
    localStorage.removeItem(KEY.logged);
    localStorage.removeItem(KEY.newUser);
    try { const auth = window.firebase?.apps?.length ? window.firebase.auth() : null; if (auth) auth.signOut().catch(error => console.warn('Firebase sign-out failed:', error)); } catch (_) {}
    goTo('index.html');
  }

  function goTo(url) {
    document.body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = url; }, 260);
  }

  function applyTheme() {
    const settings = readJSON(KEY.settings, {});
    const theme = settings.theme || 'system';
    const dark = theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (settings.font) document.documentElement.dataset.font = settings.font;
    if (settings.fontSize) document.documentElement.dataset.fontSize = settings.fontSize;
    const hasSavedMotionChoice = Object.prototype.hasOwnProperty.call(settings, 'reducedMotion');
    const reducedMotion = hasSavedMotionChoice
      ? (settings.reducedMotion === true || settings.reducedMotion === 'true')
      : !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.dataset.reducedMotion = String(reducedMotion);
  }

  function setupThemeWatcher() {
    applyTheme();
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    media?.addEventListener?.('change', () => {
      const s = readJSON(KEY.settings, {});
      if ((s.theme || 'system') === 'system') applyTheme();
    });
  }

  function toast(message) {
    let el = $('.skillearn-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'skillearn-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function repairPageVisibility() {
    document.body.classList.remove('is-leaving');
    document.body.style.removeProperty('opacity');
  }

  /* =========================================================
     RESPONSIVE SCROLL NAVIGATION
     ---------------------------------------------------------
     The signed-in navbar responds while the user is scrolling:
     down = slide away immediately, up = slide back immediately.
     No delayed timer waits for scrolling to finish.
     ========================================================= */
  /* Continuous cosmic planets: these are page-level background objects so the large
     solar balls stay visible while the document scrolls, instead of belonging to
     a single hero section. */
  function setupContinuousCosmicBackground() {
    const page = currentPage();
    const excluded = new Set(['dashboard', 'index', 'courses', 'challenges']);
    if (excluded.has(page)) return;
    if (document.querySelector('.sk-cosmic-field')) return;
    const field = document.createElement('div');
    field.className = 'sk-cosmic-field';
    field.setAttribute('aria-hidden', 'true');
    field.innerHTML = '<span class="cosmic-orb cosmic-orb-a"></span><span class="cosmic-orb cosmic-orb-b"></span><span class="cosmic-orbit cosmic-orbit-a"></span><span class="cosmic-orbit cosmic-orbit-b"></span><span class="cosmic-starfield"></span>';
    document.body.prepend(field);
    document.body.classList.add('has-celestial-bg');
  }

  function setupSmartHeader() {
    const header = $('.header');
    if (!header) return;

    const TOP_LIMIT = 42;
    const MIN_DELTA = 8;
    let lastY = window.scrollY;
    let hidden = header.classList.contains('nav-hidden');

    const setHeader = (shouldHide) => {
      if (shouldHide === hidden) return;
      hidden = shouldHide;
      header.classList.toggle('nav-hidden', shouldHide);
    };

    const handleScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;

      if (y <= TOP_LIMIT) {
        setHeader(false);
      } else if (Math.abs(delta) >= MIN_DELTA) {
        // Match the responsive Marketplace-style behaviour globally: a clear
        // downward scroll hides the header immediately, while any clear
        // upward scroll reveals it again. There is no extra deep-scroll
        // threshold, so short/medium pages behave consistently too.
        if (delta > 0) setHeader(true);
        else if (delta < 0) setHeader(false);
      }
      lastY = y;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pageshow', () => {
      lastY = window.scrollY;
      setHeader(false);
    });
  }

  function setupNavigationTransitions() {
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href) return;
      if (href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        return;
      }
      if (href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      goTo(url.href);
    });
  }

  function currentPage() {
    const raw = document.body?.dataset.page || location.pathname.split('/').pop().replace('.html', '') || 'index';
    return raw === 'home' ? 'dashboard' : raw;
  }

  const protectedPages = new Set(['dashboard','courses','course','course-learning','instructor','challenges','profile','account-settings','settings-password','settings-email','settings-phone','settings-location','settings-appearance','settings-notifications','settings-privacy','settings-connections','help','notifications','pricing','professional-portfolio','service-create','jobs','job-create','proposal-create','proposals','projects','verification','instructor-application','messages','corporate-dashboard','admin','marketplace-create','marketplace-transactions']);

  function routeGuard() {
    const page = currentPage();
    if (page === 'index' && isLoggedIn()) {
      window.location.replace('dashboard.html');
      return false;
    }
    if (protectedPages.has(page) && !isLoggedIn()) {
      window.location.replace('index.html');
      return false;
    }
    if (page === 'onboarding') {
      const newUser = localStorage.getItem(KEY.newUser) === 'true';
      const complete = localStorage.getItem(KEY.onboarding) === 'true';
      if (!newUser || complete || !isLoggedIn()) {
        window.location.replace(isLoggedIn() ? 'dashboard.html' : 'index.html');
        return false;
      }
    }
    return true;
  }

  function publicHeader() {
    return `<div class="container nav">
      <a class="brand" href="index.html" aria-label="SkillLearn home"><img class="brand-logo" src="skillearn-logo.png" alt=""><span>Skill<span>Learn</span></span></a>
      <div class="nav-actions"><a class="btn btn-ghost" href="signin.html">Sign In</a><a class="btn btn-primary" href="getstarted.html">Get Started</a></div>
    </div>`;
  }

  function signedHeader(account) {
    const page = currentPage();
    const nav = [
      ['dashboard.html','Home','fa-house','dashboard'],
      ['courses.html','Courses','fa-book-open','courses'],
      ['challenges.html','Challenges','fa-bullseye','challenges'],
    ];
    return `<div class="container nav">
      <button class="profile-trigger" type="button" aria-label="Open menu" data-open-drawer><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
      <a class="brand" href="dashboard.html" aria-label="SkillLearn home"><img class="brand-logo" src="skillearn-logo.png" alt=""><span>Skill<span>Learn</span></span></a>
      <nav class="nav-links" aria-label="Main navigation">${nav.map(([href,label,icon,key]) => `<a href="${href}" class="${page===key?'active':''}"><i class="fa-solid ${icon}" aria-hidden="true"></i>${label}</a>`).join('')}</nav>
      <div class="nav-actions"><span class="welcome-name">${esc(account.name || 'Learner')}</span><a class="nav-icon-button support-nav-link" href="help.html" aria-label="Help and support" title="Help & Support"><i class="fa-solid fa-headset" aria-hidden="true"></i></a><a class="nav-icon-button notification-nav-link" href="notifications.html" aria-label="Notifications" title="Notifications"><i class="fa-solid fa-bell" aria-hidden="true"></i><span class="notification-count" data-notification-count hidden></span></a></div>
    </div>`;
  }

  function buildHeader() {
    const host = $('[data-site-header]');
    if (!host) return;
    document.querySelector('.profile-drawer-root')?.remove();
    const account = getAccount();
    host.innerHTML = account && isLoggedIn() ? signedHeader(account) : publicHeader();
    if (account && isLoggedIn()) {
      buildDrawer(account);
      const count = unreadNotificationCount();
      $$('[data-notification-count]').forEach(el => { el.textContent = count > 9 ? '9+' : String(count); el.hidden = count === 0; });
      $$('[data-drawer-notification-count]').forEach(el => { el.textContent = String(count); el.hidden = count === 0; });
    }
  }

  function initials(account) {
    const name = String(account?.name || 'Learner').trim();
    return name.split(/\s+/).slice(0,2).map(x => x[0]).join('').toUpperCase() || 'SL';
  }
  function avatarHTML(account, cls='panel-avatar') {
    return account?.photo ? `<img src="${account.photo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">` : `<span>${esc(initials(account))}</span>`;
  }

  function buildDrawer(account) {
    const page = currentPage();
    const nav = [
      ['dashboard.html','Home','fa-house','dashboard'],
      ['courses.html','Courses','fa-book-open','courses'],
      ['marketplace.html','Marketplace','fa-briefcase','marketplace'],
      ['instructor.html','Instructor','fa-chalkboard-user','instructor'],
      ['challenges.html','Challenges','fa-bullseye','challenges']
    ];
    const root = document.createElement('div');
    root.className = 'profile-drawer-root';
    root.innerHTML = `<div class="profile-backdrop" data-close-drawer></div>
      <aside class="profile-panel" aria-label="Account menu">
        <button class="panel-close" type="button" data-close-drawer aria-label="Close menu"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        <div class="panel-profile-head"><div class="panel-avatar panel-avatar-photo">${avatarHTML(account)}</div><div><b>${esc(account.name || 'Learner')}</b><small>${esc(account.email || '')}</small></div></div>
        <div class="drawer-main-nav" aria-label="Main navigation">
          <span class="drawer-nav-label">NAVIGATION</span>
          ${nav.map(([href,label,icon,key]) => `<a href="${href}" class="drawer-main-link ${page===key?'active':''}"><i class="fa-solid ${icon}" aria-hidden="true"></i><span>${label}</span></a>`).join('')}
        </div>
        <div class="panel-level"><span>LEARNING PROGRESS</span><b>68%</b><div><i style="width:68%"></i></div></div>
        <a href="profile.html"><i class="fa-solid fa-user" aria-hidden="true"></i> Profile</a>
        <a href="notifications.html"><i class="fa-solid fa-bell" aria-hidden="true"></i> Notifications <em data-drawer-notification-count>0</em></a>
        <div class="settings-accordion">
          <button class="settings-accordion-trigger" type="button" aria-expanded="false"><span><i class="fa-solid fa-gear" aria-hidden="true"></i> Account Settings</span><strong><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></strong></button>
          <div class="settings-accordion-menu"><a href="account-settings.html"><i class="fa-solid fa-sliders"></i><span>All settings</span></a><a href="settings-password.html"><i class="fa-solid fa-shield-halved"></i><span>Password & Security</span></a><a href="settings-email.html"><i class="fa-solid fa-envelope"></i><span>Email</span></a><a href="settings-phone.html"><i class="fa-solid fa-phone"></i><span>Phone Number</span></a><a href="settings-location.html"><i class="fa-solid fa-location-dot"></i><span>Location</span></a><a href="settings-appearance.html"><i class="fa-solid fa-palette"></i><span>Appearance</span></a><a href="settings-notifications.html"><i class="fa-solid fa-bell"></i><span>Notifications</span></a><a href="settings-privacy.html"><i class="fa-solid fa-user-shield"></i><span>Privacy</span></a><a href="settings-connections.html"><i class="fa-solid fa-link"></i><span>Connected Accounts</span></a><a href="pricing.html"><i class="fa-solid fa-tags"></i><span>Subscription</span></a></div>
        </div>
        <div class="drawer-theme"><span><i class="fa-solid fa-circle-half-stroke" aria-hidden="true"></i> Theme</span><div class="theme-choice-group"><button type="button" data-theme-choice="light" aria-label="Light"><i class="fa-solid fa-sun"></i></button><button type="button" data-theme-choice="dark" aria-label="Dark"><i class="fa-solid fa-moon"></i></button><button type="button" data-theme-choice="system" aria-label="System"><i class="fa-solid fa-desktop"></i></button></div></div>
        <button class="panel-signout" type="button" data-signout><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button>
      </aside>`;
    document.body.appendChild(root);

    const panel = $('.profile-panel', root);
    const backdrop = $('.profile-backdrop', root);
    const open = () => { root.classList.add('open'); backdrop.classList.add('open'); panel.classList.add('open'); document.documentElement.classList.add('drawer-open'); document.body.classList.add('profile-drawer-open'); };
    const close = () => { root.classList.remove('open'); backdrop.classList.remove('open'); panel.classList.remove('open'); document.documentElement.classList.remove('drawer-open'); document.body.classList.remove('profile-drawer-open'); };
    $$('[data-open-drawer]').forEach(btn => btn.addEventListener('click', open));
    $$('[data-close-drawer]', root).forEach(btn => btn.addEventListener('click', close));

    // The drawer closes from ANYWHERE outside the panel. This is deliberately
    // attached to the document so taps on the header, page content, cosmic
    // background, cards and mobile interface are all treated as outside taps.
    const outsideClose = (event) => {
      if (!root.classList.contains('open')) return;
      const target = event.target;
      if (panel.contains(target)) return;
      if (target?.closest?.('[data-open-drawer]')) return;
      close();
    };
    document.addEventListener('pointerdown', outsideClose, true);
    document.addEventListener('click', outsideClose, true);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && root.classList.contains('open')) close();
    });

    $('[data-signout]', root).addEventListener('click', logout);

    const trigger = $('.settings-accordion-trigger', root);
    const menu = $('.settings-accordion-menu', root);
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!expanded));
      trigger.classList.toggle('expanded', !expanded);
      menu.classList.toggle('open', !expanded);
      menu.style.maxHeight = !expanded ? `${menu.scrollHeight}px` : '0px';
    });
    $$('.settings-accordion-menu a', root).forEach(a => a.addEventListener('click', close));
    $$('[data-theme-choice]', root).forEach(btn => btn.addEventListener('click', () => {
      const s = readJSON(KEY.settings, {}); s.theme = btn.dataset.themeChoice; writeJSON(KEY.settings, s); applyTheme();
      $$('.theme-choice-group button', root).forEach(b => b.classList.toggle('active', b === btn));
    }));
  }

  function buildAI() {
    if ($('.ai-float')) return;
    const account = getAccount();
    if (!account) return;
    const emailKey = normalizeEmail(account.email);
    const allChats = readJSON(KEY.aiChats, {});
    const oldData = allChats[emailKey];
    const now = () => Date.now();
    const makeConversation = () => ({ id: `slai-${now().toString(36)}-${Math.random().toString(36).slice(2,8)}`, title: 'New chat', createdAt: now(), updatedAt: now(), messages: [] });
    let conversations;
    if (Array.isArray(oldData) && oldData.some(item => item && Array.isArray(item.messages))) {
      conversations = oldData;
    } else if (Array.isArray(oldData)) {
      // Preserve the legacy single-thread history instead of discarding it.
      conversations = oldData.length ? [{ id:`slai-migrated-${now().toString(36)}`, title:String(oldData.find(m=>m.role==='user')?.text || 'Previous chat').slice(0,54), createdAt:oldData[0]?.time || now(), updatedAt:oldData.at(-1)?.time || now(), messages:oldData.map(m=>({id:`m-${m.time||now()}-${Math.random().toString(36).slice(2,5)}`,role:m.role==='bot'?'assistant':'user',content:String(m.text||''),createdAt:m.time||now()})) }] : [];
    } else conversations = oldData && Array.isArray(oldData.conversations) ? oldData.conversations : [];
    conversations = conversations.filter(c=>c && typeof c==='object' && Array.isArray(c.messages));
    let activeId = conversations.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0]?.id || null;
    let busy = false;
    let sidebarCollapsed = false;
    let currentView = 'chat';
    let searchTerm = '';
    let lastFailedPrompt = '';
    const float = document.createElement('button');
    float.className = 'ai-float'; float.type = 'button'; float.setAttribute('aria-label','Open AI');
    float.innerHTML = `<span class="ai-spark"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></span><span class="ai-float-label">AI</span>`;
    const popup = document.createElement('section'); popup.className='ai-popup slai-app'; popup.setAttribute('aria-label','SL AI assistant');
    popup.innerHTML = `
      <aside class="slai-sidebar" aria-label="SL AI navigation">
        <div class="slai-brand-row"><div class="slai-brand-mark" aria-hidden="true">SL</div><div class="slai-brand-copy"><strong>SL AI</strong><small>Your learning assistant</small></div><button type="button" class="slai-icon-btn slai-collapse" aria-label="Collapse sidebar" title="Collapse sidebar"><i class="fa-solid fa-sidebar" aria-hidden="true"></i></button></div>
        <button type="button" class="slai-nav-btn slai-new-chat"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i><span>New Chat</span><kbd>＋</kbd></button>
        <button type="button" class="slai-nav-btn slai-search-open"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span>Search Chats</span><kbd>⌘K</kbd></button>
        <div class="slai-nav-group"><button type="button" class="slai-nav-btn" data-slai-view="images"><i class="fa-regular fa-images" aria-hidden="true"></i><span>Images</span></button><button type="button" class="slai-nav-btn" data-slai-view="schedule"><i class="fa-regular fa-calendar" aria-hidden="true"></i><span>Schedule</span></button><button type="button" class="slai-nav-btn" data-slai-view="library"><i class="fa-solid fa-book-open" aria-hidden="true"></i><span>Library</span></button></div>
        <div class="slai-recent-head"><span>Recent Chats</span><button type="button" class="slai-icon-btn slai-refresh" aria-label="Refresh recent chats" title="Refresh"><i class="fa-solid fa-rotate" aria-hidden="true"></i></button></div>
        <div class="slai-recent-list" role="list"></div>
        <div class="slai-sidebar-footer"><span class="slai-avatar">${escapeAIHTML((account.username||account.name||'L').trim().slice(0,1).toUpperCase())}</span><div><strong>${escapeAIHTML(account.username||account.name||'Learner')}</strong><small>SkillLearn account</small></div><button type="button" class="slai-icon-btn slai-close" aria-label="Close SL AI" title="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
      </aside>
      <div class="slai-main"><header class="slai-topbar"><button type="button" class="slai-icon-btn slai-mobile-menu" aria-label="Open sidebar" title="Open sidebar"><i class="fa-solid fa-bars" aria-hidden="true"></i></button><button type="button" class="slai-icon-btn slai-expand-sidebar" aria-label="Expand sidebar" title="Expand sidebar"><i class="fa-solid fa-sidebar" aria-hidden="true"></i></button><div class="slai-top-title"><strong>SL AI</strong><span class="slai-status"><i></i> Learning assistant</span></div><div class="slai-top-actions"><button type="button" class="slai-icon-btn slai-install-app" aria-label="Install AI app" title="Install AI as a desktop app" hidden><i class="fa-solid fa-download" aria-hidden="true"></i></button><button type="button" class="slai-icon-btn slai-toggle-size" aria-label="Expand AI workspace" title="Expand AI workspace"><svg class="slai-size-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/></svg></button><button type="button" class="slai-icon-btn slai-top-new" aria-label="New chat" title="New chat"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i></button><button type="button" class="slai-icon-btn slai-minimize" aria-label="Close AI popup" title="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div></header>
        <main class="slai-stage"><div class="slai-view-head" hidden></div><div class="slai-messages" aria-live="polite" aria-relevant="additions text"></div></main>
        <footer class="slai-composer-wrap"><div class="slai-attachment-list" aria-live="polite" hidden></div><div class="slai-composer-box"><button type="button" class="slai-tools-toggle" aria-label="Open attachments and voice tools" aria-expanded="false" title="Add photos, files, or voice"><i class="fa-solid fa-plus" aria-hidden="true"></i></button><div class="slai-composer-tools" aria-label="Attachment tools"><button type="button" class="slai-attach-image" aria-label="Add image" title="Add image"><i class="fa-regular fa-image" aria-hidden="true"></i><span>Image</span></button><button type="button" class="slai-attach-file" aria-label="Add file" title="Add file"><i class="fa-solid fa-paperclip" aria-hidden="true"></i><span>File</span></button><button type="button" class="slai-take-photo" aria-label="Take photo of a screen or page" title="Take photo of a screen or page"><i class="fa-solid fa-camera" aria-hidden="true"></i><span>Take photo of screen</span></button></div><textarea class="slai-composer" rows="1" placeholder="Message SL AI" aria-label="Message SL AI"></textarea><button type="button" class="slai-voice-record" aria-label="Record voice message" title="Record voice message"><i class="fa-solid fa-microphone" aria-hidden="true"></i></button><button type="button" class="slai-send" aria-label="Send message" title="Send message"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button><input class="slai-image-input" type="file" accept="image/*" multiple hidden><input class="slai-file-input" type="file" accept="*/*" multiple hidden></div><div class="slai-composer-note">SL AI can make mistakes. Check important information.</div></footer>
      </div>
      <div class="slai-mobile-scrim" hidden></div>
      <section class="slai-search-panel" aria-label="Search conversations" hidden><div class="slai-search-dialog"><div class="slai-search-head"><strong>Search chats</strong><button type="button" class="slai-icon-btn slai-search-close" aria-label="Close search"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="slai-search-field"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="search" placeholder="Search titles and messages…" aria-label="Search saved conversations"></div><div class="slai-search-results"></div><small class="slai-search-foot">Searches conversations saved to this SkillLearn account on this device.</small></div></section>`;
    document.body.append(float,popup);
    // Eight discreet edge/corner hit areas allow resizing without shrinking the composer below usable dimensions.
    const resizeHandles=[['n','ns-resize'],['e','ew-resize'],['s','ns-resize'],['w','ew-resize'],['ne','nesw-resize'],['nw','nwse-resize'],['se','nwse-resize'],['sw','nesw-resize']];
    resizeHandles.forEach(([edge,cursor])=>{const handle=document.createElement('div');handle.className=`slai-resize-handle slai-resize-${edge}`;handle.dataset.resizeEdge=edge;handle.setAttribute('aria-hidden','true');handle.style.cursor=cursor;popup.appendChild(handle);});
    const installAppButton=popup.querySelector('.slai-install-app');
    const aiAlreadyInstalled=window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true;
    installAppButton.hidden=aiAlreadyInstalled;
    const $ai = (selector, root=popup) => root.querySelector(selector);
    const recentList=$ai('.slai-recent-list'), messagesEl=$ai('.slai-messages'), composer=$ai('.slai-composer'), sendBtn=$ai('.slai-send');
    const attachmentList=$ai('.slai-attachment-list'), imageInput=$ai('.slai-image-input'), fileInput=$ai('.slai-file-input'), voiceButton=$ai('.slai-voice-record'), takePhotoButton=$ai('.slai-take-photo');
    let pendingAttachments=[]; let mediaRecorder=null; let voiceChunks=[];
    const searchPanel=$ai('.slai-search-panel'), searchInput=$ai('.slai-search-field input'), searchResults=$ai('.slai-search-results');
    const activeConversation=()=>conversations.find(c=>c.id===activeId)||null;
    function persist(){
      const store=readJSON(KEY.aiChats,{});
      store[emailKey]=conversations.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,100);
      writeJSON(KEY.aiChats,store);
    }
    function escapeAIHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
    function markdownSafe(value){
      let s=escapeAIHTML(value);
      s=s.replace(/```([\w-]*)\n([\s\S]*?)```/g,(_,lang,code)=>`<pre><code${lang?` class="language-${escapeAIHTML(lang)}"`:''}>${code.replace(/\n$/,'')}</code></pre>`);
      s=s.replace(/`([^`\n]+)`/g,'<code>$1</code>');
      s=s.replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^# (.+)$/gm,'<h1>$1</h1>');
      s=s.replace(/^\s*[-*] (.+)$/gm,'<li>$1</li>').replace(/(?:<li>[\s\S]*?<\/li>\n?)+/g,m=>`<ul>${m}</ul>`);
      s=s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
      return s.split(/\n{2,}/).map(part=>/^<(h[1-3]|ul|pre|blockquote)/.test(part.trim())?part:`<p>${part.replace(/\n/g,'<br>')}</p>`).join('');
    }
    function activeView(view){currentView=view; popup.querySelectorAll('[data-slai-view]').forEach(b=>b.classList.toggle('active',b.dataset.slaiView===view)); composer.closest('.slai-composer-wrap').hidden=view!=='chat'; renderView();}
    function renderRecent(){
      recentList.innerHTML='';
      const rows=[...conversations].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).filter(c=>c.messages?.length || c.id===activeId);
      if(!rows.length){recentList.innerHTML='<div class="slai-empty-recent">Your conversations will appear here.</div>';return;}
      rows.forEach(c=>{const item=document.createElement('div');item.className='slai-recent-item'+(c.id===activeId?' active':'');item.setAttribute('role','listitem');item.innerHTML=`<button type="button" class="slai-open-chat" title="${escapeAIHTML(c.title||'New chat')}"><i class="fa-regular fa-message" aria-hidden="true"></i><span>${escapeAIHTML(c.title||'New chat')}</span></button><button type="button" class="slai-delete-chat" aria-label="Delete ${escapeAIHTML(c.title||'conversation')}" title="Delete conversation"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>`;
        item.querySelector('.slai-open-chat').addEventListener('click',()=>{if(busy)return;activeId=c.id;activeView('chat');renderRecent();closeMobileSidebar();});
        item.querySelector('.slai-delete-chat').addEventListener('click',e=>{e.stopPropagation();if(!window.confirm('Delete this conversation? This cannot be undone.'))return;conversations=conversations.filter(x=>x.id!==c.id);if(activeId===c.id)activeId=conversations[0]?.id||null;persist();renderRecent();renderView();});recentList.appendChild(item);});
    }
    function newChat(){if(busy)return;const c=makeConversation();conversations.unshift(c);activeId=c.id;activeView('chat');renderRecent();composer.value='';composer.focus();persist();closeMobileSidebar();}
    function renderView(){
      messagesEl.innerHTML='';
      const viewHead=$ai('.slai-view-head');
      if(currentView==='search'){viewHead.hidden=true;return;}
      if(currentView==='images'){
        viewHead.hidden=true;composer.closest('.slai-composer-wrap').hidden=true;
        const imageConvs=conversations.filter(c=>c.messages?.some(m=>/\b(image|picture|photo|illustration|generated image)\b/i.test(m.content||'')));
        messagesEl.innerHTML=`<div class="slai-feature-state"><div class="slai-feature-icon"><i class="fa-regular fa-images" aria-hidden="true"></i></div><h1>Images</h1><p>${imageConvs.length?'Image-related conversation history is available below.':'There are no saved image results yet.'}</p>${imageConvs.length?`<div class="slai-feature-list">${imageConvs.map(c=>`<button type="button" data-open-conv="${escapeAIHTML(c.id)}"><i class="fa-regular fa-message"></i>${escapeAIHTML(c.title)}</button>`).join('')}</div>`:'<div class="slai-integration-note">AI image generation and image gallery are not connected in this project build.</div>'}</div>`;
        messagesEl.querySelectorAll('[data-open-conv]').forEach(b=>b.addEventListener('click',()=>{activeId=b.dataset.openConv;activeView('chat');renderRecent();}));return;
      }
      if(currentView==='schedule'){
        viewHead.hidden=true;composer.closest('.slai-composer-wrap').hidden=true;
        messagesEl.innerHTML='<div class="slai-feature-state"><div class="slai-feature-icon"><i class="fa-regular fa-calendar" aria-hidden="true"></i></div><h1>Schedule</h1><p>Plan your learning sessions and keep your progress organised.</p><div class="slai-integration-note">A scheduling or reminders service is not configured in the current SkillLearn source, so SL AI cannot create or send reminders yet.</div></div>';return;
      }
      if(currentView==='library'){
        viewHead.hidden=true;composer.closest('.slai-composer-wrap').hidden=true;
        messagesEl.innerHTML='<div class="slai-feature-state"><div class="slai-feature-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></div><h1>Learning Library</h1><p>Explore SkillLearn courses and learning resources already available on the website.</p><button type="button" class="slai-primary-action" data-open-courses><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Open course catalogue</button><div class="slai-integration-note">A separate personal file library is not present in this project build. The existing course catalogue is available.</div></div>';
        $ai('[data-open-courses]').addEventListener('click',()=>goTo('courses.html'));return;
      }
      composer.closest('.slai-composer-wrap').hidden=false;
      const conv=activeConversation();
      if(!conv||!conv.messages?.length){
        messagesEl.innerHTML='<div class="slai-welcome"><div class="slai-welcome-mark"><span>SL</span><i class="fa-solid fa-sparkles" aria-hidden="true"></i></div><h1>What can I help you learn?</h1><p>Your SkillLearn assistant for courses, practice, and building real-world skills.</p><div class="slai-suggestions"><button type="button" data-prompt="Help me create a practical learning plan."><i class="fa-solid fa-route"></i><span><strong>Build a learning plan</strong><small>Break a goal into achievable steps</small></span></button><button type="button" data-prompt="Explain a concept from my current SkillLearn course."><i class="fa-solid fa-graduation-cap"></i><span><strong>Understand a lesson</strong><small>Make a difficult topic clearer</small></span></button><button type="button" data-prompt="Suggest a practical project to build my portfolio."><i class="fa-solid fa-briefcase"></i><span><strong>Build my portfolio</strong><small>Practice with a real-world project</small></span></button></div><div class="slai-connection-note"><i class="fa-solid fa-circle-info"></i> General AI replies require an AI service connection. SL AI can still help navigate existing SkillLearn pages.</div></div>';
        messagesEl.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{if(busy)return;composer.value=b.dataset.prompt;resizeComposer();composer.focus();}));
      } else {
        conv.messages.forEach(m=>appendMessage(m,{persist:false}));
        messagesEl.scrollTop=messagesEl.scrollHeight;
      }
    }
    function appendMessage(message,{persist:shouldPersist=true}={}){
      const row=document.createElement('article');row.className=`slai-message slai-message-${message.role==='assistant'?'assistant':'user'}`;
      const avatar=message.role==='assistant'?'<span class="slai-message-avatar">SL</span>':'';
      row.innerHTML=`${avatar}<div class="slai-message-content"><div class="slai-message-name">${message.role==='assistant'?'SL AI':'You'}</div><div class="slai-message-text">${markdownSafe(message.content||'')}</div></div>`;
      messagesEl.appendChild(row);if(shouldPersist){const c=activeConversation();if(c){c.messages.push(message);c.updatedAt=now();if(c.title==='New chat'&&message.role==='user')c.title=(message.content||'New chat').trim().replace(/\s+/g,' ').slice(0,54)||'New chat';persist();renderRecent();}}return row;
    }
    function renderSearch(){const q=searchTerm.trim().toLowerCase();searchResults.innerHTML='';if(!q){searchResults.innerHTML='<div class="slai-search-empty">Search your saved conversation titles and messages.</div>';return;}const matches=[];conversations.forEach(c=>{const titleMatch=(c.title||'').toLowerCase().includes(q);const msg=c.messages?.find(m=>(m.content||'').toLowerCase().includes(q));if(titleMatch||msg)matches.push({c,excerpt:titleMatch?(c.title||'Conversation'):msg.content});});matches.sort((a,b)=>(b.c.updatedAt||0)-(a.c.updatedAt||0));if(!matches.length){searchResults.innerHTML='<div class="slai-search-empty">No saved conversations match that search.</div>';return;}matches.forEach(({c,excerpt})=>{const btn=document.createElement('button');btn.type='button';btn.className='slai-search-result';btn.innerHTML=`<i class="fa-regular fa-message"></i><span><strong>${escapeAIHTML(c.title||'Conversation')}</strong><small>${escapeAIHTML(String(excerpt).slice(0,120))}</small></span>`;btn.addEventListener('click',()=>{if(busy)return;activeId=c.id;activeView('chat');renderRecent();searchPanel.hidden=true;closeMobileSidebar();});searchResults.appendChild(btn);});}
    function showSearch(){if(busy)return;searchPanel.hidden=false;searchTerm='';searchInput.value='';renderSearch();setTimeout(()=>searchInput.focus(),0);}
    function closeMobileSidebar(){popup.classList.remove('slai-sidebar-open');$ai('.slai-mobile-scrim').hidden=true;}
    function setBusy(value){busy=value;sendBtn.disabled=value;composer.disabled=false;sendBtn.innerHTML=value?'<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>':'<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';sendBtn.setAttribute('aria-label',value?'SL AI is processing':'Send message');sendBtn.title=value?'SL AI is processing':'Send message';}
    function addProcessing(){const row=document.createElement('article');row.className='slai-message slai-message-assistant slai-processing';row.innerHTML='<span class="slai-message-avatar">SL</span><div class="slai-message-content"><div class="slai-message-name">SL AI</div><div class="slai-thinking"><span></span><span></span><span></span><b>Thinking…</b></div></div>';messagesEl.appendChild(row);messagesEl.scrollTop=messagesEl.scrollHeight;return row;}
    function addError(message,prompt){const row=document.createElement('div');row.className='slai-error';row.setAttribute('role','alert');row.innerHTML=`<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i><span>${escapeAIHTML(message)}</span><button type="button" class="slai-retry">Retry</button>`;row.querySelector('.slai-retry').addEventListener('click',()=>{if(busy)return;const c=activeConversation();if(c&&c.messages?.at(-1)?.role==='user'&&c.messages.at(-1).content===prompt)c.messages.pop();persist();renderView();composer.value=prompt;resizeComposer();sendMessage();});messagesEl.appendChild(row);messagesEl.scrollTop=messagesEl.scrollHeight;}
    function navigateFromAI(text){const q=String(text).toLowerCase().replace(/[?!.,]/g,' ').replace(/\s+/g,' ').trim();const special=[['video editing professionals','browse-professionals.html?category=Video%20Editing','Video Editing professionals'],['graphic design professionals','browse-professionals.html?category=Graphic%20Design','Graphic Design professionals'],['web development professionals','browse-professionals.html?category=Web%20Development','Web Development professionals'],['picture editing professionals','browse-professionals.html?category=Picture%20Editing','Picture Editing professionals'],['digital marketing professionals','browse-professionals.html?category=Digital%20Marketing','Digital Marketing professionals'],['data analysis professionals','browse-professionals.html?category=Data%20Analysis','Data Analysis professionals'],['microsoft office professionals','browse-professionals.html?category=Microsoft%20Office','Microsoft Office professionals'],['forex professionals','browse-professionals.html?category=Forex','Forex professionals'],['tailor','browse-professionals.html?category=Tailoring%20%26%20Fashion','Tailoring & Fashion professionals'],['hairstylist','browse-professionals.html?category=Hair%20%26%20Beauty','Hair & Beauty professionals'],['photographer','browse-professionals.html?category=Photography','Photography professionals'],['post a job','marketplace-create.html','Create a Marketplace listing'],['create a listing','marketplace-create.html','Create a Marketplace listing']];for(const [key,url,label] of special)if(q.includes(key))return{url,label};for(const route of SKILLEARN_NAVIGATION||[])if(route.keys.some(k=>q===k||q.includes(k)||(q.includes('take me')&&q.includes(k))))return{url:route.url,label:route.label};return null;}
    async function sendMessage(){
      if(busy)return;const text=composer.value.trim();if(!text&&!pendingAttachments.length)return;
      if(currentView!=='chat')activeView('chat');
      if(!activeConversation()){const c=makeConversation();conversations.unshift(c);activeId=c.id;}
      const conv=activeConversation();const prompt=text || 'Please review the attached file(s).';const outgoingAttachments=pendingAttachments.splice(0);renderPendingAttachments();composer.value='';resizeComposer();
      if(!conv.messages.length)messagesEl.innerHTML='';
      appendMessage({id:`m-${now()}`,role:'user',content:[text, ...outgoingAttachments.map(a=>`[Attachment: ${a.name}]`)].filter(Boolean).join('\n\n'),createdAt:now()});
      setBusy(true);const processing=addProcessing();lastFailedPrompt=prompt;
      try{
        // The project has no AI provider/API configured. First handle supported
        // SkillLearn navigation intents; otherwise use only a real injected adapter.
        const route=navigateFromAI(prompt);
        if(route){await new Promise(resolve=>requestAnimationFrame(()=>resolve()));processing.remove();appendMessage({id:`m-${now()}`,role:'assistant',content:`Opening ${route.label}…`,createdAt:now()});setBusy(false);persist();window.setTimeout(()=>goTo(route.url),250);return;}
        await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
        const adapter=window.SKILLEARN_AI;
        if(!adapter||typeof adapter.sendMessage!=='function')throw new Error('SL AI’s response service is not connected in this project build. Your message has been saved. Connect the existing AI provider/backend to enable generated answers.');
        const result=await adapter.sendMessage({message:prompt,attachments:outgoingAttachments.map(a=>({name:a.name,type:a.type,size:a.size,dataUrl:a.dataUrl})),conversationId:conv.id,history:conv.messages.map(m=>({role:m.role,content:m.content})),account:{email:account.email}});
        const answer=typeof result==='string'?result:(result?.text||result?.content||'');
        if(!answer)throw new Error('SL AI received an empty response. Please retry.');
        processing.remove();appendMessage({id:`m-${now()}`,role:'assistant',content:answer,createdAt:now()});
      }catch(error){processing.remove();addError(error?.message||'Something went wrong. Please try again.',prompt);}
      finally{setBusy(false);persist();renderRecent();composer.focus();}
    }
    function resizeComposer(){composer.style.height='auto';composer.style.height=`${Math.min(composer.scrollHeight,180)}px`;}
    const aiAppMode = new URLSearchParams(window.location.search).get('openAI') === '1' || window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    function openPopup(){popup.classList.add('open');if(aiAppMode){popup.classList.add('ai-popup-fullscreen');document.body.classList.add('ai-fullscreen-open');}else{popup.classList.remove('ai-popup-fullscreen');document.body.classList.remove('ai-fullscreen-open');}float.classList.add('slai-float-hidden');renderRecent();renderView();}
    function closePopup(){popup.classList.remove('open','slai-sidebar-open','slai-tools-open');popup.querySelector('.slai-tools-toggle')?.setAttribute('aria-expanded','false');document.body.classList.remove('ai-fullscreen-open');float.classList.remove('slai-float-hidden');$ai('.slai-mobile-scrim').hidden=true;searchPanel.hidden=true;}
    float.addEventListener('click',openPopup);
    $ai('.slai-install-app').addEventListener('click',async()=>{
      if(deferredAIInstallPrompt){
        try{await deferredAIInstallPrompt.prompt();await deferredAIInstallPrompt.userChoice;}catch(error){console.warn('AI app install prompt was not available.',error);}finally{deferredAIInstallPrompt=null;}
        return;
      }
      if(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true){return;}
      alert('To install AI as a separate desktop window, open your browser menu and choose “Install this site as an app” (Edge) or “Install page as app” (Chrome), then launch SkillLearn from Windows. The app opens directly into AI.');
    });
    $ai('.slai-toggle-size').addEventListener('click',()=>{
      const expanded=!popup.classList.contains('ai-popup-fullscreen');setToolsMenu(false);
      if(expanded){const r=popup.getBoundingClientRect();popup.dataset.compactLeft=String(r.left);popup.dataset.compactTop=String(r.top);['left','top','right','bottom'].forEach(prop=>popup.style.removeProperty(prop));}
      popup.classList.toggle('ai-popup-fullscreen',expanded);document.body.classList.toggle('ai-fullscreen-open',expanded);
      if(!expanded&&popup.dataset.compactLeft!==undefined){const w=Math.max(360,Math.min(760,parseFloat(popup.style.getPropertyValue('--slai-popup-width'))||420)),h=Math.max(390,Math.min(780,parseFloat(popup.style.getPropertyValue('--slai-popup-height'))||540));const left=Math.max(8,Math.min(innerWidth-w-8,Number(popup.dataset.compactLeft)));const top=Math.max(8,Math.min(innerHeight-h-8,Number(popup.dataset.compactTop)));popup.style.setProperty('left',`${left}px`,'important');popup.style.setProperty('top',`${top}px`,'important');popup.style.setProperty('right','auto','important');popup.style.setProperty('bottom','auto','important');}
      const sizeToggle=$ai('.slai-toggle-size');
      sizeToggle.innerHTML=expanded?'<svg class="slai-size-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6"/><path d="M3 9l6-6M21 9l-6-6M3 15l6 6M21 15l-6 6"/></svg>':'<svg class="slai-size-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/></svg>';
      sizeToggle.setAttribute('aria-label',expanded?'Restore AI popup size':'Expand AI workspace');
      sizeToggle.title=expanded?'Restore AI popup size':'Expand AI workspace';
      sizeToggle.hidden=false;sizeToggle.style.setProperty('display','inline-grid','important');sizeToggle.style.setProperty('visibility','visible','important');
    });
    // Resize only the compact popup. Keep the layout usable and restore its prior dimensions after fullscreen.
    const popupSizeKey=`skillearn_slai_popup_size_${emailKey}`;
    const savedPopupSize=readJSON(popupSizeKey,null);
    if(savedPopupSize&&Number.isFinite(savedPopupSize.width)&&Number.isFinite(savedPopupSize.height)){popup.style.setProperty('--slai-popup-width',`${Math.max(360,Math.min(760,savedPopupSize.width))}px`);popup.style.setProperty('--slai-popup-height',`${Math.max(390,Math.min(780,savedPopupSize.height))}px`);popup.classList.add('slai-user-resized');}
    popup.querySelectorAll('[data-resize-edge]').forEach(handle=>handle.addEventListener('pointerdown',event=>{
      if(popup.classList.contains('ai-popup-fullscreen')||innerWidth<=700)return;
      event.preventDefault();event.stopPropagation();
      const edge=handle.dataset.resizeEdge,rect=popup.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;
      const start={left:rect.left,top:rect.top,width:rect.width,height:rect.height,right:rect.right,bottom:rect.bottom};
      const minW=360,minH=390,maxW=Math.min(760,innerWidth-24),maxH=Math.min(780,innerHeight-100);
      handle.setPointerCapture?.(event.pointerId);popup.classList.add('slai-resizing');
      const move=ev=>{
        const dx=ev.clientX-startX,dy=ev.clientY-startY;let width=start.width,height=start.height,left=start.left,top=start.top;
        if(edge.includes('e'))width=Math.max(minW,Math.min(maxW,start.width+dx));
        if(edge.includes('w')){width=Math.max(minW,Math.min(maxW,start.width-dx));left=start.right-width;}
        if(edge.includes('s'))height=Math.max(minH,Math.min(maxH,start.height+dy));
        if(edge.includes('n')){height=Math.max(minH,Math.min(maxH,start.height-dy));top=start.bottom-height;}
        left=Math.max(8,Math.min(innerWidth-width-8,left));top=Math.max(8,Math.min(innerHeight-height-8,top));
        popup.style.setProperty('--slai-popup-width',`${width}px`);popup.style.setProperty('--slai-popup-height',`${height}px`);popup.style.setProperty('left',`${left}px`,'important');popup.style.setProperty('top',`${top}px`,'important');popup.style.setProperty('right','auto','important');popup.style.setProperty('bottom','auto','important');popup.classList.add('slai-user-resized');
      };
      const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);popup.classList.remove('slai-resizing');const r=popup.getBoundingClientRect();writeJSON(popupSizeKey,{width:r.width,height:r.height,left:r.left,top:r.top});};
      window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});window.addEventListener('pointercancel',end,{once:true});
    }));
    $ai('.slai-close').addEventListener('click',closePopup);$ai('.slai-minimize').addEventListener('click',closePopup);
    $ai('.slai-collapse').addEventListener('click',()=>{sidebarCollapsed=true;popup.classList.add('slai-collapsed');});
    $ai('.slai-expand-sidebar').addEventListener('click',()=>{sidebarCollapsed=false;popup.classList.remove('slai-collapsed');});
    $ai('.slai-mobile-menu').addEventListener('click',()=>{popup.classList.add('slai-sidebar-open');$ai('.slai-mobile-scrim').hidden=false;});
    $ai('.slai-mobile-scrim').addEventListener('click',closeMobileSidebar);
    $ai('.slai-new-chat').addEventListener('click',newChat);$ai('.slai-top-new').addEventListener('click',newChat);$ai('.slai-search-open').addEventListener('click',showSearch);$ai('.slai-refresh').addEventListener('click',()=>{renderRecent();persist();});
    popup.querySelectorAll('[data-slai-view]').forEach(b=>b.addEventListener('click',()=>{if(busy)return;activeView(b.dataset.slaiView);closeMobileSidebar();}));
    $ai('.slai-search-close').addEventListener('click',()=>searchPanel.hidden=true);searchInput.addEventListener('input',()=>{searchTerm=searchInput.value;renderSearch();});
    searchPanel.addEventListener('click',e=>{if(e.target===searchPanel)searchPanel.hidden=true;});
    sendBtn.addEventListener('click',sendMessage);composer.addEventListener('input',resizeComposer);composer.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!busy)sendMessage();}});
    function renderPendingAttachments(){attachmentList.innerHTML='';attachmentList.hidden=!pendingAttachments.length;pendingAttachments.forEach((file,index)=>{const chip=document.createElement('span');chip.className='slai-attachment-chip';chip.innerHTML=`<i class="${file.type.startsWith('image/')?'fa-regular fa-image':file.type.startsWith('audio/')?'fa-solid fa-microphone':'fa-solid fa-paperclip'}" aria-hidden="true"></i><span>${escapeAIHTML(file.name)}</span><button type="button" aria-label="Remove ${escapeAIHTML(file.name)}">×</button>`;chip.querySelector('button').addEventListener('click',()=>{pendingAttachments.splice(index,1);renderPendingAttachments();});attachmentList.appendChild(chip);});}
    async function readAttachment(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:file.name,type:file.type||'application/octet-stream',size:file.size,dataUrl:String(reader.result||'')});reader.onerror=()=>reject(new Error(`Could not read ${file.name}`));reader.readAsDataURL(file);});}
    async function addFiles(files){for(const file of Array.from(files||[])){if(file.size>15*1024*1024){alert(`${file.name} is larger than 15 MB. Choose a smaller file.`);continue;}try{pendingAttachments.push(await readAttachment(file));}catch(error){alert(error.message||'Could not read that file.');}}renderPendingAttachments();}
    async function captureScreenPhoto(){
      if(busy)return;
      if(!navigator.mediaDevices?.getDisplayMedia){alert('Screen capture is not supported in this browser. Use a current browser over HTTPS.');return;}
      let stream;
      try{
        // The browser always asks the user to choose and approve the tab, window, or screen.
        stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false});
        const track=stream.getVideoTracks()[0];
        if(!track||track.readyState!=='live')throw new Error('No screen or page was selected.');
        const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
        await video.play();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const width=video.videoWidth||track.getSettings().width||1280, height=video.videoHeight||track.getSettings().height||720;
        if(!width||!height)throw new Error('The selected screen could not be captured.');
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        canvas.getContext('2d').drawImage(video,0,0,width,height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw new Error('Could not create the screenshot. Please try again.');
        await addFiles([new File([blob],`screen-photo-${Date.now()}.png`,{type:'image/png'})]);
      }catch(error){if(error?.name!=='NotAllowedError'&&error?.name!=='AbortError')alert(error?.message||'Could not capture the selected screen. Please try again.');}
      finally{stream?.getTracks().forEach(track=>track.stop());}
    }
    const toolsToggle=$ai('.slai-tools-toggle');
    function setToolsMenu(open){popup.classList.toggle('slai-tools-open',open);toolsToggle.setAttribute('aria-expanded',String(open));toolsToggle.setAttribute('aria-label',open?'Close attachment and voice tools':'Open attachments and voice tools');toolsToggle.title=open?'Close tools':'Add photos, files, or voice';toolsToggle.innerHTML=`<i class="fa-solid ${open?'fa-xmark':'fa-plus'}" aria-hidden="true"></i>`;}
    toolsToggle.addEventListener('click',()=>setToolsMenu(!popup.classList.contains('slai-tools-open')));
    $ai('.slai-attach-image').addEventListener('click',()=>{setToolsMenu(false);imageInput.click();});$ai('.slai-attach-file').addEventListener('click',()=>{setToolsMenu(false);fileInput.click();});takePhotoButton.addEventListener('click',()=>{setToolsMenu(false);captureScreenPhoto();});imageInput.addEventListener('change',()=>{addFiles(imageInput.files);imageInput.value='';});fileInput.addEventListener('change',()=>{addFiles(fileInput.files);fileInput.value='';});
    document.addEventListener('pointerdown',event=>{if(popup.classList.contains('slai-tools-open')&&!event.target.closest('.slai-composer-box'))setToolsMenu(false);});
    voiceButton.addEventListener('click',async()=>{setToolsMenu(false);if(busy)return;if(mediaRecorder&&mediaRecorder.state==='recording'){mediaRecorder.stop();voiceButton.classList.remove('recording');voiceButton.title='Record voice message';voiceButton.setAttribute('aria-label','Record voice message');voiceButton.innerHTML='<i class="fa-solid fa-microphone" aria-hidden="true"></i>';return;}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){alert('Voice recording is not supported by this browser. Try a current browser over HTTPS.');return;}try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});voiceChunks=[];mediaRecorder=new MediaRecorder(stream);mediaRecorder.ondataavailable=e=>{if(e.data?.size)voiceChunks.push(e.data);};mediaRecorder.onstop=async()=>{const blob=new Blob(voiceChunks,{type:mediaRecorder.mimeType||'audio/webm'});stream.getTracks().forEach(track=>track.stop());const ext=(blob.type.split('/')[1]||'webm').split(';')[0];await addFiles([new File([blob],`voice-message-${Date.now()}.${ext}`,{type:blob.type})]);};mediaRecorder.start();voiceButton.classList.add('recording');voiceButton.title='Stop recording';voiceButton.setAttribute('aria-label','Stop voice recording');voiceButton.innerHTML='<i class="fa-solid fa-stop" aria-hidden="true"></i>'; }catch(error){alert('Microphone access was blocked or unavailable. Allow microphone access and try again.');}});
    document.addEventListener('keydown',e=>{if(!popup.classList.contains('open'))return;if(e.key==='Escape'){if(!searchPanel.hidden){searchPanel.hidden=true;return;}if(popup.classList.contains('slai-sidebar-open')){closeMobileSidebar();return;}closePopup();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSearch();}});
    // Preserve the existing desktop floating-launcher drag and saved position.
    const savedPosition=readJSON(KEY.ai,null);if(savedPosition&&Number.isFinite(savedPosition.x)&&Number.isFinite(savedPosition.y)&&innerWidth>760){float.style.left=`${savedPosition.x}px`;float.style.top=`${savedPosition.y}px`;float.style.right='auto';float.style.bottom='auto';}
    let floatDrag=null;let floatWasDragged=false;
    float.addEventListener('pointerdown',e=>{if(innerWidth<=760)return;floatDrag={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,left:float.getBoundingClientRect().left,top:float.getBoundingClientRect().top};floatWasDragged=false;float.setPointerCapture?.(e.pointerId);});
    float.addEventListener('pointermove',e=>{if(!floatDrag)return;const dx=e.clientX-floatDrag.startX,dy=e.clientY-floatDrag.startY;if(Math.abs(dx)+Math.abs(dy)>5)floatWasDragged=true;if(!floatWasDragged)return;const x=Math.max(12,Math.min(innerWidth-float.offsetWidth-12,floatDrag.left+dx));const y=Math.max(82,Math.min(innerHeight-float.offsetHeight-12,floatDrag.top+dy));float.style.left=`${x}px`;float.style.top=`${y}px`;float.style.right='auto';float.style.bottom='auto';});
    float.addEventListener('pointerup',e=>{if(floatDrag&&floatWasDragged)writeJSON(KEY.ai,{x:parseFloat(float.style.left),y:parseFloat(float.style.top)});floatDrag=null;try{float.releasePointerCapture(e.pointerId)}catch{}});
    float.addEventListener('click',e=>{if(floatWasDragged){e.preventDefault();e.stopImmediatePropagation();floatWasDragged=false;}} ,true);
    window.addEventListener('resize',()=>{if(innerWidth<=760){float.style.left='auto';float.style.top='auto';float.style.right='14px';float.style.bottom='calc(16px + env(safe-area-inset-bottom))';}else if(!Number.isFinite(parseFloat(float.style.left))){float.style.right='22px';float.style.bottom='84px';}});
    function showNewUserGreeting(){if(currentPage()!=='dashboard'||localStorage.getItem(KEY.aiGreeting)!=='true')return;localStorage.removeItem(KEY.aiGreeting);window.setTimeout(openPopup,500);}
    // The legacy helper may have been opened from a dashboard greeting; keep that entry point.
    showNewUserGreeting();renderRecent();persist();
    if(new URLSearchParams(window.location.search).get('openAI')==='1') window.setTimeout(openPopup,80);
  }
  function showPasswordMismatch() {
    let modal = document.getElementById('passwordMismatchModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'passwordMismatchModal';
      modal.className = 'sl-modal-backdrop';
      modal.setAttribute('role', 'alertdialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = '<div class="sl-warning-modal"><span class="sl-warning-icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></span><h2>Password does not match</h2><p>Please make sure both password fields contain the same password, then try again.</p><button type="button" class="btn btn-primary" data-close-warning>Try again</button></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close-warning]')) modal.classList.remove('show'); });
    }
    requestAnimationFrame(() => modal.classList.add('show'));
  }
  function showAuthWarning(title, message) {
    let modal = document.getElementById('authWarningModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'authWarningModal';
      modal.className = 'sl-modal-backdrop';
      modal.setAttribute('role', 'alertdialog');
      modal.setAttribute('aria-modal', 'true');
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div class="sl-warning-modal"><span class="sl-warning-icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></span><h2>${htmlSafe(title)}</h2><p>${htmlSafe(message)}</p><button type="button" class="btn btn-primary" data-close-auth-warning>Try again</button></div>`;
    modal.onclick = e => { if (e.target === modal || e.target.closest('[data-close-auth-warning]')) modal.classList.remove('show'); };
    requestAnimationFrame(() => modal.classList.add('show'));
  }
  function showSigninLoader(message = 'Preparing your learning space', submessage = 'Please wait…') {
    let loader = document.getElementById('signinTransitionLoader');
    if (!loader) {
      loader = document.createElement('div');
      loader.id = 'signinTransitionLoader';
      loader.className = 'sl-signin-loader';
      loader.setAttribute('role', 'status');
      loader.innerHTML = `<div class="sl-loader-ring"><span></span><span></span><span></span></div><strong>${htmlSafe(message)}</strong><small>${htmlSafe(submessage)}</small>`;
      document.body.appendChild(loader);
    }
    requestAnimationFrame(() => loader.classList.add('show'));
  }

  function firebaseAuth() {
    try { return window.firebase?.apps?.length ? window.firebase.auth() : null; } catch (_) { return null; }
  }
  function firebaseDb() {
    try { return window.firebase?.apps?.length ? window.firebase.firestore() : null; } catch (_) { return null; }
  }
  function firebaseErrorMessage(error, mode) {
    const code = String(error?.code || '');
    const messages = {
      'auth/email-already-in-use': 'That email already has a SkillLearn account. Please sign in instead.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/weak-password': 'Please choose a stronger password with at least 6 characters.',
      'auth/user-not-found': 'No account was found for that email. Check it or create an account.',
      'auth/wrong-password': 'The email or password is incorrect. Please try again.',
      'auth/invalid-credential': 'The email or password is incorrect. Please try again.',
      'auth/too-many-requests': 'Too many attempts. Wait a little while and try again.',
      'auth/network-request-failed': 'Network error. Check your internet connection and try again.',
      'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Authentication.',
      'permission-denied': 'Firebase blocked the profile write. Publish the provided Firestore security rules, then try again.'
    };
    return messages[code] || (mode === 'signup' ? 'We could not create your account.' : 'We could not sign you in.') + ' ' + (error?.message || 'Please try again.');
  }
  async function persistFirebaseProfile(user, profile) {
    const db = firebaseDb();
    if (!db || !user) return;
    await db.collection('users').doc(user.uid).set({
      uid: user.uid,
      name: String(profile.name || user.displayName || '').slice(0, 100),
      email: normalizeEmail(user.email || profile.email),
      username: String(profile.username || '').slice(0, 25),
      phone: String(profile.phone || '').slice(0, 25),
      bio: String(profile.bio || 'Building my skills one project at a time.').slice(0, 500),
      photo: String(profile.photo || '').slice(0, 2000),
      location: String(profile.location || '').slice(0, 150),
      privacy: profile.privacy || 'standard',
      notifications: profile.notifications !== false,
      updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }
  function setupSignup() {
    const btn = $('#signupButton');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const name = $('input[name="fullName"]')?.value.trim() || '';
      const email = normalizeEmail($('input[name="email"]')?.value);
      const phone = normalizePhone($('input[name="phone"]')?.value);
      const password = $('#signupPassword')?.value || '';
      const confirmPassword = $('#signupConfirmPassword')?.value || '';
      const username = usernameFromName($('input[name="username"]')?.value || name);
      if (!name || !email || !password || !username) return alert('Please provide your name, email address, username, and password. Firebase Email/Password accounts require an email address; phone-only registration is not enabled yet.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return alert('Please enter a valid email address.');
      if (phone && !/^\+?\d{7,15}$/.test(phone)) return alert('Please enter a valid phone number.');
      if (password.length < 6) return alert('Please use a password with at least 6 characters.');
      if (password !== confirmPassword) return showPasswordMismatch();
      if (!/^[a-z0-9._-]{3,20}$/.test(username)) return alert('Username must be 3–20 characters and can contain letters, numbers, dots, underscores or hyphens.');
      const auth = firebaseAuth();
      if (!auth) return alert('Firebase is not initialized on this page. Check firebase-config.js and the Firebase SDK scripts.');
      if (btn.dataset.busy === 'true') return;
      btn.dataset.busy = 'true'; btn.disabled = true;
      try {
        if (usernameTaken(username)) throw new Error('That username is already taken in this browser. Please choose another.');
        const credential = await auth.createUserWithEmailAndPassword(email, password);
        const user = credential.user;
        await user.updateProfile({ displayName: name });
        const account = { name, email, username: '@' + username, bio:'Building my skills one project at a time.', photo:'', phone, location:'', privacy:'standard', notifications:true, connections:false, firebaseUid:user.uid };
        // Never save the password in localStorage. Firebase manages credentials.
        const accounts = getAccounts(); accounts[email] = account; saveAccounts(accounts);
        localStorage.setItem(KEY.active, email); localStorage.setItem(KEY.logged, 'true');
        localStorage.setItem(KEY.newUser, 'true'); localStorage.setItem(KEY.aiGreeting, 'true'); localStorage.removeItem(KEY.onboarding);
        try { await persistFirebaseProfile(user, account); }
        catch (profileError) { console.error('Firebase account created, but profile save failed:', profileError); alert('Your account was created, but your profile could not be saved to Firestore. Ask the project administrator to publish the provided Firestore rules.'); }
        showSigninLoader('Creating your learning space', 'Setting up your account…');
        window.setTimeout(() => goTo('onboarding.html'), 1200);
      } catch (error) {
        const message = error?.message?.startsWith('That username') ? error.message : firebaseErrorMessage(error, 'signup');
        alert(message);
      } finally { btn.dataset.busy = 'false'; btn.disabled = false; }
    });
  }
  function setupSignin() {
    const btn = $('#signinButton');
    btn?.addEventListener('click', async () => {
      const identifier = String($('input[name="identifier"]')?.value || '').trim();
      const password = $('input[type="password"]')?.value || '';
      if (!identifier || !password) return showAuthWarning('Missing sign-in details', 'Enter your email address and password to sign in.');
      if (looksLikePhone(identifier)) return showAuthWarning('Use your email address', 'Phone-number sign-in is not configured yet. Please sign in with the email address attached to your Firebase account.');
      const auth = firebaseAuth();
      if (!auth) return showAuthWarning('Firebase is not ready', 'Check that the Firebase SDK and firebase-config.js are loaded on this page.');
      if (btn.dataset.busy === 'true') return;
      btn.dataset.busy = 'true'; btn.disabled = true;
      try {
        const credential = await auth.signInWithEmailAndPassword(normalizeEmail(identifier), password);
        const user = credential.user;
        const db = firebaseDb();
        let profile = {};
        if (db) {
          try { const doc = await db.collection('users').doc(user.uid).get(); if (doc.exists) profile = doc.data() || {}; }
          catch (readError) { console.warn('Could not load Firestore profile yet:', readError); }
        }
        const account = { name: profile.name || user.displayName || (user.email || '').split('@')[0], email: normalizeEmail(user.email), username: profile.username || '@' + usernameFromName(user.displayName || user.email || 'learner'), bio:profile.bio || 'Building my skills one project at a time.', photo:profile.photo || user.photoURL || '', phone:profile.phone || '', location:profile.location || '', privacy:profile.privacy || 'standard', notifications:profile.notifications !== false, connections:false, firebaseUid:user.uid };
        const accounts = getAccounts(); accounts[account.email] = account; saveAccounts(accounts);
        localStorage.setItem(KEY.active, account.email); localStorage.setItem(KEY.logged, 'true'); localStorage.removeItem(KEY.newUser);
        showSigninLoader(); window.setTimeout(() => goTo('dashboard.html'), 1000);
      } catch (error) { showAuthWarning('Unable to sign in', firebaseErrorMessage(error, 'signin')); }
      finally { btn.dataset.busy = 'false'; btn.disabled = false; }
    });
    $('#forgotPassword')?.addEventListener('click', async e => {
      e.preventDefault();
      const identifier = normalizeEmail($('input[name="identifier"]')?.value);
      if (!identifier || !/^\S+@\S+\.\S+$/.test(identifier)) return alert('Enter your account email address in the sign-in field first.');
      const auth = firebaseAuth();
      if (!auth) return alert('Firebase is not initialized on this page.');
      try { await auth.sendPasswordResetEmail(identifier); alert('If an account exists for that email, Firebase has sent a password-reset message. Check your inbox and spam folder.'); }
      catch (error) { alert(firebaseErrorMessage(error, 'signin')); }
    });
  }

  function setupOnboarding() {
    const slides = $$('.onboarding-slide'), dots = $$('.dot'), next = $('#continueOnboarding'), skip = $('#skipOnboarding');
    if (!slides.length) return;
    let current = 0;
    const show = index => {
      current = Math.max(0,Math.min(index,slides.length-1));
      slides.forEach((s,i)=>s.classList.toggle('active',i===current));
      dots.forEach((d,i)=>d.classList.toggle('active',i===current));
      if(next) next.innerHTML = current===slides.length-1 ? 'Get Started <span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>' : 'Continue <span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>';
    };
    dots.forEach((d,i)=>d.addEventListener('click',()=>show(i)));
    const finish=()=>{const account=getAccount()||{};const goals=$$('#onboardingGoals input:checked').map(input=>input.value);updateAccount({learningGoals:goals,experienceLevel:$('#onboardingExperience')?.value||account.experienceLevel||'beginner',preferredCourse:$('#onboardingCourse')?.value||account.preferredCourse||'',weeklyHours:$('#onboardingHours')?.value||account.weeklyHours||'3-5'});localStorage.setItem(KEY.onboarding,'true');localStorage.removeItem(KEY.newUser);addNotification(activeEmail(),'Your learning plan is ready','Your preferences are saved. Explore the course library to choose your first learning path.','courses.html','success');goTo('dashboard.html');};
    next?.addEventListener('click',()=>current===slides.length-1?finish():show(current+1));
    skip?.addEventListener('click',finish);
    show(0);
  }

  function setupNotificationsPage() {
    if (currentPage() !== 'notifications') return;
    const list = $('#notificationList');
    const markAll = $('#markAllNotifications');
    if (!list) return;
    const render = () => {
      const rows = getNotifications().filter(item => normalizeEmail(item.userEmail) === activeEmail()).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
      const unread = rows.filter(item => !item.read).length;
      const count = $('#notificationsUnread'); if (count) count.textContent = `${unread} unread`;
      if (!rows.length) { list.innerHTML = `<div class="notification-empty"><i class="fa-regular fa-bell-slash"></i><h3>You're all caught up</h3><p>Course milestones, submission updates and instructor feedback will appear here.</p><a class="btn btn-primary" href="courses.html">Explore courses</a></div>`; return; }
      list.innerHTML = rows.map(item => `<article class="notification-item ${item.read?'is-read':'is-unread'}"><span class="notification-symbol"><i class="fa-solid ${item.type==='success'?'fa-circle-check':item.type==='warning'?'fa-triangle-exclamation':'fa-bell'}" aria-hidden="true"></i></span><div class="notification-copy"><h3>${htmlSafe(item.title)}</h3><p>${htmlSafe(item.message)}</p><small>${formatShortDate(item.createdAt)}</small></div><div class="notification-actions">${item.read?'':'<span class="unread-dot" aria-label="Unread"></span>'}<a class="btn btn-ghost" href="${htmlSafe(item.href || 'notifications.html')}" data-open-notification="${htmlSafe(item.id)}">Open</a></div></article>`).join('');
      list.querySelectorAll('[data-open-notification]').forEach(link => link.addEventListener('click', () => { const id=link.dataset.openNotification; writeJSON(NOTIFICATIONS_KEY,getNotifications().map(n=>n.id===id?{...n,read:true}:n)); }));
    };
    markAll?.addEventListener('click', () => { writeJSON(NOTIFICATIONS_KEY,getNotifications().map(n=>normalizeEmail(n.userEmail)===activeEmail()?{...n,read:true}:n)); render(); buildHeader(); toast('All notifications marked as read'); });
    render();
  }

  function setupHelpPage() {
    if (currentPage() !== 'help') return;
    const search = $('#helpSearch');
    const items = $$('.help-faq-item');
    const empty = $('#helpSearchEmpty');
    search?.addEventListener('input', () => { const q=search.value.trim().toLowerCase(); let count=0; items.forEach(item=>{const show=!q||item.textContent.toLowerCase().includes(q);item.hidden=!show;if(show)count++;}); if(empty)empty.hidden=count>0; });
    $('#supportTicketForm')?.addEventListener('submit', e => {
      e.preventDefault(); const subject=$('#supportSubject').value.trim(); const category=$('#supportCategory').value; const details=$('#supportDetails').value.trim();
      if(subject.length<4||details.length<20){toast('Add a clear subject and at least 20 characters of detail.');return;}
      const rows=readJSON(SUPPORT_KEY,[]); const ticket={id:`SLH-${Date.now().toString(36).toUpperCase()}`,userEmail:activeEmail(),userName:getAccount()?.name||'Learner',subject,category,details,status:'open',createdAt:new Date().toISOString()}; rows.unshift(ticket);writeJSON(SUPPORT_KEY,rows);
      addNotification(activeEmail(),'Support request saved',`Your request ${ticket.id} has been saved in this browser. A live support inbox will be available after backend setup.`, 'help.html','success');
      e.target.reset(); const result=$('#supportTicketResult'); if(result){result.hidden=false;result.innerHTML=`<strong>Request ${htmlSafe(ticket.id)} saved.</strong><p>This prototype stores requests in this browser only. It has not been sent to a support team.</p>`;} toast('Support request saved locally');
    });
  }

  function readCourseLearningStats(courseName, email = activeEmail()) {
    const course = COURSE_DATA?.[courseName];
    if (!course) return {total:0, completed:0, percent:0, current:0};
    const total = course.modules.reduce((sum, module) => sum + (module.lessons || []).length, 0);
    const emailSlug = slugifyCourse(email || 'guest');
    const courseSlug = String(courseName).toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const keys = [
      `skillearn_progress_${emailSlug}_${courseSlug}_text`,
      `skillearn_progress_${emailSlug}_${courseSlug}_video`,
      `skillearn_progress_${emailSlug}_${courseSlug}`,
      `skillearn_progress_${courseSlug}`
    ];
    const completedSet = new Set();
    let current = 0;
    keys.forEach(key => {
      const progress = readJSON(key, {});
      (Array.isArray(progress.completed) ? progress.completed : []).forEach(value => {
        const index = Number(value);
        if (Number.isInteger(index) && index >= 0 && index < total) completedSet.add(index);
      });
      const savedCurrent = Number(progress.current);
      if (Number.isInteger(savedCurrent) && savedCurrent >= 0 && savedCurrent < total) current = Math.max(current, savedCurrent);
    });
    const completed = Math.min(completedSet.size, total);
    return {total, completed, percent: total ? Math.round(completed / total * 100) : 0, current};
  }

  function renderProfileLearningStats() {
    const email = activeEmail();
    const courses = typeof COURSE_DATA === 'object' ? Object.entries(COURSE_DATA) : [];
    let completedCourses = 0, totalLessons = 0, completedLessons = 0, completedChallenges = 0, allChallenges = 0;
    const courseStats = courses.map(([name]) => ({name, ...readCourseLearningStats(name, email)}));
    courseStats.forEach(stats => {
      totalLessons += stats.total;
      completedLessons += Math.min(stats.completed, stats.total);
      // A course is completed only when every lesson in that course has been
      // explicitly marked complete. Current text/video progress is merged by
      // lesson index, so watching/marking the same lesson in both modes never
      // inflates the course count.
      if (stats.total > 0 && stats.completed === stats.total) completedCourses++;
    });
    Object.entries(window.SKILLEARN_CHALLENGES || {}).forEach(([course, groups]) => (groups || []).forEach(group => (group.lessons || []).forEach(lesson => {
      allChallenges++;
      const state = readJSON(challengeStateKey(course, lesson, email), {});
      if (state.status === 'done') completedChallenges++;
    })));
    const submissions = getSubmissions().filter(item => normalizeEmail(item.userEmail) === email);
    const reviewed = submissions.filter(item => item.status === 'reviewed').length;
    const certificates = getCertificates().filter(item => normalizeEmail(item.userEmail) === email).length;
    // XP reflects real recorded learning and practical work, rather than a hard-coded demo rank.
    const xp = completedLessons * 10 + completedChallenges * 25 + reviewed * 100;
    const level = Math.floor(xp / 500) + 1;
    const xpIntoLevel = xp % 500;
    const progressPct = totalLessons ? Math.round(completedLessons / totalLessons * 100) : 0;
    const setText = (selector, value) => $$(selector).forEach(el => el.textContent = String(value));
    setText('[data-profile-level]', `LEVEL ${level}`);
    setText('[data-profile-xp]', `${xp.toLocaleString()} XP`);
    setText('[data-profile-level-progress]', `${xpIntoLevel} / 500 XP to next level`);
    setText('[data-profile-progress]', `${progressPct}%`);
    $$('[data-profile-progress-bar]').forEach(el => { el.style.width = `${progressPct}%`; el.parentElement?.setAttribute('aria-valuenow', String(progressPct)); });
    setText('[data-profile-lessons-completed]', completedLessons);
    setText('[data-profile-lessons-remaining]', Math.max(0, totalLessons - completedLessons));
    setText('[data-summary-courses]', completedCourses); setText('[data-summary-projects]', submissions.length); setText('[data-summary-reviewed]', reviewed); setText('[data-summary-certificates]', certificates);
    const achievements = $('#profileAchievements');
    if (achievements) {
      const earned=[];
      if (completedLessons > 0) earned.push(['fa-book-open','First lesson completed']);
      if (completedChallenges > 0) earned.push(['fa-bullseye','First challenge completed']);
      if (submissions.length > 0) earned.push(['fa-folder-open','Portfolio started']);
      if (reviewed > 0) earned.push(['fa-comments','Feedback received']);
      if (completedCourses > 0) earned.push(['fa-graduation-cap','First course completed']);
      achievements.innerHTML = earned.length ? earned.map(([icon,label])=>`<span><i class="fa-solid ${icon}" aria-hidden="true"></i> ${label}</span>`).join('') : '<span class="achievement-empty">Complete a lesson or challenge to unlock your first achievement.</span>';
    }
    return {courseStats, completedCourses, totalLessons, completedLessons, completedChallenges, xp, level, progressPct, submissions};
  }

  function setupDashboardLearningStats() {
    if (currentPage() !== 'dashboard') return;
    const stats = renderProfileLearningStats();
    if (!stats) return;
    const setText = (selector, value) => $$(selector).forEach(el => el.textContent = String(value));
    setText('[data-dashboard-xp]', stats.xp.toLocaleString());
    setText('[data-dashboard-level]', `Level ${stats.level}`);
    setText('[data-dashboard-projects]', stats.submissions.length);
    setText('[data-dashboard-courses]', stats.completedCourses);
    setText('[data-dashboard-courses-label]', `${stats.completedCourses} of ${stats.courseStats.length} courses fully completed`);
    const active = [...stats.courseStats].filter(item => item.total > 0).sort((a,b) => b.percent - a.percent)[0] || {name:'Explore your first course',total:0,completed:0,percent:0};
    setText('[data-dashboard-course-name]', active.name);
    setText('[data-dashboard-course-progress-label]', `${active.completed} of ${active.total} lessons completed`);
    setText('[data-dashboard-course-progress-percent]', `${active.percent}%`);
    $$('[data-dashboard-progress-bar]').forEach(el => { el.style.width = `${active.percent}%`; el.parentElement?.setAttribute('aria-valuenow', String(active.percent)); });
    $$('[data-dashboard-overall-bar]').forEach(el => { el.style.width = `${stats.progressPct}%`; el.parentElement?.setAttribute('aria-valuenow', String(stats.progressPct)); });
    const continueLink = $('[data-dashboard-continue]');
    if (continueLink) continueLink.href = active.total ? `course-learning.html?course=${encodeURIComponent(active.name)}&mode=text` : 'courses.html';
    setText('[data-dashboard-overall-progress]', `${stats.completedLessons} of ${stats.totalLessons} lessons completed`);
    setText('[data-dashboard-overall-percent]', `${stats.progressPct}%`);
    setText('[data-dashboard-goal]', stats.progressPct ? `You're ${stats.progressPct}% through your lessons.` : 'Start with your first lesson.');
  }

  function setupProfile() {
    if (!document.body.classList.contains('profile-page')) return;
    const account = getAccount(); if (!account) return;
    const nameInput=$('#nameInput'), userInput=$('#usernameInput'), bioInput=$('#bioInput');
    const nameEls=$$('[data-profile-name]'), userEls=$$('[data-profile-username]'), bioEls=$$('[data-profile-bio]'), photoEls=$$('[data-profile-photo]');
    nameInput && (nameInput.value=account.name||''); userInput && (userInput.value=account.username||''); bioInput && (bioInput.value=account.bio||'');
    nameEls.forEach(e=>e.textContent=account.name||'Learner'); userEls.forEach(e=>e.textContent=account.username||'@learner'); bioEls.forEach(e=>e.textContent=account.bio||'Building my skills one project at a time.');
    photoEls.forEach(e=>e.innerHTML=account.photo?`<img src="${account.photo}" alt="Profile photo">`:`<span>${esc(initials(account))}</span>`);
    const form=$('#profileForm');
    form?.addEventListener('submit',e=>{e.preventDefault();const name=nameInput.value.trim()||'Learner';const usernameRaw=usernameFromName(userInput.value.trim()||name);if(!/^[a-z0-9._-]{3,20}$/.test(usernameRaw))return alert('Username must be 3–20 characters and can contain letters, numbers, dots, underscores or hyphens.');if(usernameTaken(usernameRaw,getAccount().email))return alert('That username is already taken. Please choose another.');const username='@'+usernameRaw;const bio=bioInput.value.trim()||'Building my skills one project at a time.';updateAccount({name,username,bio});nameEls.forEach(x=>x.textContent=name);userEls.forEach(x=>x.textContent=username);bioEls.forEach(x=>x.textContent=bio);buildHeader();toast('Profile saved');});
    setupPhotoCrop(account, photoEls);
    renderProfilePortfolio();
    renderProfileCertificates();
    renderProfileLearningStats();
  }

  function renderProfileCertificates() {
    const host = $('#profileCertificates');
    if (!host) return;
    const rows = getCertificates().filter(item => normalizeEmail(item.userEmail) === activeEmail()).sort((a,b) => new Date(b.issuedAt)-new Date(a.issuedAt));
    const heading = $('#certificateHeading');
    if (heading) heading.textContent = `${rows.length} certificate${rows.length === 1 ? '' : 's'} earned`;
    if (!rows.length) {
      host.innerHTML = `<div class="certificate-empty"><i class="fa-solid fa-award" aria-hidden="true"></i><h3>Your certificates will appear here</h3><p>Complete every lesson challenge in a course, maintain at least an 80% assessment average, and have at least one practical submission reviewed by an instructor.</p></div>`;
      return;
    }
    host.innerHTML = rows.map(cert => `<article class="certificate-card"><div class="certificate-seal"><i class="fa-solid fa-award" aria-hidden="true"></i></div><div class="certificate-details"><span class="section-kicker">SKILLEARN COURSE CERTIFICATE</span><h3>${htmlSafe(cert.course)}</h3><p>Awarded to <strong>${htmlSafe(cert.learnerName)}</strong> for completing ${cert.lessonCount} lesson challenges with an assessment average of ${cert.assessmentAverage}% and reviewed practical work.</p><small>Certificate ID: <code>${htmlSafe(cert.id)}</code></small><small>Issued ${formatShortDate(cert.issuedAt)} · <strong>Preview only</strong></small></div><button class="btn btn-ghost" type="button" data-copy-certificate="${htmlSafe(cert.id)}">Copy ID</button></article>`).join('') + `<p class="certificate-verification-note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Certificate records are stored locally in this prototype. Public verification becomes valid after backend authentication and database verification are configured.</p>`;
    host.querySelectorAll('[data-copy-certificate]').forEach(button => button.addEventListener('click', async () => { try { await navigator.clipboard.writeText(button.dataset.copyCertificate); toast('Certificate ID copied'); } catch { toast(`Certificate ID: ${button.dataset.copyCertificate}`); } }));
  }

  function renderProfilePortfolio() {
    const grid = $('#profilePortfolio');
    if (!grid) return;
    const email = activeEmail();
    const records = getSubmissions().filter(item => normalizeEmail(item.userEmail) === email).sort((a,b) => new Date(b.submittedAt || b.updatedAt || 0) - new Date(a.submittedAt || a.updatedAt || 0));
    const reviewed = records.filter(item => item.status === 'reviewed').length;
    const skills = new Set(records.map(item => `${item.course}::${item.lesson}`)).size;
    const stats = $('#portfolioStats');
    if (stats) stats.innerHTML = `<div><strong>${records.length}</strong><span>Submissions</span></div><div><strong>${reviewed}</strong><span>Reviewed</span></div><div><strong>${skills}</strong><span>Skills practised</span></div>`;
    if (!records.length) {
      grid.innerHTML = `<div class="portfolio-empty"><i class="fa-solid fa-folder-open" aria-hidden="true"></i><h3>Your portfolio starts here</h3><p>Submit a practical challenge and it will appear here with your work and feedback.</p><a class="btn btn-primary" href="challenges.html">Explore challenges</a></div>`;
      return;
    }
    grid.innerHTML = records.map(item => `<article class="portfolio-item">
      <div class="portfolio-item-top"><span class="portfolio-course">${htmlSafe(item.course)}</span><span class="portfolio-status ${item.status === 'reviewed' ? 'is-reviewed' : 'is-pending'}">${statusLabel(item.status)}</span></div>
      <h3>${htmlSafe(item.lesson)}</h3><p class="portfolio-module">${htmlSafe(item.module || 'Practical challenge')} · Submitted ${formatShortDate(item.submittedAt)}</p>
      <div class="portfolio-work"><b>My work</b><p>${htmlSafe(item.response || 'No written notes were added.')}</p></div>
      ${item.fileData ? `<a class="portfolio-evidence-link" href="${item.fileData}" download="${htmlSafe(item.fileName || 'portfolio-evidence')}"><i class="fa-solid fa-paperclip" aria-hidden="true"></i> ${htmlSafe(item.fileName || 'View evidence')}</a>` : '<span class="portfolio-no-file"><i class="fa-regular fa-file-lines" aria-hidden="true"></i> Written evidence</span>'}
      <div class="portfolio-feedback"><b><i class="fa-solid fa-comment-dots" aria-hidden="true"></i> Instructor feedback</b><p>${htmlSafe(item.feedback || (item.status === 'reviewed' ? 'Reviewed — no additional written feedback was provided.' : 'Your submission is waiting for instructor feedback.'))}</p>${item.reviewedAt ? `<small>Reviewed ${formatShortDate(item.reviewedAt)}</small>` : ''}</div>
      <a class="portfolio-challenge-link" href="challenges.html?course=${encodeURIComponent(item.course)}&lesson=${encodeURIComponent(item.lesson)}">Open challenge again <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
    </article>`).join('');
  }

  function setupInstructorReviews() {
    if (currentPage() !== 'instructor') return;
    const list = $('#instructorSubmissionList');
    const filter = $('#reviewFilter');
    if (!list) return;
    const render = () => {
      const rows = getSubmissions().filter(item => item.status === 'submitted' || item.status === 'reviewed').sort((a,b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
      const selected = filter?.value || 'all';
      const shown = rows.filter(item => selected === 'all' || item.status === selected);
      if (!shown.length) {
        list.innerHTML = `<div class="portfolio-empty"><i class="fa-solid fa-inbox" aria-hidden="true"></i><h3>No ${selected === 'reviewed' ? 'reviewed' : 'pending'} submissions here</h3><p>When a learner submits work in this browser, it will appear in this review queue.</p></div>`;
        return;
      }
      list.innerHTML = shown.map(item => `<article class="instructor-submission-card" data-review-card="${htmlSafe(item.id)}">
        <div class="instructor-submission-head"><div><span class="section-kicker">${htmlSafe(item.course)}</span><h3>${htmlSafe(item.lesson)}</h3><p>${htmlSafe(item.userName || item.userEmail)} · ${formatShortDate(item.submittedAt)}</p></div><span class="portfolio-status ${item.status === 'reviewed' ? 'is-reviewed' : 'is-pending'}">${statusLabel(item.status)}</span></div>
        <div class="instructor-submission-work"><b>Learner explanation</b><p>${htmlSafe(item.response || 'No written notes supplied.')}</p></div>
        ${item.fileData ? `<a class="portfolio-evidence-link" href="${item.fileData}" download="${htmlSafe(item.fileName || 'submission-evidence')}"><i class="fa-solid fa-download" aria-hidden="true"></i> Open ${htmlSafe(item.fileName || 'submitted evidence')}</a>` : '<p class="portfolio-no-file">No attachment; review the written evidence above.</p>'}
        <label class="review-feedback-label" for="feedback-${htmlSafe(item.id)}">Feedback for learner</label><textarea id="feedback-${htmlSafe(item.id)}" class="review-feedback-input" rows="3" placeholder="Mention what worked, what needs improvement, and one next step…">${htmlSafe(item.feedback || '')}</textarea>
        <div class="review-actions"><small>${item.reviewedAt ? `Last reviewed ${formatShortDate(item.reviewedAt)}` : 'Feedback will appear in the learner’s Profile → My Portfolio.'}</small><button class="btn btn-primary" type="button" data-save-review="${htmlSafe(item.id)}">${item.status === 'reviewed' ? 'Update feedback' : 'Save feedback & mark reviewed'}</button></div>
      </article>`).join('');
      list.querySelectorAll('[data-save-review]').forEach(button => button.addEventListener('click', () => {
        const id = button.dataset.saveReview;
        const feedback = $(`#feedback-${CSS.escape(id)}`, list)?.value.trim() || '';
        if (feedback.length < 10) { alert('Please write a little more feedback so the learner has a useful next step.'); return; }
        const updated = getSubmissions().map(item => item.id === id ? {...item, feedback, status:'reviewed', reviewedAt:new Date().toISOString(), reviewedBy:activeEmail()} : item);
        saveSubmissions(updated); const reviewedItem = updated.find(item => item.id === id); if (reviewedItem) { addNotification(reviewedItem.userEmail, 'Your practical work was reviewed', `${reviewedItem.course} · ${reviewedItem.lesson}: instructor feedback is now available in your portfolio.`, 'profile.html#portfolio', 'success'); maybeAwardCourseCertificate(reviewedItem.course, reviewedItem.userEmail); } render(); toast('Feedback saved to the learner portfolio');
      }));
    };
    filter?.addEventListener('change', render);
    render();
  }

  function setupPhotoCrop(account, photoEls) {
    const input=$('#profilePhotoInput'), modal=$('[data-photo-crop-modal]'), canvas=$('#photoCropCanvas'); if(!input||!modal||!canvas)return;
    const ctx=canvas.getContext('2d'); let img=null, scale=1, rotation=0, offsetX=0, offsetY=0, startX=0,startY=0,baseX=0,baseY=0,dragging=false;
    const zoom=$('[data-crop-zoom]');
    const render=()=>{if(!img)return;const size=320;ctx.clearRect(0,0,size,size);ctx.save();ctx.translate(size/2+offsetX,size/2+offsetY);ctx.rotate(rotation*Math.PI/180);const ratio=Math.max(size/img.width,size/img.height)*scale;ctx.drawImage(img,-img.width*ratio/2,-img.height*ratio/2,img.width*ratio,img.height*ratio);ctx.restore();};
    const reset=()=>{scale=1;rotation=0;offsetX=0;offsetY=0;if(zoom)zoom.value='1';render();};
    const close=()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');input.value='';};
    const openFile=file=>{if(!file?.type.startsWith('image/'))return;const reader=new FileReader();reader.onload=()=>{img=new Image();img.onload=()=>{reset();modal.classList.add('open');modal.setAttribute('aria-hidden','false');};img.src=reader.result;};reader.readAsDataURL(file);};
    $('[data-change-photo]')?.addEventListener('click',()=>input.click()); input.addEventListener('change',()=>openFile(input.files?.[0]));
    $$('[data-photo-crop-close]').forEach(b=>b.addEventListener('click',close));
    $('[data-crop-zoom-out]')?.addEventListener('click',()=>{scale=Math.max(1,scale-.1);zoom.value=scale;render();});
    $('[data-crop-zoom-in]')?.addEventListener('click',()=>{scale=Math.min(3,scale+.1);zoom.value=scale;render();});
    $('[data-crop-rotate]')?.addEventListener('click',()=>{rotation=(rotation+90)%360;render();});
    $('[data-crop-reset]')?.addEventListener('click',reset); zoom?.addEventListener('input',()=>{scale=parseFloat(zoom.value);render();});
    canvas.addEventListener('pointerdown',e=>{if(!img)return;dragging=true;canvas.classList.add('dragging');canvas.setPointerCapture?.(e.pointerId);startX=e.clientX;startY=e.clientY;baseX=offsetX;baseY=offsetY;});
    canvas.addEventListener('pointermove',e=>{if(!dragging)return;offsetX=baseX+e.clientX-startX;offsetY=baseY+e.clientY-startY;render();});
    canvas.addEventListener('pointerup',e=>{dragging=false;canvas.classList.remove('dragging');try{canvas.releasePointerCapture(e.pointerId)}catch{}});
    $('[data-photo-crop-save]')?.addEventListener('click',()=>{if(!img)return;const out=document.createElement('canvas');out.width=out.height=640;const o=out.getContext('2d');o.fillStyle='#11141a';o.fillRect(0,0,640,640);o.save();o.translate(320+offsetX*2,320+offsetY*2);o.rotate(rotation*Math.PI/180);const ratio=Math.max(640/img.width,640/img.height)*scale;o.drawImage(img,-img.width*ratio/2,-img.height*ratio/2,img.width*ratio,img.height*ratio);o.restore();const photo=out.toDataURL('image/jpeg',.9);updateAccount({photo});photoEls.forEach(e=>e.innerHTML=`<img src="${photo}" alt="Profile photo">`);close();buildHeader();toast('Profile photo updated');});
  }

  function setupSettings() {
    if (!['account-settings','settings-password','settings-email','settings-phone','settings-location','settings-appearance','settings-notifications','settings-privacy','settings-connections'].includes(currentPage())) return;
    const account=getAccount(); if(!account)return;
    const settings=readJSON(KEY.settings,{});
    $('#currentEmail') && ($('#currentEmail').textContent=account.email||'');
    $('#phoneSetting') && ($('#phoneSetting').value=account.phone||''); $('#locationSetting') && ($('#locationSetting').value=account.location||'');
    $('#themeSetting') && ($('#themeSetting').value=settings.theme||'system'); $('#fontSetting') && ($('#fontSetting').value=settings.font||'dm'); $('#fontSizeSetting') && ($('#fontSizeSetting').value=settings.fontSize||'medium'); $('#motionSetting') && ($('#motionSetting').checked=!!settings.reducedMotion); $('#notificationSetting') && ($('#notificationSetting').checked=account.notifications!==false); $('#privacySetting') && ($('#privacySetting').value=account.privacy||'standard'); $('#connectionsSetting') && ($('#connectionsSetting').checked=!!account.connections);
    $('#passwordForm')?.addEventListener('submit',e=>{e.preventDefault();const cur=$('#currentPassword').value,n=$('#newPassword').value,c=$('#confirmPassword').value;if(cur!==getAccount().password)return alert('Current password is incorrect.');if(n.length<8)return alert('New password must be at least 8 characters.');if(n!==c)return alert('New passwords do not match.');updateAccount({password:n});e.target.reset();toast('Password updated');});
    $('#emailForm')?.addEventListener('submit',e=>{e.preventDefault();const email=normalizeEmail($('#newEmail').value),pass=$('#emailPassword').value;if(!/^\S+@\S+\.\S+$/.test(email))return alert('Please enter a valid email address.');if(pass!==getAccount().password)return alert('Current password is incorrect.');const accounts=getAccounts();if(accounts[email] && email!==normalizeEmail(getAccount().email))return alert('That email is already in use.');const old=getAccount().email;updateAccount({email});$('#currentEmail').textContent=email;$('#newEmail').value='';$('#emailPassword').value='';toast('Email updated');});
    $$('[data-save-setting]').forEach(btn=>btn.addEventListener('click',()=>{const id=btn.closest('.account-card')?.id;let a=getAccount();if(id==='phone')a=updateAccount({phone:$('#phoneSetting').value.trim()});if(id==='location')a=updateAccount({location:$('#locationSetting').value.trim()});if(id==='notifications')a=updateAccount({notifications:$('#notificationSetting').checked});if(id==='privacy')a=updateAccount({privacy:$('#privacySetting').value});if(id==='connections')a=updateAccount({connections:$('#connectionsSetting').checked});if(id==='appearance'){const s={...readJSON(KEY.settings,{}),theme:$('#themeSetting').value,font:$('#fontSetting').value,fontSize:$('#fontSizeSetting').value,reducedMotion:$('#motionSetting').checked};writeJSON(KEY.settings,s);applyTheme();}toast('Settings saved');}));
  }

  function setupCourseLibrary() {
    if (currentPage() !== 'courses') return;
    const cards = $$('[data-course]');
    const filters = $$('[data-course-filter]');
    const search = $('#courseSearch');
    const count = $('#courseCount');
    const empty = $('#courseEmpty');
    if (!cards.length) return;
    const preferredCourse = getAccount()?.preferredCourse || '';
    if (preferredCourse) {
      const preferredCard = cards.find(card => (card.querySelector('h3')?.textContent || '').trim().toLowerCase() === preferredCourse.toLowerCase());
      if (preferredCard) {
        preferredCard.classList.add('course-card-recommended');
        const meta = preferredCard.querySelector('.course-meta');
        if (meta && !meta.querySelector('.recommended-course-tag')) meta.insertAdjacentHTML('afterbegin', '<span class="tag recommended-course-tag"><i class="fa-solid fa-sparkles" aria-hidden="true"></i> Picked for you</span>');
        preferredCard.parentElement?.prepend(preferredCard);
      }
    }

    let activeFilter = 'all';
    let query = '';

    const render = () => {
      const q = query.trim().toLowerCase();
      let visible = 0;
      cards.forEach(card => {
        const category = card.dataset.category || '';
        const haystack = `${card.dataset.title || ''} ${card.dataset.tags || ''} ${card.querySelector('h3')?.textContent || ''} ${card.querySelector('.course-body p')?.textContent || ''} ${card.textContent || ''}`.toLowerCase();
        const matchesFilter = activeFilter === 'all' || category === activeFilter;
        const matchesSearch = !q || haystack.includes(q);
        const show = matchesFilter && matchesSearch;
        card.hidden = !show;
        if (show) visible++;
      });
      if (count) count.textContent = `${visible} course${visible === 1 ? '' : 's'}`;
      if (empty) empty.hidden = visible !== 0;
    };

    filters.forEach(button => button.addEventListener('click', () => {
      activeFilter = button.dataset.courseFilter || 'all';
      filters.forEach(b => b.classList.toggle('active', b === button));
      render();
    }));

    const clearSearch = $('#courseSearchClear');

    search?.addEventListener('input', () => {
      query = search.value;
      if (clearSearch) clearSearch.hidden = !search.value;
      render();
    });

    clearSearch?.addEventListener('click', () => {
      search.value = '';
      query = '';
      clearSearch.hidden = true;
      search.focus();
      render();
    });

    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        search?.focus();
      }
    });

    $$('[data-course-open]').forEach(link => {
      const name = link.dataset.courseOpen || 'This course';
      link.href = `course.html?course=${encodeURIComponent(name)}`;
      link.addEventListener('click', () => {
        // Let the existing page-transition system handle the navigation.
        link.dataset.transitionTarget = link.href;
      });
    });

    render();
  }


  /* =========================================================
     COURSE DETAIL SYSTEM
     One reusable course page powers every course.
     Each course has the same curriculum structure, while the
     content/tools/artwork change from the URL parameter.
     ========================================================= */
  const COURSE_DATA = {
    "Forex Trading": {
      category: "TRADING",
      image: "course-images/forex.svg",
      description: "Learn what the Forex market is, understand currency pairs and sessions, read price action, use indicators, manage risk and build disciplined trading habits.",
      level: "Beginner",
      duration: "Self-paced",
      lessons: 40,
      tools: [],
      modules: [
        {title:"Forex Market Overview", lessons:["What Is Forex?","Why Trade Forex?","Trading Forex Anywhere & Understanding Market Size","Forex Trading Sessions, Overlaps & Liquidity"]},
        {title:"Forex Currency Pairs", lessons:["Currencies & Currency Pairs","Reading Forex Quotes: Base & Quote Currency","Forex Currency Pair Nicknames","Major, Minor & Exotic Pairs"]},
        {title:"Basics of Forex", lessons:["Going Long or Going Short","Lot Size & Leverage","Pips & Pip Value","Forex Orders","Swap & Carry Trading","Leverage, Margin & Forced Closure","Position Sizing & Correlation"]},
        {title:"Forex Risk, Reward & Win Rates", lessons:["Risk-to-Reward Ratio","Win Rates & Trading Edge"]},
        {title:"Fundamental Analysis", lessons:["Introduction to Fundamental Analysis","Economic Data & News Trading","Central Banks & Monetary Policy","Event Risk & Headlines"]},
        {title:"Technical Analysis — Price Action", lessons:["Introduction to Technical Analysis","Reading Bar & Candlestick Charts","Common Candlestick Patterns I","Common Candlestick Patterns II","Chart Patterns: Head & Shoulders","Chart Patterns: Double Tops & Bottoms","Continuation Chart Patterns","Support & Resistance","Fibonacci Retracements I","Fibonacci Retracements II"]},
        {title:"Technical Analysis — Indicator Trading", lessons:["Introduction to Indicators","Moving Averages — Basics","Moving Average Crossovers","RSI — Basics","RSI — Trading Divergence"]},
        {title:"Forex Trading Psychology", lessons:["Psychology & Forex Trading","Handling Losing Trades","Managing Greed","Building a Disciplined Trading Routine"]}
      ]
    },
    "Graphic Design": {
      category: "DESIGN",
      image: "course-images/graphic-design.svg",
      description: "Build strong visual design skills through layout, typography, colour, branding and practical client-style projects.",
      level: "Beginner",
      duration: "6 weeks",
      lessons: 43,
      tools: ["Canva", "Photopea", "Photoshop", "Illustrator"],
      modules: [
        {title:"Foundations of Graphic Design", lessons:["What Graphic Design Communicates", "Audience, Purpose and Message", "Elements of Design", "Principles of Design", "Visual Analysis and Hierarchy"]},
        {title:"Layout and Composition", lessons:["Margins, Padding and Gutters", "Grids and Columns", "Alignment and Balance", "Whitespace and Proximity", "Composition and Visual Flow"]},
        {title:"Typography Mastery", lessons:["Font Categories and Families", "Pairing Fonts with Purpose", "Type Hierarchy, Kerning and Tracking", "Leading and Line Length", "Readability and Font Licensing"]},
        {title:"Colour Theory and Application", lessons:["Colour Properties and Relationships", "Colour Schemes and Palettes", "Colour Psychology in Context", "Contrast and Accessibility", "Checking Colour Accessibility"]},
        {title:"Images and Visual Assets", lessons:["Image Quality and Resolution", "Cropping and Focal Points", "Consistency Across Assets", "Image Licensing and Attribution"]},
        {title:"Canva Mastery and Workflow", lessons:["Navigating the Canva Editor", "Layers, Position and Grouping", "Reusable Systems and Templates", "Collaboration and Efficient Workflow"]},
        {title:"Technical Design and Exporting", lessons:["Pixels, Points, Inches and Millimetres", "RGB and CMYK", "File Formats and Use Cases", "Export Settings and Print Preparation"]},
        {title:"Design Analysis and Critique", lessons:["Diagnosing Visual Problems", "Prioritising Improvements", "Giving and Applying Design Feedback"]},
        {title:"Designing from Client Briefs", lessons:["Understanding the Brief and Constraints", "Research and Concept Development", "Presenting Design Rationale", "Revisions and Client Communication"]},
        {title:"Portfolio and Professional Practice", lessons:["Building a Design Case Study", "Presenting Process and Final Work", "Preparing Deliverables for Clients", "Professional Quality Checklist"]}
      ]
    },
    "Video Editing": {
      category: "VIDEO",
      image: "course-images/video-editing.svg",
      description: "Learn a complete editing workflow from cutting and audio to effects, colour and publishing polished videos.",
      level: "Beginner",
      duration: "7 weeks",
      lessons: 41,
      tools: ["CapCut", "DaVinci Resolve"],
      modules: [
        {title:"Editing Foundations", lessons:["What Video Editing Does", "Resolution and Frame Rates", "Understanding the CapCut Workspace", "Timelines, Tracks and Media", "Organising Project Files"]},
        {title:"Cuts, Trimming and Continuity", lessons:["Cutting and Trimming Clips", "Continuity and Clean Cuts", "Transitions with Purpose", "Using B-Roll", "Syncing Clips and Audio", "J-Cuts and L-Cuts"]},
        {title:"Storytelling and Short-Form Structure", lessons:["Planning the Story", "Hooks and Opening Seconds", "Pacing and Retention", "Building a Short-Form Sequence"]},
        {title:"Voice, Music and Sound", lessons:["Recording and Editing Voiceovers", "Choosing Music", "Sound Effects", "Noise Reduction", "Mixing and Audio Levels"]},
        {title:"Titles, Captions and Effects", lessons:["Titles and Text Animation", "Captions and Subtitles", "Keyframes and Motion", "Speed Changes and Ramping", "Green Screen and Effects"]},
        {title:"Colour Correction and Grading", lessons:["Correcting Exposure and White Balance", "Colour Grading", "Visual Consistency Across Shots"]},
        {title:"Aspect Ratio and Export", lessons:["Aspect Ratios and Safe Areas", "Choosing Export Settings", "Quality-Checking the Export", "Publishing for Social and Video Platforms"]},
        {title:"Professional Workflow", lessons:["Working from a Client Brief", "Asset Rights and Licensing", "Managing Revisions", "Project Handoff and File Organisation"]},
        {title:"Progressive Challenges and Capstone", lessons:["Challenge 1 — Clean Cut Sequence", "Challenge 2 — Story and B-Roll", "Challenge 3 — Clear Dialogue Mix", "Challenge 4 — Short-Form Edit", "Final Video Capstone"]}
      ]
    },
    "Picture Editing": {
      category: "PHOTO",
      image: "course-images/picture-editing.svg",
      description: "Master image correction, retouching, composition, background manipulation and creative edits for personal and client work.",
      level: "Beginner",
      duration: "5 weeks",
      lessons: 45,
      tools: ["Photopea", "Canva", "Photoshop"],
      modules: [
        {title:"Foundations and Image Literacy", lessons:["What Picture Editing Does", "Pixels, Resolution and Aspect Ratio", "Image Formats and Their Uses", "Colour Spaces and Profiles", "A Safe Non-Destructive Workflow"]},
        {title:"Lightroom Organisation", lessons:["Importing and Organising a Shoot", "Folders, Collections and Catalogues", "Rating, Flagging and Selecting Images"]},
        {title:"Lightroom Develop Workflow", lessons:["Cropping and Straightening", "Exposure, Highlights and Shadows", "White Balance and Colour", "Detail, Sharpening and Noise", "Lens Corrections"]},
        {title:"Local Adjustments", lessons:["Understanding Masks", "Brush, Linear and Radial Masks", "Targeted Light and Colour Corrections"]},
        {title:"Photoshop Foundations", lessons:["Layers and Layer Order", "Selections and Selection Refinement", "Layer Masks", "Adjustment Layers and Smart Workflow"]},
        {title:"Retouching", lessons:["Healing and Spot Cleanup", "Removing Distracting Objects", "Portrait Retouching Without Plastic Skin", "Product Cleanup and Detail"]},
        {title:"Advanced Colour", lessons:["Curves and Tonal Control", "HSL and Selective Colour", "Colour Grading", "Consistency Across a Set"]},
        {title:"Compositing", lessons:["Cutouts and Hair Edges", "Replacing Backgrounds", "Building Natural Shadows", "Blending Subjects and Lighting", "Promotional Graphics"]},
        {title:"Mobile Editing Workflow", lessons:["Lightroom Mobile Basics", "Phone-to-Computer Workflow", "Keeping Edits and Originals Organised"]},
        {title:"Export and Delivery", lessons:["Choosing Formats and Dimensions", "Export for Web, Social and Print", "File Naming and Delivery Folders", "Quality Control at 100% and Fit-to-Screen"]},
        {title:"Picture Editing Capstone", lessons:["Portrait Editing Project", "Product Editing Project", "Landscape Correction Project", "Social Graphic and Composite", "Final Review and Delivery Checklist"]}
      ]
    },
    "Web Development": {
      category: "WEB DEVELOPMENT",
      image: "course-images/web-development.svg",
      description: "Build responsive websites from the ground up with HTML, CSS and JavaScript, then turn your knowledge into real projects.",
      level: "Beginner → Intermediate",
      duration: "10 weeks",
      lessons: 42,
      tools: ["VS Code", "Chrome DevTools", "GitHub"],
      modules: [
        {title:"HTML — Structure and Meaning", lessons:["How Websites Work", "HTML Structure", "Links, Images and Lists", "Forms and Semantic HTML", "Accessible Form Labels", "Metadata and Page Titles"]},
        {title:"CSS — Visual Design and Layout", lessons:["Selectors and the Box Model", "Typography and Colours", "Flexbox", "Grid and Positioning", "Responsive Design", "CSS Variables and Reuse", "States and Focus Styles", "Mobile-First Layouts"]},
        {title:"JavaScript — Browser Behaviour", lessons:["Variables and Data Types", "Conditions and Loops", "Functions and Arrays", "Objects and the DOM", "Events and Validation", "Error Handling", "Async Basics and Fetch", "Local State and Storage"]},
        {title:"Building Interfaces", lessons:["Navigation", "Interactive Components", "Animations and Transitions", "Responsive Layouts", "Accessibility and Keyboard Support", "UI State and Feedback"]},
        {title:"Developer Workflow", lessons:["Browser DevTools", "Debugging", "Git Basics", "GitHub and Project Structure", "Testing and Edge Cases", "Code Review and Documentation"]},
        {title:"Build and Launch a Real Website", lessons:["Plan the Project", "Build the Interface", "Add Interactions", "Responsive QA and Accessibility", "Deployment Basics", "Performance and Asset Optimisation", "Final Website Challenge", "Launch Checklist"]}
      ]
    },
    "Microsoft Word": {
      category: "MICROSOFT OFFICE",
      image: "course-images/word.svg",
      description: "Learn to create, format and organise professional documents for school, business and everyday workplace tasks.",
      level: "Beginner",
      duration: "3 weeks",
      lessons: 43,
      tools: ["Microsoft Word"],
      modules: [
        {title:"Interface and File Management", lessons:["Ribbon, Tabs and Command Groups", "Create, Open, Save and Rename", "Selecting, Editing and Undoing", "File Types and Document Organisation"]},
        {title:"Home Tab — Text and Paragraph Tools", lessons:["Font and Text Formatting", "Paragraph Alignment and Spacing", "Bullets, Numbering and Indents", "Find, Replace and Editing Tools"]},
        {title:"Insert Tab — Objects and Page Elements", lessons:["Pictures, Shapes and Icons", "Tables and Charts", "Links, Symbols and Equations", "Captions and Object Placement"]},
        {title:"Layout Tab — Page Structure", lessons:["Margins and Page Setup", "Orientation and Paper Size", "Columns and Page Borders", "Page and Section Breaks", "Headers, Footers and Page Numbers"]},
        {title:"Design Tab — Themes and Appearance", lessons:["Themes and Document Formatting", "Colours, Fonts and Effects", "Page Backgrounds and Borders"]},
        {title:"References Tab — Long Documents", lessons:["Heading Styles and Navigation", "Automatic Table of Contents", "Footnotes and Endnotes", "Citations and Bibliographies"]},
        {title:"Review and Collaboration", lessons:["Spelling and Grammar", "Comments and Track Changes", "Comparing and Reviewing Revisions", "Sharing and Collaboration"]},
        {title:"View, Navigation and Productivity", lessons:["Document Views and Zoom", "Navigation Pane", "Search and Keyboard Shortcuts", "Templates and Reusable Styles"]},
        {title:"Mobile Word", lessons:["Opening and Editing on Mobile", "Mobile Formatting and Insert Tools", "Saving and Sharing Mobile Documents"]},
        {title:"Real-World Document Projects", lessons:["Create a Professional CV", "Write a Business Letter", "Build a Structured Report", "Create a Proposal, Invoice or Form"]},
        {title:"Export and Quality Assurance", lessons:["Export to PDF and Other Formats", "Inspect Page Breaks and Layout", "Check Links, Fonts and Images", "Final Document Quality Checklist"]}
      ]
    },
    "Microsoft Excel": {
      category: "MICROSOFT OFFICE",
      image: "course-images/excel.svg",
      description: "Work confidently with spreadsheets, formulas, tables, data organisation, charts and practical business reports.",
      level: "Beginner",
      duration: "4 weeks",
      lessons: 74,
      tools: ["Microsoft Excel"],
      modules: [
        {title:"Getting Started with Excel", lessons:["Open Excel and Create a Workbook", "Workbook and Worksheet Management", "Ribbon and Interface Tour", "Data Entry and Navigation"]},
        {title:"Formatting Reliable Worksheets", lessons:["Cell Formatting and Number Formats", "Rows, Columns and Sheet Structure", "Readable Worksheet Design"]},
        {title:"Tables and Structured Data", lessons:["Create and Format Excel Tables", "Structured References", "Sort Table Data Safely"]},
        {title:"Formula Fundamentals", lessons:["Formula Syntax and Operators", "Relative and Absolute References", "Copying and Auditing Formulas"]},
        {title:"Core Functions", lessons:["SUM and AVERAGE", "COUNT, COUNTA, MIN and MAX", "IF, AND and OR", "Combining Functions"]},
        {title:"Lookup and Dynamic-Array Functions", lessons:["Lookup Logic", "XLOOKUP", "FILTER and Dynamic Arrays", "Handling Missing Lookup Results"]},
        {title:"Formula Auditing and Errors", lessons:["Common Formula Errors", "Trace Precedents and Dependents", "Evaluate and Troubleshoot Formulas"]},
        {title:"Sorting, Filtering and Subtotals", lessons:["Sort by One or More Fields", "Filter Tables and Ranges", "Subtotal and Group Records"]},
        {title:"Data Validation and Cleaning", lessons:["Data Validation Rules", "Remove Duplicates", "Clean Inconsistent Text and Values", "Conditional Formatting"]},
        {title:"Charts and Visualisation", lessons:["Choose a Suitable Chart", "Build and Format Charts", "Labels, Axes and Legends", "Avoid Misleading Visuals"]},
        {title:"PivotTables and PivotCharts", lessons:["Create a PivotTable", "Group and Summarise Fields", "Refresh and Filter PivotTables", "Build a PivotChart"]},
        {title:"Power Query", lessons:["Import Data with Power Query", "Transform and Clean Data", "Refresh Repeatable Queries"]},
        {title:"Dashboards", lessons:["Plan a Dashboard", "KPI Cards and Charts", "Add Filters and Slicers", "Check Dashboard Readability"]},
        {title:"Analysis and Forecasting", lessons:["Explore Trends and Relationships", "Forecasting Tools", "What-If Analysis and Scenarios"]},
        {title:"Solver and Optimisation", lessons:["Define Decision Variables and Constraints", "Set an Objective and Solve", "Check Whether Results Are Realistic"]},
        {title:"Macros and Automation", lessons:["Understand Macros", "Record and Review a Macro", "Automation Safety and Limitations"]},
        {title:"Printing, Sharing and Protection", lessons:["Print Areas and Page Setup", "Export and Share Workbooks", "Protect Sheets and Workbooks", "Collaboration and Version Checks"]},
        {title:"Guided Project — Budget and Sales Analysis", lessons:["Build a Monthly Budget", "Analyse a Sales Register", "Create a Summary Report"]},
        {title:"Assessments and Skills Review", lessons:["Formula and Function Assessment", "Data Cleaning Assessment", "Reporting and Dashboard Assessment"]},
        {title:"Formula Reference", lessons:["Common Formula Patterns", "Lookup and Logic Reference", "Date, Text and Summary Functions"]},
        {title:"Troubleshooting Guide", lessons:["Resolve Formula and Reference Errors", "Fix Data and Chart Problems", "Investigate Slow Workbooks"]},
        {title:"Professional Checklist", lessons:["Workbook Structure Checklist", "Formula Audit Checklist", "Report Delivery Checklist"]}
      ]
    },
    "Microsoft PowerPoint": {
      category: "MICROSOFT OFFICE",
      image: "course-images/powerpoint.svg",
      description: "Create professional presentations, pitch decks and visual stories using layouts, design, animation and multimedia.",
      level: "Beginner",
      duration: "3 weeks",
      lessons: 64,
      tools: ["Microsoft PowerPoint"],
      modules: [
        {title:"Getting Started", lessons:["What PowerPoint Does", "Plan the Audience and Outcome"]},
        {title:"Interface, Views and Navigation", lessons:["PowerPoint Interface", "Views and Navigation"]},
        {title:"Creating and Organising Files", lessons:["Create, Save and Name Presentations", "Organise Files and Sections"]},
        {title:"Slides, Layouts and Placeholders", lessons:["Create and Reorder Slides", "Choose Layouts and Placeholders", "Organise Sections"]},
        {title:"Design Principles", lessons:["Message and Visual Hierarchy", "Whitespace and Slide Balance"]},
        {title:"Themes, Variants, Colours and Fonts", lessons:["Apply Themes and Variants", "Manage Colours and Fonts"]},
        {title:"Text Formatting and Typography", lessons:["Format Text", "Choose Readable Typography"]},
        {title:"Shapes, Alignment and Grouping", lessons:["Add and Format Shapes", "Align, Distribute and Group Objects"]},
        {title:"Images, Icons and Media", lessons:["Insert Images and Icons", "Use Screenshots and Media Responsibly"]},
        {title:"Tables and Structured Information", lessons:["Build and Format Tables", "Present Information Clearly"]},
        {title:"Charts and Data Storytelling", lessons:["Choose a Chart", "Label and Explain Data"]},
        {title:"SmartArt and Process Diagrams", lessons:["Create SmartArt", "Design Process Diagrams"]},
        {title:"Transitions", lessons:["Choose Transitions", "Control Timing and Movement"]},
        {title:"Animations", lessons:["Animation Order and Timing", "Use Animation to Explain Sequence"]},
        {title:"Slide Master and Reusable Templates", lessons:["Use Slide Master", "Create Reusable Layouts"]},
        {title:"Notes, Presenter View and Delivery", lessons:["Write Speaker Notes", "Use Presenter View", "Deliver with Confidence"]},
        {title:"Recording, Narration and Rehearsal", lessons:["Record Narration", "Add Video and Audio", "Rehearse Timing"]},
        {title:"Accessibility and Inclusive Design", lessons:["Contrast and Readability", "Alt Text and Reading Order", "Accessible Presentation Checks"]},
        {title:"Collaboration and Protection", lessons:["Comments and Versioning", "Collaborate Safely", "Protect Presentation Files"]},
        {title:"Printing and Export", lessons:["Print Handouts", "Export to PDF", "Package and Check Files"]},
        {title:"Business Presentations", lessons:["Executive Summary Slides", "Business Performance Review"]},
        {title:"Academic and Training Presentations", lessons:["Structure a Lesson Deck", "Create Clear Instructional Slides"]},
        {title:"Sales, Portfolios and Pitch Decks", lessons:["Tell a Product Story", "Present a Portfolio", "Build a Pitch Deck"]},
        {title:"Advanced Workflows", lessons:["Add-ins and Workflow Options", "Automation Overview"]},
        {title:"Troubleshooting and Recovery", lessons:["Recover and Repair Presentations", "Fix Media and Font Issues"]},
        {title:"Guided Project — Business Performance Review", lessons:["Build the Business Review Deck"]},
        {title:"Guided Project — Training Presentation", lessons:["Build a Training Deck"]},
        {title:"Guided Project — Product Pitch", lessons:["Build a Product Pitch"]},
        {title:"Exercises and Assessments", lessons:["Knowledge Review", "Practical Presentation Assessment"]},
        {title:"Professional Checklist and Quick Reference", lessons:["Final Presentation Checklist", "Export and Delivery Quick Reference"]}
      ]
    }
  };

  // Keep practical challenge channels aligned with the exact lesson list learners see.
  if (window.SKILLEARN_CHALLENGES) {
    Object.keys(COURSE_DATA).forEach(name => {
      if (name !== 'Forex Trading') window.SKILLEARN_CHALLENGES[name] = COURSE_DATA[name].modules.map(module => ({ title: module.title, lessons: [...module.lessons] }));
    });
    Object.entries(window.SKILLEARN_PDF_CHALLENGE_MODULES || {}).forEach(([name, groups]) => {
      window.SKILLEARN_CHALLENGES[name] = [...(window.SKILLEARN_CHALLENGES[name] || []), ...groups];
    });
  }

  const COURSE_ICONS = {
    "Forex Trading":"fa-chart-line",
    "Graphic Design":"fa-pen-nib",
    "Video Editing":"fa-film",
    "Picture Editing":"fa-image",
    "Web Development":"fa-code",
    "Microsoft Word":"fa-file-word",
    "Microsoft Excel":"fa-file-excel",
    "Microsoft PowerPoint":"fa-file-powerpoint"
  };

  function getCourseFromURL() {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('course') || '';
    const decoded = decodeURIComponent(requested).trim();
    return COURSE_DATA[decoded] ? decoded : Object.keys(COURSE_DATA)[0];
  }

  function lessonIndexMap(course) {
    const all = [];
    course.modules.forEach((module, moduleIndex) => {
      module.lessons.forEach((title, lessonIndex) => all.push({
        moduleIndex, lessonIndex, moduleTitle: module.title, title
      }));
    });
    return all;
  }

  function setupCourseDetail() {
    if (currentPage() !== 'course') return;
    const courseName = getCourseFromURL();
    const course = COURSE_DATA[courseName];
    if (!course) return;
    $('#courseDetailTitle').textContent = courseName;
    $('#courseDetailDescription').textContent = course.description;
    $('#courseDetailKicker').textContent = `WELCOME TO ${courseName.toUpperCase()}`;
    $('#courseWelcomeImage').src = course.image;
    $('#courseWelcomeImage').alt = `${courseName} visual`;
    $('#courseWelcomeIcon').className = `fa-solid ${COURSE_ICONS[courseName] || 'fa-graduation-cap'}`;
    document.body.dataset.course = courseName.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    $('#courseDetailMeta').innerHTML = `<span><i class="fa-solid fa-signal"></i>${esc(course.level)}</span><span><i class="fa-regular fa-clock"></i>${esc(course.duration)}</span><span><i class="fa-solid fa-list-check"></i>${course.lessons} lessons</span>`;
    const courseSlug = courseName.toLowerCase().replace(/[^a-z0-9]+/g,'_');
    const startLink = $('#courseStartLearning');
    const continueLink = $('#courseContinueLearning');
    if (startLink) { startLink.href = `course-learning.html?course=${encodeURIComponent(courseName)}&mode=text&start=1`; startLink.innerHTML = '<i class="fa-solid fa-play"></i> Try the free sample lesson'; }
    if (continueLink) {
      const enrolled = hasCourseAccess(courseName);
      continueLink.href = enrolled ? `course-learning.html?course=${encodeURIComponent(courseName)}&mode=text` : `pricing.html?course=${encodeURIComponent(courseName)}`;
      continueLink.innerHTML = enrolled ? '<i class="fa-solid fa-arrow-right"></i> Continue learning' : '<i class="fa-solid fa-lock"></i> View purchase options';
    }
    const pricingLink = $('#coursePricingLink');
    if (pricingLink) pricingLink.href = `pricing.html?course=${encodeURIComponent(courseName)}`;
    $$('[data-learning-mode-link]').forEach(link => {
      const mode = link.dataset.learningModeLink === 'video' ? 'video' : 'text';
      link.href = `course-learning.html?course=${encodeURIComponent(courseName)}&mode=${mode}&start=1`;
    });
  }

  function slugifyCourse(v) {
    return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  }

  function escapeLessonText(v) {
    return esc(String(v || ''));
  }

  // Non-Forex courses use the same learning interface. Their lesson bodies are
  // generated from the curriculum already defined in COURSE_DATA, so the UI
  // never falls back to an empty placeholder lesson.
  function lessonGuideFor(courseName, title) {
    const exactLesson = window.LESSON_DETAIL_BANK?.[`${courseName}::${title}`];
    if (exactLesson) return exactLesson;
    const t = String(title || '').toLowerCase();
    const match = (rules, fallback) => rules.find(([re]) => re.test(t))?.[1] || fallback;
    const guides = {
      'Graphic Design': [
        [/typography|font|type layout|spacing/, {core:'Typography is a system for making information easy to scan. Give the headline, supporting message and details different levels of emphasis; use a small, deliberate type family and consistent spacing.',steps:['Write the main message first, then supporting details.','Set a clear size/weight hierarchy and align related text.','Zoom out to test scanning, then zoom in to check legibility.'],pitfall:'Decorative fonts and arbitrary spacing can weaken readability even when each choice looks attractive on its own.',practice:'Design a simple event announcement with a headline, date, location and call to action. Check whether a new viewer finds those four items quickly.'}],
        [/colour|color|palette|contrast/, {core:'Colour choices need to support both meaning and legibility. A palette usually works better when one colour leads, a second supports, and neutrals provide breathing room.',steps:['Identify the audience and mood before choosing colours.','Test foreground/background contrast for every text size.','Preview the palette on the actual platform or print context.'],pitfall:'A palette that looks good on your own screen may fail for small text, low brightness or colour-vision differences.',practice:'Create a three-colour palette and use it on a card with a heading, body text and button. Check contrast before exporting.'}],
        [/logo|brand|identity|guideline|social media branding/, {core:'A brand identity is a repeatable visual system, not just a logo. Consistency comes from shared type, colour, imagery, spacing and tone across different formats.',steps:['List the brand’s audience, promise and personality.','Choose a compact set of logo, colour and typography rules.','Test the identity on at least two different formats and sizes.'],pitfall:'A logo can be attractive but still fail if it is unreadable at small sizes or inconsistent with the brand’s audience.',practice:'Create a mini identity sheet for a fictional business with logo usage, two type styles, a colour palette and one social post.'}],
        [/composition|hierarchy|alignment|principle|element|layout|flyer|advertisement/, {core:'Composition guides attention through scale, contrast, alignment, proximity and whitespace. The viewer should understand what matters first, what it means, and what action to take.',steps:['Define the single most important message.','Group related information and align elements to a consistent structure.','Remove anything that competes with the primary message.'],pitfall:'Filling every empty space usually makes the design harder to understand rather than more complete.',practice:'Make a promotional flyer, then remove one decorative element and compare which version communicates the offer more clearly.'}],
        [/canva|photopea|photoshop|illustrator|software|export/, {core:'The tool matters less than choosing a workflow that keeps the work editable and exports correctly. Different destinations need different dimensions, formats and quality settings.',steps:['Set the canvas dimensions for the final destination.','Keep source elements organised and editable while working.','Export a delivery copy and reopen it to check quality and missing assets.'],pitfall:'Do not assume one export file is suitable for social media, print and future editing.',practice:'Export one design for a screen-based post and prepare a separate print-ready version; note the differences in dimensions and format.'}]],
      'Video Editing': [
        [/resolution|frame rate|fps/, {core:'Resolution controls image dimensions, while frame rate describes how many frames are shown per second. Both should match the footage, motion and delivery target rather than simply being set to the largest number.',steps:['Check the source footage properties.','Choose a sequence and export profile for the destination.','Export a short test and inspect motion, sharpness and file size.'],pitfall:'Changing frame rate without understanding the source can create repeated frames, dropped frames or unnatural motion.',practice:'Compare a short clip exported with two sensible frame-rate settings and write down which preserves the intended motion.'}],
        [/cut|trim|timeline|organis|media|project files|b-roll/, {core:'An edit is a sequence of decisions about information, rhythm and continuity. Clean timelines and organised media make it easier to revise without losing source material.',steps:['Sort source clips into clear folders or bins.','Trim around the action or phrase that carries meaning.','Review the cut in context, including the moments before and after it.'],pitfall:'A technically clean cut can still interrupt a thought, movement or emotion if timing is judged in isolation.',practice:'Create a 20–30 second sequence with a clear beginning, middle and end; remove pauses that do not add meaning.'}],
        [/transition|audio|voiceover|music|sound effect|noise|mix|sync/, {core:'Audio continuity is essential to a professional edit. Dialogue should remain intelligible, music should support rather than compete, and sound effects should feel connected to the action.',steps:['Sync dialogue and picture before detailed trimming.','Balance voice, music and effects at a comfortable level.','Listen on headphones and ordinary speakers for clipping, noise and sudden level changes.'],pitfall:'A loud mix is not automatically a clear mix; competing sounds can hide the message.',practice:'Mix a short voiceover with background music, then compare the dialogue clarity before and after lowering the music.'}],
        [/text|keyframe|speed|green screen|effect|animation/, {core:'Effects should reinforce meaning, motion or visual continuity. Keyframes control how a property changes over time, so timing and easing matter as much as the values themselves.',steps:['Decide what the viewer should notice.','Animate only the properties needed to create that result.','Preview at full speed and remove motion that distracts or feels abrupt.'],pitfall:'Applying maximum effects to every clip makes a sequence visually noisy and weakens emphasis.',practice:'Animate a title into the frame and out again with a deliberate start, readable hold and clean exit.'}],
        [/hook|pacing|retention|short-form|story|colour correction|export|youtube|instagram|publish/, {core:'Publishing combines storytelling with technical delivery. The opening should establish a reason to watch, the pacing should keep each beat useful, and the export must suit the destination.',steps:['Identify the audience and the one takeaway.','Remove repeated information and check the first few seconds.','Review colour, audio, captions, safe framing and export settings for the target platform.'],pitfall:'A video can be technically correct but still lose viewers if the opening is unclear or the pacing delays the payoff.',practice:'Create a short vertical edit with a hook, useful middle and clear ending; watch once without sound to check visual clarity.'}]],
      'Picture Editing': [
        [/format|resolution|crop/, {core:'Image dimensions, aspect ratio and file format affect detail, framing, transparency and file size. Choose them based on where the image will be used.',steps:['Keep an untouched source copy.','Crop to the intended composition and output ratio.','Export at the required dimensions and reopen the exported file.'],pitfall:'Upscaling a small image cannot recreate detail that was never captured.',practice:'Prepare the same photo for a square social tile and a wide banner without stretching the subject.'}],
        [/layer|non-destructive/, {core:'Layers and adjustment tools let you edit parts of an image independently. Non-destructive methods preserve the source and make revisions easier.',steps:['Duplicate or preserve the original layer.','Use masks or adjustment layers where possible.','Name important layers and inspect the image with changes toggled on and off.'],pitfall:'Flattening too early makes later corrections harder and can permanently remove useful edit options.',practice:'Make a colour adjustment on a separate layer and show that you can reduce or remove it without changing the original.'}],
        [/retouch|remove object|imperfection|background|composite|blend|lighting|shadow/, {core:'Believable retouching depends on texture, edge quality, lighting and perspective. The edit should solve the problem without leaving obvious repeated patterns or halos.',steps:['Inspect the image at both fit-to-screen and close zoom.','Make a small correction and compare it with the original.','Check edges, texture and light direction before exporting.'],pitfall:'Over-smoothing and inconsistent shadows make edits look artificial.',practice:'Remove a small distracting object, then inspect the surrounding texture and edges at 100% zoom.'}],
        [/brightness|contrast|saturation|hue|shadow|highlight|colour|color|grading/, {core:'Tonal and colour adjustments should preserve detail and support the intended mood. Work in small steps and keep a visual reference to avoid over-correction.',steps:['Correct exposure and white balance before creative grading.','Protect highlight and shadow detail while adjusting contrast.','Compare before/after and check skin or neutral objects for unwanted colour casts.'],pitfall:'More saturation or contrast is not always better; clipped detail cannot be recovered from a flattened export.',practice:'Correct a photo that is slightly dark and too warm, keeping bright areas detailed and neutral objects believable.'}]],
      'Web Development': [
        [/html|semantic|links|images|lists|forms/, {core:'HTML gives content structure and meaning. Semantic elements and labels help browsers, assistive technology and future developers understand the page.',steps:['Outline the content hierarchy before adding styling.','Use the element that best describes each content role.','Label form controls and test links with keyboard navigation.'],pitfall:'A page that looks right visually can still be confusing or inaccessible if its structure is meaningless.',practice:'Build a small page with a header, navigation, main content, list and labelled form using semantic elements.'}],
        [/selector|box model|typography|colour|color|flexbox|grid|position|responsive|css/, {core:'CSS controls layout and presentation. The box model, flexible sizing and responsive breakpoints help the same content adapt to different screen widths.',steps:['Inspect width, padding, border and margin when spacing looks wrong.','Use Flexbox for one-dimensional alignment and Grid for two-dimensional layouts when appropriate.','Test at a narrow viewport and at least one wider viewport.'],pitfall:'Fixed widths and scattered overrides can make a layout brittle on smaller screens.',practice:'Create a card layout that becomes one column on a phone and multiple columns on a wider screen.'}],
        [/variable|data type|condition|loop|function|array|object|dom|event|validation|javascript/, {core:'JavaScript adds behaviour through data, conditions, reusable functions and events. Robust code checks inputs and handles cases beyond the ideal example.',steps:['Define the expected input and output.','Separate repeated logic into a function where useful.','Test a normal case, an empty or invalid case, and a boundary case.'],pitfall:'Code that works for one hard-coded value may fail as soon as user input changes.',practice:'Build a small form that validates an input, shows a useful error message and displays a result only when the value is valid.'}],
        [/navigation|interactive|animation|transition|interface|form/, {core:'An interface should make the next action obvious and communicate state changes. Interaction, focus styles and motion should help users rather than surprise them.',steps:['Define what each control does and what feedback follows.','Ensure keyboard focus and accessible labels are visible.','Respect reduced-motion preferences and test the interface at mobile sizes.'],pitfall:'An animation can look smooth while hiding a slow or confusing interaction.',practice:'Build a navigation menu or toggle with a clear open/closed state and keyboard-accessible controls.'}],
        [/devtools|debug|git|github|project structure|plan the project|build the interface|final website/, {core:'A dependable development workflow makes problems reproducible and changes reviewable. Browser tools help isolate layout, console and network issues; version control records meaningful steps.',steps:['Reproduce the problem and note the conditions.','Inspect the console, DOM, network or relevant code.','Change one likely cause, test the fix and save a meaningful version-control checkpoint.'],pitfall:'Changing many unrelated things at once makes it difficult to identify what fixed or caused the problem.',practice:'Introduce a small bug in a practice page, use DevTools to locate it, fix it and record the change in a clear commit message.'}]],
      'Microsoft Word': [[/styles|table of contents|references|citations|mail merge|header|footer|page layout/, {core:'Professional Word documents rely on structure as well as appearance. Styles, section/page settings and automatic features make long documents easier to update and keep consistent.',steps:['Set page and paragraph structure before fine formatting.','Use styles and built-in tools for repeated elements.','Preview the document and update fields before sharing.'],pitfall:'Manual spaces and typed page numbers often break when the document changes.',practice:'Create a short report with heading styles, page numbers, a table and a generated table of contents.'}]],
      'Microsoft Excel': [[/sum|average|count|min|max|formula|if|and|or|reference/, {core:'Spreadsheet formulas should reference the correct cells and ranges. Relative references shift when copied; absolute references lock a row or column when required.',steps:['Check the intended inputs and expected output.','Write a formula using the right range and reference type.','Test a small known case and copy the formula only after checking it.'],pitfall:'A formula can look correct while silently excluding a row or shifting a reference.',practice:'Build a small expense sheet with totals and a conditional result; copy formulas down and verify the last row.'}], [/sort|filter|table|validation|conditional formatting|data entry|cells|workbook|worksheet/, {core:'Reliable data work starts with a consistent table structure. Sorting and filtering should operate on complete records, while validation and formatting help prevent or reveal errors.',steps:['Keep one record per row and clear headers in the first row.','Apply the tool to the full data range.','Check the results and preserve a clean original copy.'],pitfall:'Sorting a single column by itself can detach values from the records they belong to.',practice:'Create a sample sales table, filter one region and sort by date while keeping each row intact.'}], [/chart|visualisation|visualization|report|dashboard|budget|sales|payroll|spreadsheet/, {core:'A useful spreadsheet report answers a specific question. Choose a chart or summary that fits the comparison, label units and categories, and verify the source values.',steps:['Define the question the report should answer.','Clean the source data and choose a fitting summary or chart.','Check labels, units, totals and whether the main pattern is visible.'],pitfall:'A decorative chart with unclear labels can make correct data misleading.',practice:'Turn a small sales table into a chart with a clear title, labelled axes and a one-sentence insight.'}]],
      'Microsoft PowerPoint': [[/typography|colour|color|image|shape|alignment|hierarchy|layout|theme|slide/, {core:'A slide is a visual aid for one main idea. Strong hierarchy, readable type, consistent alignment and purposeful imagery let the audience understand the message quickly.',steps:['Write one takeaway for the slide.','Use a consistent layout and a readable text hierarchy.','Check the slide in slideshow view at a realistic distance.'],pitfall:'Shrinking text to fit every detail often makes the slide impossible to read.',practice:'Redesign a crowded slide so it communicates one key point with a headline, visual and a few supporting facts.'}], [/transition|animation|video|audio|interactive/, {core:'Transitions and multimedia should support sequence or meaning. Test timing and playback in slideshow mode, where issues may not appear in the editor.',steps:['Decide what the effect helps the audience understand.','Use consistent, restrained timing.','Rehearse the slide show and test any embedded media.'],pitfall:'An effect that looks impressive during editing can slow down the presentation or distract the audience.',practice:'Add one purposeful animation to reveal a process step-by-step, then rehearse the timing.'}], [/story|speaker notes|structure|pitch|presentation|interface|creating slides/, {core:'A presentation needs a clear beginning, logical progression and useful ending. Speaker notes should support delivery rather than duplicate every word shown on screen.',steps:['State the audience and desired takeaway.','Arrange slides in a logical sequence with one main point per slide.','Rehearse aloud and verify notes, links and media.'],pitfall:'Slides overloaded with paragraphs encourage reading instead of communicating.',practice:'Build a five-slide pitch with problem, proposed solution, evidence, plan and next step.'}]]
    };
    const fallback = {core:`This lesson focuses on ${title.toLowerCase()} as a repeatable skill. Start from the intended outcome, choose the appropriate tool or method, apply it in a controlled sequence, and inspect the result against the brief.`,steps:['Identify the goal and constraints before beginning.','Apply the method in small, reviewable steps.','Check the result against the goal and make one evidence-based improvement.'],pitfall:'Do not confuse completing the steps with meeting the brief; review the outcome from the user or client’s perspective.',practice:`Create a small example that demonstrates ${title.toLowerCase()}, save the source work, and write down one decision you made and why.`};
    return match(guides[courseName] || [], fallback);
  }

  function lessonOutcomeFor(courseName, title) {
    const t = String(title || '').toLowerCase();
    const rules = {
      'Graphic Design': [
        [/typography|font|type/, 'create a readable type hierarchy for a defined audience'],
        [/colour|color|contrast|palette/, 'choose and test a colour system for legibility and purpose'],
        [/logo|brand|identity|guideline/, 'apply consistent brand rules across at least two formats'],
        [/brief|audience|message/, 'translate a brief into a clear audience-focused design decision'],
        [/flyer|advertisement|social media|challenge|project/, 'produce a design deliverable that meets a written brief']
      ],
      'Video Editing': [
        [/resolution|frame rate|fps|aspect ratio|safe area/, 'choose project and delivery settings for a stated viewing context'],
        [/cut|trim|timeline|j-cut|l-cut|b-roll/, 'edit a sequence while preserving continuity and intended meaning'],
        [/audio|voiceover|music|sound|loudness|noise/, 'balance and verify audio so the main message remains intelligible'],
        [/keyframe|animation|speed|green screen|effect|transition/, 'apply an effect deliberately and verify that it supports the story'],
        [/caption|accessibility|export|youtube|instagram|publish/, 'prepare and inspect a finished export for its destination and audience'],
        [/hook|pacing|retention|story|structure/, 'shape a short sequence around a clear audience takeaway']
      ],
      'Picture Editing': [
        [/format|resolution|crop|profile|export/, 'prepare an image with correct dimensions, colour handling and output format'],
        [/layer|non-destructive/, 'make a reversible edit while preserving the original source'],
        [/retouch|object|imperfection|background|composite|blend|shadow|lighting/, 'make a controlled edit with believable edges, texture and lighting'],
        [/brightness|contrast|saturation|hue|colour|color|highlight|shadow/, 'correct tone and colour while retaining useful image detail']
      ],
      'Web Development': [
        [/html|semantic|link|image|list|form|metadata|title/, 'build meaningful, accessible page structure with correct labels and links'],
        [/css|selector|box model|flexbox|grid|responsive|layout|focus|colour|color/, 'implement a layout that adapts and remains usable at narrow and wide viewports'],
        [/javascript|variable|condition|loop|function|array|object|dom|event|validation|async|fetch|storage/, 'implement and test a behaviour for normal, invalid and boundary inputs'],
        [/debug|devtools|git|github|test|edge case|review|documentation|deployment|performance|launch/, 'reproduce, diagnose and verify a change using a repeatable development workflow'],
        [/accessibility|keyboard|navigation|interface|state|feedback/, 'make an interaction understandable, keyboard-operable and clear about its state']
      ],
      'Microsoft Word': [
        [/styles|table of contents|references|citations|mail merge|section|page break/, 'use Word structure and automation to create a document that remains maintainable'],
        [/cv|letter|report|template|document/, 'produce a professional document with consistent structure and a verified final export'],
        [/table|image|shape|header|footer|layout/, 'format page elements consistently and verify the saved layout']
      ],
      'Microsoft Excel': [
        [/sum|average|count|min|max|formula|if|and|or|reference|xlookup|lookup/, 'build a formula-driven result and verify it against known sample values'],
        [/sort|filter|table|validation|conditional formatting|data entry|cell|workbook|worksheet|clean/, 'organise and validate a dataset without breaking row relationships'],
        [/chart|visuali[sz]ation|report|dashboard|pivot|what-if|budget|sales|payroll/, 'summarise sample data accurately and communicate a clear finding']
      ],
      'Microsoft PowerPoint': [
        [/theme|slide master|layout|alignment|hierarchy|typography|colour|color|image|shape/, 'create consistent slides with readable hierarchy and purposeful visuals'],
        [/animation|transition|video|audio|media/, 'use and test media or motion only when it supports the message'],
        [/story|speaker notes|structure|pitch|presentation|rehearsal|presenter/, 'deliver a coherent presentation and verify timing, notes and media']
      ]
    };
    for (const [pattern, outcome] of (rules[courseName] || [])) if (pattern.test(t)) return outcome;
    return `apply ${title} to a small realistic task and verify the result against clear criteria`;
  }

  function lessonSuccessCriteria(courseName, title) {
    const t = String(title || '').toLowerCase();
    const common = ['The submitted result matches the stated task and includes the editable source where applicable.', 'The learner explains one important decision and how the result was checked.'];
    const specific = {
      'Graphic Design': ['The primary message is identifiable at a glance.', 'Typography, contrast, spacing and assets suit the brief and audience.', 'Export dimensions and asset permissions are checked.'],
      'Video Editing': ['The sequence communicates the intended idea and cuts preserve continuity.', 'Dialogue is intelligible; captions and safe areas are checked where relevant.', 'The exported file is played back and checked, not judged only in the timeline.'],
      'Picture Editing': ['The original is preserved and edits are reversible where practical.', 'Edges, texture, colour and lighting are checked at useful zoom levels.', 'The exported file matches the destination requirements.'],
      'Web Development': ['The feature works for expected and invalid inputs.', 'Keyboard access, labels, focus and responsive behaviour are checked.', 'Console/network errors and relevant edge cases are reviewed.'],
      'Microsoft Word': ['Heading structure, spacing, page breaks and spelling are checked.', 'Automatic fields and references are updated where used.', 'The saved or exported document is reopened and inspected.'],
      'Microsoft Excel': ['Formulas are used where required and not replaced by hard-coded results.', 'Ranges, references, blanks and at least one edge case are checked.', 'Totals, units, labels and data-row integrity are verified.'],
      'Microsoft PowerPoint': ['Each slide has a clear purpose and readable hierarchy.', 'Contrast, reading order, notes and media are checked where relevant.', 'The deck is rehearsed in slideshow mode and exported files are inspected.']
    };
    if (courseName === 'Forex Trading') return ['Use fictional or historical data only; do not place a live trade for this exercise.', 'Explain uncertainty, transaction costs and relevant risks without claiming that a pattern predicts the future.', 'Show the reasoning and calculations, then state the limits of the conclusion.'];
    const extra = (specific[courseName] || ['The result is checked against the lesson outcome.', 'The learner identifies one likely error and how to catch it.']);
    if (/accessibility|caption|keyboard|contrast|label/i.test(t)) extra.push('Accessibility is checked with more than colour or visual appearance alone.');
    return [...common, ...extra];
  }

  function genericLessonData(courseName, item) {
    const title = item.title;
    const module = item.moduleTitle;
    const course = COURSE_DATA[courseName];
    const topic = title.replace(/\s*[—–-]\s*Basics?$/i,'').trim();
    const guide = lessonGuideFor(courseName, title);
    const visualNeeded = /design|typography|colour|color|layout|composition|logo|brand|image|shape|hierarchy|chart|dashboard|timeline|transition|animation|audio|video|resolution|frame|crop|layer|retouch|background|lighting|html|css|javascript|dom|responsive|interface|code|form|table|formula|function|data|sorting|filter|presentation|slide|theme|diagram|document|page|header|footer|mail merge|reference|citation|budget|sales|payroll|pitch/i.test(title + ' ' + module);
    const courseImage = course?.image || '';
    const visualPath = `course-images/lesson-visuals/${slugifyCourse(courseName)}/${slugifyCourse(title)}.svg`;
    const visual = visualNeeded ? `
      <figure class="lesson-figure lesson-generated-visual">
        <img src="${visualPath}" alt="${escapeLessonText(courseName)} visual for ${escapeLessonText(title)}" loading="lazy">
        <figcaption>${escapeLessonText(topic)} — visual reference</figcaption>
      </figure>` : '';
    const focus = {
      'Graphic Design': 'visual communication, hierarchy, spacing, typography, colour and purposeful composition',
      'Video Editing': 'storytelling through timing, cuts, audio, visual continuity and deliberate pacing',
      'Picture Editing': 'clean image correction, retouching, layers, composition and controlled visual changes',
      'Web Development': 'how the browser interprets structure, styling and interaction to produce a usable website',
      'Microsoft Word': 'creating clear, consistent and professional documents using Word tools and document structure',
      'Microsoft Excel': 'organising information in a spreadsheet, calculating results and presenting data clearly',
      'Microsoft PowerPoint': 'communicating an idea visually through slide structure, hierarchy, imagery and presentation flow'
    }[courseName] || 'practical skill development and a repeatable workflow';
    return {
      module, title,
      body: `<div class="lesson-intro-card"><span class="lesson-icon"><i class="fa-solid ${COURSE_ICONS[courseName] || 'fa-book-open'}"></i></span><div><strong>${escapeLessonText(title)}</strong><p>This lesson develops ${escapeLessonText(focus)} as part of the ${escapeLessonText(module)} module.</p></div></div>
      <h3>Learning outcome</h3>
      <p>By the end of this lesson, you should be able to <strong>${escapeLessonText(lessonOutcomeFor(courseName, title))}</strong></p>
      <h3>What you will learn</h3>
      <p>In this lesson, you will work through <strong>${escapeLessonText(topic)}</strong> and connect it to the practical workflow used throughout ${escapeLessonText(courseName)}.</p>
      <ul><li>Explain the purpose of ${escapeLessonText(topic.toLowerCase())} in this workflow.</li><li>Apply the relevant method to the sample task and preserve the editable source.</li><li>Check the result against observable criteria rather than relying on appearance alone.</li></ul>
      ${visual}
      <h3>Core lesson</h3>
      <p>${escapeLessonText(guide.core)}</p>
      <h3>Worked example</h3><p>${escapeLessonText(lessonWorkedExample(courseName, title))}</p>
      <h3>Check your understanding</h3><p>Before continuing, explain the difference between the main concept in this lesson and a common alternative. Identify what evidence would tell you that your result is correct.</p>
      <h3>A reliable workflow</h3><ol>${guide.steps.map(step => `<li>${escapeLessonText(step)}</li>`).join('')}</ol>
      <div class="lesson-example-box"><b><i class="fa-solid fa-lightbulb"></i> Common trap to avoid</b><p>${escapeLessonText(guide.pitfall)}</p></div>
      <h3>Practice task</h3><p>${escapeLessonText(guide.practice)}</p>
      <div class="lesson-example-box"><b><i class="fa-solid fa-flask"></i> Skill check</b><p>Save your source work or evidence. Explain the decision you made, what you checked, and one change you would make after reviewing the result.</p><ul>${lessonSuccessCriteria(courseName, title).map(item => `<li>${escapeLessonText(item)}</li>`).join('')}</ul></div>
      <h3>Self-check before moving on</h3><ol><li>Can you explain why the method fits the task?</li><li>Can you reproduce the result without copying the worked example?</li><li>Have you checked an edge case, accessibility need or export requirement where relevant?</li></ol>`
    };
  }

  function lessonWorkedExample(courseName, title) {
    const t = String(title || '').toLowerCase();
    if (courseName === 'Graphic Design') return /typography|font|type/.test(t) ? 'A community event poster has a headline, date and venue. Make the headline the strongest element, group date and venue together, and check that the information remains readable at phone size.' : /colour|color|palette|contrast/.test(t) ? 'For a charity poster, choose one main colour, one supporting colour and a neutral. Test the smallest text against its background before exporting.' : 'A client asks for a promotional post. Write the main message first, arrange supporting details by importance, and remove decoration that competes with the call to action.';
    if (courseName === 'Video Editing') return /audio|sound|voice|music/.test(t) ? 'A voiceover becomes difficult to hear when music starts. Lower the music under speech, listen on headphones and phone speakers, and check that no peaks distort.' : /cut|trim|timeline|pacing/.test(t) ? 'A speaker pauses before the key point. Trim dead time without cutting the breath or reaction that makes the sentence feel natural; replay the edit in context.' : 'Build a 20-second sequence from a wide shot, a detail shot and a reaction. Order them so the viewer understands the action without needing extra explanation.';
    if (courseName === 'Picture Editing') return /crop|composition/.test(t) ? 'A portrait for a profile image needs breathing room above the head. Crop for the intended platform, keep the subject clear and inspect the edges for accidental cut-offs.' : /colour|color|exposure|tone/.test(t) ? 'A photo looks too dark on a neutral display. Adjust exposure first, then highlights and shadows, and compare against the original to avoid losing detail.' : 'Retouch a small distraction on a duplicate layer or non-destructive adjustment, then toggle the edit to confirm the subject still looks natural.';
    if (courseName === 'Web Development') return /form|validation|input/.test(t) ? 'A signup form receives an empty email field. Add a clear label, browser validation and an understandable error message; test both keyboard use and invalid input.' : /responsive|layout|flex|grid/.test(t) ? 'A three-column card layout overflows on a narrow phone. Use a responsive breakpoint or flexible grid and test at a small viewport instead of shrinking text until it fits.' : 'A button should update a visible result. Connect the event to the correct state, test repeated clicks and confirm the feature still works after refreshing when persistence is expected.';
    if (courseName === 'Microsoft Word') return /table of contents|heading|style/.test(t) ? 'A six-page report needs a contents page. Apply built-in heading styles first, insert an automatic table of contents, then update it after changing page order.' : /mail merge/.test(t) ? 'A club needs personalised letters for 30 members. Keep names and addresses in a clean source table, preview several records and inspect one output before creating all letters.' : 'Before sending a report, inspect headings, page breaks, spelling, tables and the saved file format; reopen the exported copy to confirm the layout survived.';
    if (courseName === 'Microsoft Excel') return /formula|reference|sum|average|if|count/.test(t) ? 'A copied formula must calculate each row correctly. Fill it down, inspect relative versus absolute references, and test one result manually against the source cells.' : /sort|filter|data/.test(t) ? 'A sales table must show only one region. Apply a filter to the complete table and verify that product names and amounts remain on the same rows.' : 'A manager needs a monthly trend. Check the source data, choose a chart that fits the comparison, label the axes and verify one plotted value against the table.';
    if (courseName === 'Microsoft PowerPoint') return /slide master|theme|layout/.test(t) ? 'A 12-slide deck has inconsistent titles. Apply a shared layout or slide master, then check that special slides still suit their content.' : /animation|transition/.test(t) ? 'A process has three stages. Use one restrained transition or reveal order only if it clarifies the sequence, then rehearse timing in slideshow mode.' : 'For a five-minute pitch, give each slide one job, use readable type and rehearse the deck with the actual display size and any embedded media.';
    return `For “${title}”, create a small example, record the choices you made, test the result against the lesson's success criteria, and note one improvement.`;
  }

  function setupSeparateCourseLearning() {
    if (currentPage() !== 'course-learning') return;
    const courseName = getCourseFromURL();
    const course = COURSE_DATA[courseName];
    if (!course) return;

    const params = new URLSearchParams(location.search);
    const mode = params.get('mode') === 'video' ? 'video' : 'text';
    document.body.dataset.course = courseName.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    document.body.dataset.learningMode = mode;

    $('#learningCourseTitle').textContent = courseName;
    $('#learningCourseDescription').textContent = mode === 'video'
      ? 'A dedicated video-learning space for published tutorials and notes written specifically for each video.'
      : `Work through the complete ${courseName} curriculum with structured explanations, examples, practical tasks and visual learning.`;
    $('#learningModeBadge').textContent = mode === 'video' ? 'VIDEO GUIDES' : 'TEXT & IMAGES';
    $('#learningBack').href = `course.html?course=${encodeURIComponent(courseName)}`;
    $('#learningTextLink').href = `course-learning.html?course=${encodeURIComponent(courseName)}&mode=text`;
    $('#learningVideoLink').href = `course-learning.html?course=${encodeURIComponent(courseName)}&mode=video`;
    $('#learningTextLink').classList.toggle('active', mode === 'text');
    $('#learningVideoLink').classList.toggle('active', mode === 'video');

    const lessons = [];
    course.modules.forEach((m, mi) => m.lessons.forEach((title, li) =>
      lessons.push({ moduleIndex: mi, lessonIndex: li, moduleTitle: m.title, title })
    ));

    const legacyStorageKey = `skillearn_progress_${courseName.toLowerCase().replace(/[^a-z0-9]+/g,'_')}`;
    const baseStorageKey = `skillearn_progress_${slugifyCourse(activeEmail() || 'guest')}_${courseName.toLowerCase().replace(/[^a-z0-9]+/g,'_')}`;
    const storageKey = `${baseStorageKey}_${mode}`;
    // Keep reading progress and video progress fully separate. Migrate existing progress
    // into TEXT mode only so video mode never inherits text/image completion or position.
    if (mode === 'text' && !localStorage.getItem(storageKey)) {
      if (localStorage.getItem(baseStorageKey)) writeJSON(storageKey, readJSON(baseStorageKey, {completed:[],current:0}));
      else if (localStorage.getItem(legacyStorageKey)) writeJSON(storageKey, readJSON(legacyStorageKey, {completed:[],current:0}));
    }
    const saved = readJSON(storageKey, { completed: [], current: 0 });
    const forceStart = params.get('start') === '1';
    let current = forceStart ? 0 : Math.min(Math.max(Number(saved.current || 0),0), lessons.length - 1);
    const fullCourseAccess = hasCourseAccess(courseName);
    if (!fullCourseAccess) current = 0; // Only the first lesson is available as a free sample.
    const completed = new Set(Array.isArray(saved.completed) ? saved.completed.map(Number) : []);
    const playbackPositions = saved.playbackPositions && typeof saved.playbackPositions === 'object' ? {...saved.playbackPositions} : {};

    const moduleList = $('#moduleList');
    const lessonModule = $('#lessonModuleLabel');
    const lessonTitle = $('#lessonTitle');
    const badge = $('#lessonModeBadge');
    const textContent = $('#lessonContent');
    const videoContentElement = $('#videoLessonContent');
    // Distinct DOM containers prevent reading-mode text/images from being reused by video mode.
    textContent.hidden = mode === 'video';
    videoContentElement.hidden = mode !== 'video';
    const content = mode === 'video' ? videoContentElement : textContent;
    const lessonArea = document.querySelector('.course-lesson-area');
    const modulePanel = document.querySelector('.course-module-panel');
    const bar = $('#courseProgressBar');
    const label = $('#courseProgressLabel');
    const prev = $('#previousLesson');
    const next = $('#nextLesson');
    const done = $('#completeLesson');
    const challengeBtn = document.getElementById('lessonChallenge');
    const accessNotice = document.getElementById('courseAccessNotice');
    if (accessNotice) {
      accessNotice.hidden = fullCourseAccess;
      if (!fullCourseAccess) accessNotice.innerHTML = `<div class="course-access-notice-copy"><strong><i class="fa-solid fa-unlock-keyhole"></i> Free sample lesson</strong><span>You're previewing lesson 1. The rest of this course requires a purchase or active subscription.</span></div><a class="btn btn-primary" href="pricing.html?course=${encodeURIComponent(courseName)}">View access options</a>`;
    }

    function setupLessonImageLightbox() {
      const lightbox = document.getElementById('imageLightbox');
      const lightboxImg = document.getElementById('imageLightboxImg');
      const caption = document.getElementById('imageLightboxCaption');
      if (!lightbox || !lightboxImg || !caption) return;

      function closeLightbox() {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
        lightboxImg.removeAttribute('src');
        document.body.classList.remove('image-lightbox-open');
      }

      function openLightbox(img) {
        const src = img.currentSrc || img.src;
        if (!src) return;
        lightboxImg.src = src;
        lightboxImg.alt = img.alt || 'Expanded course image';
        const figure = img.closest('.lesson-figure');
        const figcaption = figure ? figure.querySelector('figcaption') : null;
        caption.textContent = figcaption ? figcaption.textContent : (img.alt || '');
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.classList.add('image-lightbox-open');
      }

      content.addEventListener('click', (event) => {
        const img = event.target.closest('.lesson-figure img');
        if (!img) return;
        event.preventDefault();
        openLightbox(img);
      });

      lightbox.querySelectorAll('[data-lightbox-close]').forEach(el => {
        el.addEventListener('click', closeLightbox);
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
      });
    }

    function saveProgress() {
      writeJSON(storageKey, { completed: [...completed], current, playbackPositions });
    }

    async function videoAssetFor(item) {
      const key = `${slugifyCourse(courseName)}:${slugifyCourse(item.title)}`;
      try {
        const localAsset = await window.SkillLearnLocalVideos?.get(key);
        if (localAsset) return localAsset;
      } catch (error) { console.warn('Could not read the local video library:', error); }
      return window.SKILLEARN_VIDEO_LESSONS?.[key] || null;
    }

    function safeMediaUrl(value) {
      if (typeof value !== 'string' || !value.trim()) return '';
      try { const url = new URL(value, window.location.href); return ['https:', 'http:', 'blob:'].includes(url.protocol) ? url.href : ''; }
      catch (_) { return ''; }
    }

    function renderPdfSourceLesson(courseName, item) {
      const key = `${courseName}::${item.title}`;
      const source = window.SKILLEARN_PDF_LESSON_CONTENT?.[key];
      const fallback = window.SKILLEARN_PDF_EXCERPTS?.[key];
      if (source?.pages?.length) {
        const pagesHtml = source.pages.map(page => {
          const images = (Array.isArray(page.images) ? page.images : []).map(image => `
            <figure class="lesson-figure">
              <img src="${htmlSafe(image.src)}" alt="${htmlSafe(image.alt || `Illustration from ${courseName} manual, page ${page.page}`)}" loading="lazy" decoding="async">
              <figcaption>${htmlSafe(image.caption || `Source manual page ${page.page}`)}</figcaption>
            </figure>`).join('');
          const pageText = String(page.text || '').trim();
          return `<section class="lesson-pdf-page" aria-label="Source manual page ${Number(page.page) || ''}">
            <div class="lesson-pdf-page-heading"><h3>${htmlSafe(page.heading || item.title)}</h3><span>Manual page ${Number(page.page) || ''}</span></div>
            ${images ? `<div class="lesson-visual-grid">${images}</div>` : ''}
            ${pageText ? `<div class="lesson-pdf-page-text">${htmlSafe(pageText).replace(/\r?\n/g, '<br>')}</div>` : ''}
            <p class="lesson-pdf-attribution">Source: ${htmlSafe(page.sourceFile || `${courseName} course manual`)} · page ${Number(page.page) || ''}</p>
          </section>`;
        }).join('');
        const hasExtractedText = source.pages.some(page => String(page.text || '').trim());
        const imageOnlyFallback = !hasExtractedText && fallback?.excerpt ? `<section class="lesson-pdf-page"><div class="lesson-pdf-page-heading"><h3>${htmlSafe(fallback.heading || item.title)}</h3><span>Related manual excerpt</span></div><div class="lesson-pdf-page-text">${htmlSafe(fallback.excerpt)}</div><p class="lesson-pdf-attribution">Text excerpt from the supplied ${htmlSafe(courseName)} manual; original visual shown above.</p></section>` : '';
        return `<section class="lesson-pdf-source"><p class="lesson-pdf-source-intro">This lesson uses text extracted from the supplied course manual. Original illustrations are shown with the lesson text, and source page numbers are retained for reference.</p>${pagesHtml}${imageOnlyFallback}</section>`;
      }
      if (fallback?.excerpt) {
        return `<section class="lesson-pdf-source"><div class="lesson-pdf-page"><div class="lesson-pdf-page-heading"><h3>${htmlSafe(fallback.heading || item.title)}</h3><span>Course manual excerpt</span></div><div class="lesson-pdf-page-text">${htmlSafe(fallback.excerpt)}</div><p class="lesson-pdf-attribution">Source excerpt from the supplied ${htmlSafe(courseName)} manual. A dedicated full-page passage for this exact lesson was not matched during extraction.</p></div></section>`;
      }
      return '';
    }

    function lessonData(item) {
      let data = window.FOREX_LESSON_CONTENT?.[item.title] || genericLessonData(courseName, item);
      if (courseName !== 'Forex Trading') {
        const sourceBody = renderPdfSourceLesson(courseName, item);
        if (sourceBody) data = {...data, body: sourceBody};
        else if (data?.body) {
          data = {...data, body: data.body + `<p class="lesson-pdf-missing-note">No dedicated passage for this exact lesson was found in the supplied ${htmlSafe(courseName)} manual. The existing guided explanation is retained rather than presenting unrelated source text as if it belonged here.</p>`};
        }
      }
      if (courseName !== 'Forex Trading' || !data?.body) return data;
      const notice = '<div class="lesson-example-box forex-learning-notice"><b><i class="fa-solid fa-circle-info"></i> Education and simulation only</b><p>This course explains financial-market concepts; it is not a recommendation to trade. Examples are hypothetical. Do not use borrowed money or money needed for essentials, and do not treat indicators, historical results or demo results as a promise of future outcomes.</p></div>';
      return {...data, body: notice + data.body};
    }

    async function videoContent(item) {
      // Video mode is deliberately independent: never read or render lessonData(),
      // text/image bodies, worked examples, or reading-mode figures here.
      const asset = await videoAssetFor(item);
      const videoUrl = safeMediaUrl(asset?.videoUrl);
      const captions = Array.isArray(asset?.captions) ? asset.captions.filter(track => safeMediaUrl(track?.src)) : [];
      const approvedDownloadUrl = asset?.downloadApproved === true ? safeMediaUrl(asset?.downloadUrl) : '';
      const player = videoUrl ? `
        <section class="skilllearn-video-frame" aria-label="Lesson video player">
          <video id="skilllearnLessonVideo" controls playsinline preload="metadata" ${safeMediaUrl(asset?.posterUrl) ? `poster="${htmlSafe(safeMediaUrl(asset.posterUrl))}"` : ''} aria-label="${htmlSafe(item.title)}">
            <source src="${htmlSafe(videoUrl)}" type="${htmlSafe(asset?.mimeType || 'video/mp4')}">
            ${captions.map(track => `<track kind="captions" src="${htmlSafe(safeMediaUrl(track.src))}" srclang="${htmlSafe(track.srclang || 'en')}" label="${htmlSafe(track.label || track.srclang || 'Captions')}" ${track.default ? 'default' : ''}>`).join('')}
            Your browser does not support HTML video.
          </video>
          <div class="video-player-meta"><span><i class="fa-solid fa-closed-captioning"></i> ${captions.length ? `${captions.length} caption/subtitle track${captions.length === 1 ? '' : 's'}` : 'Captions not yet supplied'}</span>${approvedDownloadUrl ? `<a class="btn btn-ghost btn-small" href="${htmlSafe(approvedDownloadUrl)}" download><i class="fa-solid fa-download"></i> Download approved video</a>` : '<span class="video-download-unavailable"><i class="fa-solid fa-shield-halved"></i> Download unavailable</span>'}</div>
        </section>` : `
        <div class="video-placeholder video-placeholder-pending">
          <div class="video-play"><i class="fa-solid fa-play"></i></div>
          <div><strong>Video not published yet</strong><p>No video is available for this lesson yet. An administrator can add a video and optional video-specific notes in the local development library.</p></div>
        </div>`;
      const videoNotes = String(asset?.videoNotes || '').trim();
      const notesSection = videoNotes ? `
        <section class="video-only-notes" aria-labelledby="videoOnlyNotesTitle">
          <span class="section-kicker">VIDEO-SPECIFIC NOTES</span>
          <h3 id="videoOnlyNotesTitle">Notes for this video</h3>
          <div class="video-only-notes-copy">${htmlSafe(videoNotes).replace(/\r?\n/g, '<br>')}</div>
        </section>` : `
        <section class="video-only-notes video-only-notes-empty" aria-label="Video notes">
          <span class="section-kicker">VIDEO-SPECIFIC NOTES</span>
          <p>No video-specific notes have been added yet.</p>
        </section>`;
      return `${player}${notesSection}`;
    }

    function setupVideoPlayback() {
      const video = document.getElementById('skilllearnLessonVideo');
      if (!video) return;
      const lessonIndex = current;
      const savedPosition = Math.max(0, Number(playbackPositions[lessonIndex] || 0));
      let restored = false;
      const persistPosition = () => {
        if (!Number.isFinite(video.currentTime)) return;
        playbackPositions[lessonIndex] = Math.floor(video.currentTime);
        saveProgress();
      };
      video.addEventListener('loadedmetadata', () => {
        if (!restored && savedPosition > 0 && Number.isFinite(video.duration)) {
          video.currentTime = Math.min(savedPosition, Math.max(0, video.duration - 1));
          restored = true;
        }
      });
      video.addEventListener('timeupdate', persistPosition);
      video.addEventListener('pause', persistPosition);
      video.addEventListener('ended', () => { playbackPositions[lessonIndex] = 0; saveProgress(); });
      window.addEventListener('pagehide', persistPosition, { once: true });
    }

    function scrollLessonToReading() {
      // Keep the page position stable. Move only the study panel so the learner
      // lands at the beginning of the actual reading content, not at the page top.
      if (!lessonArea || !content) return;
      requestAnimationFrame(() => {
        const target = Math.max(0, content.offsetTop - 12);
        lessonArea.scrollTo({ top: target, behavior: 'smooth' });
      });
    }

    let renderVersion = 0;
    async function render() {
      const thisRender = ++renderVersion;
      // Give lesson changes a subtle ease-in/ease-out transition without moving the whole page.
      if (content) {
        content.classList.remove('lesson-content-switching');
        void content.offsetWidth;
        content.classList.add('lesson-content-switching');
      }
      moduleList.innerHTML = course.modules.map((m, mi) => `
        <div class="course-module">
          <button class="module-heading" type="button" aria-expanded="true">
            <span><small>MODULE ${String(mi+1).padStart(2,'0')}</small><b>${esc(m.title)}</b></span>
            <i class="fa-solid fa-chevron-down"></i>
          </button>
          <div class="module-lessons">
            ${m.lessons.map((l,li) => {
              const i = lessons.findIndex(x => x.moduleIndex === mi && x.lessonIndex === li);
              const locked = !fullCourseAccess && i > 0;
              return `<button class="module-lesson ${i===current?'active':''} ${completed.has(i)?'done':''} ${locked?'is-locked':''}" type="button" data-learning-lesson="${i}" ${locked?'aria-label="Unlock '+htmlSafe(l)+' with course access"':''}>
                <span class="lesson-number">${locked?'<i class="fa-solid fa-lock"></i>':completed.has(i)?'<i class="fa-solid fa-check"></i>':String(li+1).padStart(2,'0')}</span>
                <span>${esc(l)}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      `).join('');

      $$('[data-learning-lesson]', moduleList).forEach(b => b.onclick = () => {
        const requestedLesson = +b.dataset.learningLesson;
        if (!fullCourseAccess && requestedLesson > 0) { goTo(`pricing.html?course=${encodeURIComponent(courseName)}`); return; }
        current = requestedLesson;
        saveProgress();
        render();
        scrollLessonToReading();
      });

      $$('.module-heading', moduleList).forEach(b => b.onclick = () => {
        const box = b.nextElementSibling;
        const open = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', String(!open));
        b.classList.toggle('collapsed', open);
        box.classList.toggle('collapsed', open);
      });

      const item = lessons[current];
      const data = mode === 'text' ? lessonData(item) : null;

      lessonModule.textContent = `MODULE ${String(item.moduleIndex+1).padStart(2,'0')} · ${item.moduleTitle}`;
      lessonTitle.textContent = item.title;
      badge.innerHTML = mode === 'text'
        ? '<i class="fa-solid fa-book-open"></i> Text & Images'
        : '<i class="fa-solid fa-circle-play"></i> Video Tutorial';

      if (mode === 'text') {
        content.innerHTML = data?.body || `<p>${esc(item.title)} lesson content.</p>`;
        if (courseName === 'Web Development') {
          content.insertAdjacentHTML('beforeend', `
            <section class="skilllearn-code-playground" aria-label="Interactive coding playground">
              <div class="code-playground-heading"><div><span class="section-kicker">PRACTISE IN SKILLEARN</span><h3>Code Playground</h3><p>Write HTML, CSS and JavaScript, then run your work in the preview. Code runs locally in a sandboxed preview.</p></div><div class="code-playground-actions"><button class="btn btn-primary" type="button" data-code-run><i class="fa-solid fa-play"></i> Run code</button><button class="btn btn-ghost" type="button" data-code-reset>Reset</button></div></div>
              <div class="code-playground-editors"><label>HTML<textarea data-code-html spellcheck="false"><main class="demo-card"><h1>Hello, SkillLearn!</h1><p>Edit this example and run it.</p><button id="demo-button">Try me</button><p id="demo-output" aria-live="polite"></p></main></textarea></label><label>CSS<textarea data-code-css spellcheck="false">body { font-family: system-ui; padding: 1rem; }
.demo-card { padding: 1rem; border-radius: 1rem; border: 1px solid #b9b4d8; }
button { padding: .6rem .9rem; border-radius: .6rem; cursor: pointer; }</textarea></label><label>JavaScript<textarea data-code-js spellcheck="false">document.querySelector('#demo-button')?.addEventListener('click', () => {
  document.querySelector('#demo-output').textContent = 'Your JavaScript is working!';
});</textarea></label></div>
              <div class="code-playground-preview-head"><b><i class="fa-solid fa-display"></i> Live preview</b><span>Sandboxed output</span></div><iframe title="Code output preview" data-code-preview sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe><p class="code-playground-note">Tip: start with a small change, run it, then inspect the result. This preview is for front-end HTML/CSS/JavaScript; it does not run server-side languages.</p>
            </section>`);
          const playground = content.querySelector('.skilllearn-code-playground');
          const htmlEditor = playground.querySelector('[data-code-html]');
          const cssEditor = playground.querySelector('[data-code-css]');
          const jsEditor = playground.querySelector('[data-code-js]');
          const preview = playground.querySelector('[data-code-preview]');
          const initial = [htmlEditor.value, cssEditor.value, jsEditor.value];
          const runCode = () => {
            const safeCss = cssEditor.value.replace(/<\/style/gi, '<\\/style');
            const safeJs = jsEditor.value.replace(/<\/script/gi, '<\\/script');
            preview.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${safeCss}</style></head><body>${htmlEditor.value}<script>${safeJs}\n<\/script></body></html>`;
          };
          playground.querySelector('[data-code-run]').addEventListener('click', runCode);
          playground.querySelector('[data-code-reset]').addEventListener('click', () => { [htmlEditor.value,cssEditor.value,jsEditor.value] = initial; runCode(); });
          runCode();
        }
      } else {
        const renderedVideoContent = await videoContent(item);
        if (thisRender !== renderVersion) return;
        content.innerHTML = renderedVideoContent;
        setupVideoPlayback();
      }

      const pct = Math.round(completed.size / lessons.length * 100);
      bar.style.width = `${pct}%`;
      label.textContent = `${pct}% complete`;
      prev.disabled = current === 0;
      const isFinalLesson = current === lessons.length - 1;
      next.disabled = false;
      next.innerHTML = !fullCourseAccess ? 'Unlock full course <i class="fa-solid fa-lock"></i>' : isFinalLesson
        ? 'Take a Challenge <i class="fa-solid fa-bullseye"></i>'
        : 'Next lesson <i class="fa-solid fa-arrow-right"></i>';
      next.classList.toggle('lesson-challenge-button', isFinalLesson);
      next.setAttribute('aria-label', isFinalLesson ? 'Go to Challenges' : 'Go to next lesson');
      done.innerHTML = completed.has(current)
        ? 'Lesson completed <i class="fa-solid fa-check"></i>'
        : 'Mark lesson complete <i class="fa-solid fa-check"></i>';
      done.classList.toggle('completed', completed.has(current));
      if (challengeBtn) {
        challengeBtn.innerHTML = `Lesson challenge <i class="fa-solid fa-bullseye"></i>`;
        challengeBtn.onclick = () => {
          if (!fullCourseAccess) { goTo(`pricing.html?course=${encodeURIComponent(courseName)}`); return; }
          saveProgress();
          goTo(`challenges.html?course=${encodeURIComponent(courseName)}&lesson=${encodeURIComponent(item.title)}`);
        };
      }
      saveProgress();
      requestAnimationFrame(() => {
        const activeLesson = moduleList.querySelector('.module-lesson.active');
        if (activeLesson && modulePanel) {
          const r = activeLesson.getBoundingClientRect();
          const p = modulePanel.getBoundingClientRect();
          if (r.top < p.top + 48 || r.bottom > p.bottom - 24) activeLesson.scrollIntoView({block:'nearest', behavior:'smooth'});
        }
        scrollLessonToReading();
      });
    }

    prev.onclick = () => {
      if (current > 0) { current--; saveProgress(); render(); scrollLessonToReading(); }
    };
    next.onclick = () => {
      if (!fullCourseAccess) { goTo(`pricing.html?course=${encodeURIComponent(courseName)}`); return; }
      if (current === lessons.length - 1) {
        saveProgress();
        goTo(`challenges.html?course=${encodeURIComponent(courseName)}`);
        return;
      }
      current++; saveProgress(); render(); scrollLessonToReading();
    };
    done.onclick = () => {
      const wasComplete = completed.has(current);
      if (wasComplete) completed.delete(current);
      else {
        completed.add(current);
        if (completed.size === lessons.length) {
          addNotification(activeEmail(), 'Course lessons completed', `You have marked all ${lessons.length} lessons in ${courseName} complete. Continue with the course challenges to demonstrate your skills.`, `challenges.html?course=${encodeURIComponent(courseName)}`, 'success');
        } else if (completed.size > 0 && completed.size % 5 === 0) {
          addNotification(activeEmail(), 'Learning milestone reached', `You have completed ${completed.size} lessons in ${courseName}. Keep your momentum going.`, `course-learning.html?course=${encodeURIComponent(courseName)}`, 'success');
        }
      }
      saveProgress();
      render();
    };

    render();
    // Image lightbox belongs only to the Text & Images experience.
    if (mode === 'text') setupLessonImageLightbox();
  }


  function setupChallengesPage() {
    if (currentPage() !== 'challenges') return;
    const grid = document.getElementById('challengeGrid');
    const focus = document.getElementById('challengeFocus');
    if (!grid || !window.SKILLEARN_CHALLENGES) return;

    const params = new URLSearchParams(location.search);
    const courseName = params.get('course') || '';
    const lessonName = params.get('lesson') || '';
    const data = window.SKILLEARN_CHALLENGES[courseName];
    if (courseName && !hasCourseAccess(courseName)) {
      const title = document.getElementById('challengeHeroTitle');
      const intro = document.getElementById('challengeHeroText');
      if (title) title.textContent = 'Course access required';
      if (intro) intro.textContent = `The ${courseName} challenge channel is included with course access. Preview the sample lesson or view purchase and subscription options.`;
      grid.innerHTML = `<section class="course-access-lock-card"><i class="fa-solid fa-lock"></i><h2>Unlock the full course</h2><p>Practical challenges are available to learners with an active course purchase or subscription.</p><a class="btn btn-primary" href="pricing.html?course=${encodeURIComponent(courseName)}">View access options</a></section>`;
      if (focus) focus.hidden = true;
      return;
    }

    const iconFor = name => ({
      'Forex Trading':'fa-chart-line',
      'Graphic Design':'fa-pen-nib',
      'Video Editing':'fa-film',
      'Picture Editing':'fa-image',
      'Web Development':'fa-code',
      'Microsoft Word':'fa-file-word',
      'Microsoft Excel':'fa-file-excel',
      'Microsoft PowerPoint':'fa-file-powerpoint'
    }[name] || 'fa-bullseye');

    const courseInfo = {
      'Forex Trading': 'A practical challenge channel for the Forex Trading course, with one applied task for every lesson.',
      'Graphic Design': 'A practical challenge channel for the Graphic Design course, turning each lesson into a design exercise.',
      'Video Editing': 'A practical challenge channel for the Video Editing course, turning editing concepts into hands-on work.',
      'Picture Editing': 'A practical challenge channel for the Picture Editing course, with focused image-editing exercises.',
      'Web Development': 'A practical challenge channel for the Web Development course, with a working task attached to every lesson.',
      'Microsoft Word': 'A practical challenge channel for the Microsoft Word course, focused on professional document tasks.',
      'Microsoft Excel': 'A practical challenge channel for the Microsoft Excel course, focused on spreadsheet and data tasks.',
      'Microsoft PowerPoint': 'A practical challenge channel for the Microsoft PowerPoint course, focused on presentation tasks.'
    };

    const escText = v => htmlSafe(String(v || ''));

    function makeChallenge(course, module, lesson, index) {
      const lower = lesson.toLowerCase();
      let brief = `Apply what you learned in “${lesson}” by creating a small, practical piece of work. Show the steps you used and explain the decisions you made.`;
      let deliverable = `A completed ${lesson.toLowerCase()} exercise with a short explanation of your approach.`;
      let checks = ['The task directly demonstrates the lesson concept.','Your work is clear, complete and organised.','You can explain why you made your key decisions.'];
      if (/forex|currency|pip|lot|leverage|risk|reward|long|short|order|swap|margin|fibonacci|moving average|rsi|candlestick|support|resistance|fundamental|trading session|psychology|greed/i.test(lower)) {
        brief = `Using a fictional/demo Forex scenario, demonstrate your understanding of “${lesson}”. Mark the relevant information on a chart or written trade plan and explain your reasoning. Do not risk real money for this exercise.`;
        deliverable = 'A marked-up chart or written trade plan showing the setup, reasoning, risk considerations and expected outcome.';
        checks = ['Correctly applies the lesson concept.','Risk and assumptions are clearly stated.','The explanation is consistent with the evidence shown.'];
      } else if (/typography|colour|logo|brand|design|composition|layout|flyer|advertisement|social media/i.test(lower)) {
        brief = `Create a small design piece that deliberately applies “${lesson}”. Make the design suitable for a fictional client and explain the visual choices you made.`;
        deliverable = 'One finished design plus a short design rationale.';
      } else if (/video|editing|audio|timeline|transition|animation|keyframe|story|hook|pacing|colour correction|export/i.test(lower)) {
        brief = `Produce a short editing exercise focused on “${lesson}”. Use a small set of clips or sample media and show a clean before/after workflow.`;
        deliverable = 'A short edited clip or editing project export plus a brief process note.';
      } else if (/image|photo|retouch|background|layer|resolution|crop|colour|poster|composite/i.test(lower)) {
        brief = `Complete a focused image-editing exercise using “${lesson}”. Keep the edit controlled and explain what changed between the original and final result.`;
        deliverable = 'Before/after images and a short explanation of the editing process.';
      } else if (/html|css|javascript|dom|responsive|website|code|debug|git|github|interface|navigation|form|validation/i.test(lower)) {
        brief = `Build a small working web example that demonstrates “${lesson}”. Keep the scope focused and make the result usable on both desktop and mobile.`;
        deliverable = 'A working mini-project with the relevant HTML/CSS/JavaScript and a short explanation.';
      } else if (/word|document|cv|letter|report|table|header|footer|mail merge|citation|reference/i.test(lower)) {
        brief = `Create a professional document exercise demonstrating “${lesson}”. Use realistic placeholder information and apply consistent formatting.`;
        deliverable = 'One polished document file that demonstrates the requested Word skill.';
      } else if (/excel|spreadsheet|formula|function|data|sort|filter|chart|dashboard|budget|sales|payroll/i.test(lower)) {
        brief = `Build a small spreadsheet exercise demonstrating “${lesson}”. Use sample data, apply the correct operation and make the result easy to understand.`;
        deliverable = 'A completed spreadsheet with sample data, formulas/tools used and a clear result.';
      } else if (/powerpoint|presentation|slide|pitch|speaker|animation|theme/i.test(lower)) {
        brief = `Create a short presentation exercise focused on “${lesson}”. Keep the slides visually consistent and make the message easy to follow.`;
        deliverable = 'A short presentation deck with a clear structure and consistent visual design.';
      }
      const sourceChallenge = window.SKILLEARN_PDF_CHALLENGES?.[`${course}::${lesson}`];
      if (sourceChallenge) {
        brief = sourceChallenge.brief;
        deliverable = sourceChallenge.deliverable;
        checks = sourceChallenge.checks;
      }
      return {course,module,lesson,index,brief,deliverable,checks};
    }

    const forexQuizBank = {
      'What Is Forex?': {q:'A Nigerian freelancer receives payment in USD and converts part of it to NGN. Which statement best describes the exchange involved?', options:['One currency is exchanged for another in the foreign-exchange market.','The freelancer has bought company shares.','The exchange can only happen during the New York session.'], answer:0, why:'Forex is the market where one currency is exchanged for another; it is not limited to one trading session.'},
      'Reading Forex Quotes: Base & Quote Currency': {q:'A quote reads EUR/USD = 1.0850. What does the quote tell you?', options:['One euro is valued at 1.0850 US dollars.','One US dollar is valued at 1.0850 euros.','The euro has moved 1,085 pips today.'], answer:0, why:'The first currency is the base currency; the second is the quote currency. The price tells you how many quote-currency units one base unit costs.'},
      'Forex Trading Sessions, Overlaps & Liquidity': {q:'Why might a trader pay attention to the London–New York session overlap?', options:['It can bring higher participation and liquidity, though volatility can also rise.','It guarantees that every trade will be profitable.','Spreads and volatility always become zero during overlaps.'], answer:0, why:'Overlaps often bring more market participation. They do not guarantee direction or profit and can include sharp moves.'},
      'Going Long or Going Short': {q:'You expect GBP/USD to fall. Which position matches that view in a basic directional trade?', options:['Short GBP/USD','Long GBP/USD','Buy more GBP/USD only after it rises'], answer:0, why:'A short position generally benefits from a fall in the pair, before costs and other complications.'},
      'Lot Size & Leverage': {q:'A platform offers higher leverage. What is the most accurate conclusion?', options:['It can reduce the margin required but magnifies exposure and potential losses too.','It removes the risk of losing more than expected.','It guarantees a smaller spread.'], answer:0, why:'Leverage increases market exposure relative to the margin committed; it magnifies both gains and losses.'},
      'Pips & Pip Value': {q:'A standard non-JPY pair moves from 1.1050 to 1.1070. How large is the move?', options:['20 pips','2 pips','200 pips'], answer:0, why:'For most non-JPY pairs, one pip is 0.0001. A 0.0020 move is 20 pips.'},
      'Forex Orders': {q:'Price is currently 1.1000. You want to buy only if price rises through 1.1050, confirming a breakout attempt. Which order concept most closely fits?', options:['Buy stop above the current price','Buy limit below the current price','A sell stop above the current price'], answer:0, why:'A buy-stop is commonly placed above current price to trigger if price rises to that level. Execution and slippage are not guaranteed.'},
      'Leverage, Margin & Forced Closure': {q:'A leveraged position moves sharply against you and your available margin falls below the broker’s required level. What is the key risk?', options:['The broker may close some or all positions under its margin rules.','The position automatically becomes risk-free.','The stop-loss is guaranteed to execute at the exact requested price in every market.'], answer:0, why:'If margin requirements are breached, the broker may liquidate positions. Rules vary, and stop orders can slip in fast markets.'},
      'Risk-to-Reward Ratio': {q:'A hypothetical setup risks 12 pips to target 30 pips. What is its risk-to-reward ratio, written risk first?', options:['1:2.5','2.5:1','1:1.5'], answer:0, why:'30 divided by 12 is 2.5, so the ratio is 12:30, simplified to 1:2.5.'},
      'Win Rates & Trading Edge': {q:'A strategy wins 4 of 10 trades, with average wins of 3R and average losses of 1R. Ignoring costs, what is the net result?', options:['+6R: four wins make +12R and six losses make −6R.','−2R: a win rate below 50% must lose money.','0R: the win rate cancels the reward size.'], answer:0, why:'4 × 3R = +12R; 6 × 1R = −6R; net = +6R. This highlights why win rate alone is not enough.'},
      'Economic Data & News Trading': {q:'A major economic release is due in two minutes. What is the most responsible analysis step for a learner using a demo account?', options:['Check the event, expected-versus-actual context, volatility risk and pre-defined plan before acting.','Assume the currency must rise if the headline number is positive.','Increase leverage because news moves are predictable.'], answer:0, why:'Market reaction depends on expectations, details and positioning; a seemingly positive number does not guarantee a price rise.'},
      'Central Banks & Monetary Policy': {q:'A central bank unexpectedly signals higher future interest rates. What is the careful interpretation?', options:['The currency may strengthen, but the reaction depends on expectations and wider context.','The currency must strengthen immediately in every case.','The announcement has no possible effect on currency valuations.'], answer:0, why:'Rate expectations matter, but markets react to surprises relative to what was already priced in and to the full statement.'},
      'Support & Resistance': {q:'Price has reacted near the same area twice. What should you conclude?', options:['The area may be worth monitoring, but it is not a guaranteed reversal point.','Price cannot cross the area a third time.','The area proves the next candle direction.'], answer:0, why:'Support and resistance are zones for analysis, not guarantees. Confirmation and risk planning still matter.'},
      'Moving Averages — Basics': {q:'What is a key limitation of a moving average?', options:['It is based on past prices and can lag when the market changes quickly.','It predicts exact future prices without uncertainty.','It only works when price is completely flat.'], answer:0, why:'Moving averages smooth historical prices, so they lag and can give misleading signals in choppy conditions.'},
      'RSI — Basics': {q:'RSI is above 70. What is the most accurate beginner interpretation?', options:['Momentum is strong and the market may be overbought; it is not an automatic sell signal.','Price must fall on the next candle.','The asset is guaranteed to be overvalued fundamentally.'], answer:0, why:'RSI thresholds indicate momentum conditions, not certainty. Strong trends can remain overbought for a while.'},
      'Handling Losing Trades': {q:'Your planned stop is hit and the original setup is invalidated. What is the disciplined response?', options:['Record the result, review the plan and avoid impulsively increasing risk to win it back.','Immediately double position size to recover the loss.','Delete the trade from the journal because it was a loss.'], answer:0, why:'A planned loss is part of risk management. Chasing losses can turn a controlled loss into a larger problem.'},
      'Managing Greed': {q:'A trade reaches its planned target and you want to keep it open only because you feel you deserve more profit. What should guide the decision?', options:['The pre-defined plan and new evidence, not the feeling of wanting more.','The amount of profit you imagine you could make.','A rule that profitable trades should never be closed.'], answer:0, why:'A repeatable plan helps reduce emotional decisions. Any change should be based on a defined rule, not impulse.'},
      'Why Trade Forex?': {q:'Someone says Forex is attractive because it is open across several global sessions. What should a beginner also consider before deciding to trade?', options:['Costs, volatility, leverage, time availability and the possibility of losing money.','That market access guarantees income.','That a market open for many hours cannot move suddenly.'], answer:0, why:'Accessibility is not a guarantee of profit; risk, costs and personal circumstances matter.'},
      'Trading Forex Anywhere & Understanding Market Size': {q:'A friend argues that because Forex is a very large market, every retail trade is safe from slippage. What is wrong with this conclusion?', options:['Large overall market size does not guarantee liquidity or execution at every price for every pair and moment.','A large market always moves in one direction.','Retail orders are always filled at the exact requested price.'], answer:0, why:'Market size is an aggregate statistic; execution still depends on instrument, timing, liquidity, broker and volatility.'},
      'Currencies & Currency Pairs': {q:'When you buy EUR/USD, what are you doing in a basic spot-trading interpretation?', options:['Buying euros while selling US dollars in the pair.','Buying euros and keeping the dollars untouched.','Buying shares in the European Union.'], answer:0, why:'A currency pair expresses one currency relative to another: buying the pair means long the base and short the quote currency.'},
      'Forex Currency Pair Nicknames': {q:'You see “Cable” in a Forex discussion. Which pair does this nickname commonly refer to?', options:['GBP/USD','EUR/JPY','USD/CAD'], answer:0, why:'Cable is the common nickname for GBP/USD.'},
      'Major, Minor & Exotic Pairs': {q:'Which description best fits an exotic currency pair?', options:['A pair that combines a major currency with a currency from a smaller or emerging market, often with wider costs.','Any pair that includes the US dollar.','A pair that always has the tightest spread.'], answer:0, why:'Exotic pairs often include currencies from smaller or emerging markets and may have lower liquidity and wider spreads.'},
      'Swap & Carry Trading': {q:'A position is held overnight. What should a trader check when considering swap or rollover?', options:['The broker’s current long/short financing rates, the pair and the number of nights held.','Only the candle colour at the close.','Assume every position receives a positive payment.'], answer:0, why:'Overnight financing varies by pair, direction, broker and day; it can be a cost or credit and may change.'},
      'Position Sizing & Correlation': {q:'You hold two trades that both gain exposure to the US dollar in nearly the same direction. What hidden risk should you check?', options:['The positions may be correlated, so the combined exposure can be larger than it appears.','Correlation guarantees that both trades will win.','Each trade should be treated as completely unrelated automatically.'], answer:0, why:'Correlated positions can concentrate risk; size should be considered across the portfolio, not only trade by trade.'},
      'Introduction to Fundamental Analysis': {q:'Which evidence is most relevant to a fundamental view of a currency?', options:['Interest-rate expectations, inflation, employment and central-bank communication.','Only the colour of the last candlestick.','A nickname used for the currency pair.'], answer:0, why:'Fundamental analysis considers economic conditions, policy and events that can influence currency demand and expectations.'},
      'Event Risk & Headlines': {q:'A breaking headline appears, but details are unconfirmed and price spreads widen. What is the sensible first response?', options:['Verify the information and reassess risk before making a decision.','Assume the first headline tells the full story and immediately increase size.','Ignore execution costs because headlines are important.'], answer:0, why:'Headlines can be incomplete or revised; fast markets can widen spreads and increase slippage.'},
      'Introduction to Technical Analysis': {q:'What does technical analysis primarily study?', options:['Price behaviour and market data on charts to identify possible scenarios.','A guaranteed explanation of every price move.','Only a country’s annual budget.'], answer:0, why:'Technical analysis studies price and related market data; it identifies possibilities, not certainties.'},
      'Reading Bar & Candlestick Charts': {q:'On a standard candlestick, what does the wick show?', options:['The high and low reached during that candle’s time period.','Only the opening price.','The number of traders who bought.'], answer:0, why:'The candle body shows the open-close range; the wicks extend to the period’s high and low.'},
      'Common Candlestick Patterns I': {q:'You identify a familiar bullish-looking candle pattern in a strong downtrend. What is the careful conclusion?', options:['Treat it as a possible signal and look at context and confirmation rather than assuming reversal.','Assume the trend must reverse immediately.','Ignore where the pattern appears.'], answer:0, why:'Candlestick patterns are context-dependent and do not guarantee a move.'},
      'Common Candlestick Patterns II': {q:'Two traders identify the same candle pattern, but one sees it at resistance and the other in the middle of a range. Why might their interpretations differ?', options:['Location and broader market context affect how a pattern is interpreted.','The pattern has the same guaranteed outcome everywhere.','Candlesticks are unrelated to time periods.'], answer:0, why:'Patterns should be read with structure, trend, levels and confirmation.'},
      'Chart Patterns: Head & Shoulders': {q:'A possible head-and-shoulders pattern has not broken its neckline. What is the more careful interpretation?', options:['It is not confirmed; wait for the defined confirmation and manage risk.','The pattern is complete as soon as the right shoulder starts.','The next move is guaranteed downward.'], answer:0, why:'A chart pattern is a hypothesis until its criteria are met; false patterns occur.'},
      'Chart Patterns: Double Tops & Bottoms': {q:'Price tests a resistance area twice but has not broken the intervening support/neckline. What should you avoid assuming?', options:['That a confirmed double top already exists and price must fall.','That the repeated area may be worth monitoring.','That confirmation criteria matter.'], answer:0, why:'A potential double top needs confirmation; two tests alone do not guarantee a reversal.'},
      'Continuation Chart Patterns': {q:'A continuation pattern appears during a trend. What is the sound way to use it?', options:['Treat continuation as one scenario, define confirmation and invalidation, and plan risk.','Assume the trend will continue regardless of price action.','Remove the need for a stop or risk plan.'], answer:0, why:'Continuation patterns describe a possible scenario, not a promise.'},
      'Fibonacci Retracements I': {q:'You draw a Fibonacci retracement but choose the swing high and low inconsistently with the move being analysed. What is the main problem?', options:['The levels may be misplaced because the chosen swing points do not match the analysis.','Fibonacci levels become guaranteed support.','The tool no longer uses price data.'], answer:0, why:'The tool depends on selecting relevant swing points consistently; levels are reference zones, not guarantees.'},
      'Fibonacci Retracements II': {q:'Price reaches a commonly watched Fibonacci level. What is the most balanced interpretation?', options:['It is an area to watch for a reaction alongside other evidence, not an automatic entry.','A reversal is certain because the level is popular.','The wider trend and risk plan no longer matter.'], answer:0, why:'Fibonacci levels are often combined with structure and confirmation; they do not predict price with certainty.'},
      'Introduction to Indicators': {q:'Why can adding many indicators that use similar price data be unhelpful?', options:['They may repeat similar information and create a false sense of confirmation.','More indicators guarantee more accurate predictions.','Indicators eliminate the need to understand price.'], answer:0, why:'Many indicators are transformations of the same data; clarity and a tested method matter more than quantity.'},
      'Moving Average Crossovers': {q:'A short moving average crosses above a long moving average after a sharp price rally. What limitation should you remember?', options:['The crossover is based on past prices and may lag or whipsaw in choppy markets.','It guarantees that price will keep rising.','It removes all downside risk.'], answer:0, why:'Crossovers can lag and generate false signals, especially in sideways markets.'},
      'RSI — Trading Divergence': {q:'Price makes a new high while RSI makes a lower high. What does this divergence suggest?', options:['Momentum may be weakening, but it is not by itself a guaranteed reversal signal.','Price must reverse on the next candle.','The RSI calculation has no relationship to momentum.'], answer:0, why:'Divergence can warn of weakening momentum, but confirmation and context are still important.'},
      'Psychology & Forex Trading': {q:'You feel excited after three consecutive wins and want to double your next trade size without changing your plan. Which issue is this?', options:['Overconfidence that can lead to inconsistent risk-taking.','A reliable way to prove an edge.','A required step in every trading strategy.'], answer:0, why:'A short run of results does not prove certainty; keep position sizing aligned with predefined risk rules.'},
      'Building a Disciplined Trading Routine': {q:'Which routine is most useful for reviewing a demo trade objectively?', options:['Record the setup, planned risk, entry/exit reasons, result and one lesson against the rules.','Record only wins and ignore trades that break the plan.','Change the strategy after every single result.'], answer:0, why:'A consistent journal makes it easier to evaluate decisions across a meaningful sample rather than reacting emotionally.'}
    };

    function buildCourseQuiz(course, lesson) {
      const exactQuestion = window.LESSON_QUIZ_BANK?.[`${course}::${lesson}`];
      if (exactQuestion) return exactQuestion;
      const t = String(lesson || '').toLowerCase();
      const pick = (rules) => rules.find(([re]) => re.test(t))?.[1];
      const make = (q, good, wrong1, wrong2, why) => ({q, options:[good,wrong1,wrong2], answer:0, why});
      const banks = {
        'Graphic Design': [
          [/font|typograph|type layout|spacing/, make(`A client says the heading ${lesson.toLowerCase()} looks polished but the flyer is hard to scan. What should you inspect first?`, 'Clear type hierarchy, readable sizes and consistent spacing.', 'Add more decorative fonts to every line.', 'Reduce all text to the same size.', 'Type hierarchy and spacing help viewers find the important message quickly.')],
          [/colour|color|palette|contrast/, make(`While applying ${lesson.toLowerCase()}, two text colours look attractive but are difficult to read on the background. What is the most useful correction?`, 'Increase text/background contrast and check readability at actual viewing size.', 'Keep the colours because aesthetics always outweigh readability.', 'Add more colours until the text stands out.', 'Contrast should support readability and accessibility, not merely decoration.')],
          [/logo|brand|identity|guideline|social media branding/, make(`A small business needs a design that still feels recognisable on a profile icon and a printed flyer. Which approach best applies ${lesson.toLowerCase()}?`, 'Use a consistent visual system and test the design at different sizes.', 'Change the logo, palette and fonts for every platform.', 'Put every brand element into one crowded image.', 'A usable brand system stays coherent while adapting to different formats.')],
          [/composition|hierarchy|alignment|principle|element|layout/, make(`A poster contains all the correct information, but viewers do not notice the date or call to action. What is the best first revision for ${lesson.toLowerCase()}?`, 'Adjust visual hierarchy, spacing and alignment to guide the eye.', 'Shrink every element equally.', 'Add extra decoration around the edges.', 'Hierarchy directs attention toward the most important information.')],
          [/canva|photopea|photoshop|illustrator|software|export/, make(`You are preparing work in ${lesson.toLowerCase()} for a client who needs both a social post and a print-ready file. What should guide your workflow?`, 'Choose suitable dimensions, preserve editability, and export to the format and quality required for each use.', 'Export both uses to the same tiny compressed image without checking dimensions.', 'Flatten and delete the editable source before the client approves it.', 'The delivery format should match the destination while preserving a useful source file.')],
          [/flyer|advertisement|project|challenge/, make(`A fictional café asks for a promotion that people can understand in three seconds. Which result best demonstrates ${lesson.toLowerCase()}?`, 'One clear offer, strong hierarchy, legible details and a visible call to action.', 'A page filled with equal-sized text and unrelated graphics.', 'A beautiful background with no offer or contact details.', 'Real design work balances visual appeal with the audience’s task.')],
          [/brief|audience|message|client feedback|revision|licensing|file format|asset preparation/, make(`A client gives a new constraint during ${lesson.toLowerCase()}. What is the most professional next step?`, 'Clarify the audience and requirement, revise the design deliberately, and check the final assets and usage rights.', 'Ignore the new brief because the first version is already attractive.', 'Change random elements without checking whether the message still works.', 'Design revisions should respond to the brief and preserve consistency, readability and responsible asset use.')]
        ],
        'Video Editing': [
          [/resolution|frame rate|fps/, make(`A project for ${lesson.toLowerCase()} contains 30 fps footage, but the export looks uneven after forcing it to 60 fps. What should you check first?`, 'Match the sequence and export settings to the intended delivery and source footage.', 'Always choose the highest number regardless of the footage.', 'Lower the resolution until the motion looks smoother.', 'Frame rate and resolution should be chosen for the footage and destination, not simply maximised.')],
          [/cut|trim|timeline|organis|media|project files/, make(`While practising ${lesson.toLowerCase()}, a cut feels abrupt because the speaker’s sentence is split mid-thought. What is the most useful fix?`, 'Adjust the edit point around the phrase and preserve the intended meaning and rhythm.', 'Add a transition to every cut.', 'Increase playback speed until the gap is hidden.', 'Editing should protect continuity and meaning, not just remove frames.')],
          [/transition|b-roll|sync|audio|voiceover|music|sound effect|noise|mix/, make(`In a ${lesson.toLowerCase()} exercise, background music makes the narration hard to understand. What should you do?`, 'Lower the music under speech and balance levels while checking the mix on headphones and speakers.', 'Raise the music until it matches the narration.', 'Add more sound effects to cover the problem.', 'The mix should support dialogue and avoid masking important audio.')],
          [/text|keyframe|speed|green screen|effect|animation/, make(`A visual effect in ${lesson.toLowerCase()} draws attention away from the message. What is the best editorial decision?`, 'Reduce or refine the effect so it supports the story and remains consistent with the footage.', 'Add more effects to compete with it.', 'Apply maximum intensity to every clip.', 'Effects are useful when they serve clarity, continuity or story.')],
          [/hook|pacing|retention|short-form|story|colour correction|export|youtube|instagram|publish/, make(`You are finishing a short social video for ${lesson.toLowerCase()}. Which review is most likely to catch a real delivery problem?`, 'Check the opening, pacing, audio clarity, colour consistency, safe framing and platform export settings.', 'Only check whether the file opens on your own computer.', 'Use the same export settings for every platform without previewing.', 'Publishing includes both storytelling and technical checks for the destination.')],
          [/aspect ratio|safe area|j-cuts|l-cuts|audio levels|loudness|captions|accessibility/, make(`During ${lesson.toLowerCase()}, the edit looks fine in the editor but some important content is lost on a phone or without sound. What should you check?`, 'Review platform framing and safe areas, add accurate captions where appropriate, and test the final export on the target device.', 'Assume the platform will automatically fix framing and captions.', 'Crop the video more tightly and remove all supporting context.', 'Delivery checks should include framing, accessibility and the actual viewing context.')]
        ],
        'Picture Editing': [
          [/format|resolution|crop/, make(`A photo edited for ${lesson.toLowerCase()} looks sharp on screen but pixelated when enlarged. What should you check?`, 'The original pixel dimensions, intended output size and export settings.', 'Add saturation until the pixels disappear.', 'Save repeatedly as a low-quality JPEG.', 'Resolution and compression affect how much detail survives the final output.')],
          [/layer|non-destructive/, make(`You need to try several versions of ${lesson.toLowerCase()} without damaging the original photo. Which workflow is safest?`, 'Keep the original untouched and use separate layers, masks or adjustment layers.', 'Erase the original pixels before testing the change.', 'Merge every layer after each small edit.', 'Non-destructive editing keeps changes adjustable and reversible.')],
          [/retouch|remove object|imperfection|background|composite|blend|lighting|shadow/, make(`After ${lesson.toLowerCase()}, the edited subject looks pasted onto the background. What should you inspect?`, 'Edge quality, lighting direction, scale, colour temperature and contact shadows.', 'Add a strong blur over the entire image.', 'Increase contrast equally across every layer.', 'Believable composites need consistent edges, light and perspective.')],
          [/brightness|contrast|saturation|hue|shadow|highlight|colour|color|grading/, make(`A colour correction for ${lesson.toLowerCase()} makes the bright areas lose detail. What is the most sensible next step?`, 'Adjust highlights and tonal range carefully while comparing with the original.', 'Increase exposure further to make the image brighter.', 'Push saturation to maximum.', 'A controlled correction preserves detail and keeps the result believable.')],
          [/colour profile|export|client revision|versioning/, make(`A client requests a revision after you finished ${lesson.toLowerCase()}. What workflow best protects image quality and makes the change manageable?`, 'Keep the original and editable source, confirm the output profile and export a clearly named revised version.', 'Overwrite the only source file and repeatedly compress the same export.', 'Change the colour profile randomly until the file looks different.', 'Versioning and correct export settings make revisions safer and preserve the intended output.')]
        ],
        'Web Development': [
          [/html structure|semantic|links|images|lists|forms|html/, make(`While applying ${lesson.toLowerCase()}, the page looks correct but a screen reader cannot identify the main content. What should you improve?`, 'Use meaningful semantic HTML elements and appropriate labels.', 'Replace all elements with generic divs.', 'Put the entire page inside one image.', 'Semantic structure improves meaning, accessibility and maintainability.')],
          [/selector|box model|typography|colour|color|flexbox|grid|position|responsive|css/, make(`A layout from ${lesson.toLowerCase()} overflows on a narrow phone. What is the best first step?`, 'Inspect the box model and responsive layout rules at the failing viewport.', 'Hide all overflowing content without checking what is lost.', 'Set every element to a fixed desktop width.', 'Responsive layouts need constraints and layout rules that adapt to available space.')],
          [/variable|data type|condition|loop|function|array|object|dom|event|validation|javascript/, make(`A control built during ${lesson.toLowerCase()} works once but fails when the user changes the input. What should you inspect?`, 'Check the event flow, input values, conditions and edge cases in the code.', 'Duplicate the same event handler several times.', 'Remove validation so every value is accepted.', 'Reliable interaction depends on correct state, events and validation.')],
          [/navigation|interactive|animation|transition|interface|form/, make(`A user testing your ${lesson.toLowerCase()} cannot tell whether a button has worked. What is the most useful improvement?`, 'Provide a clear state change or feedback and ensure keyboard access works.', 'Make the button smaller so it looks less important.', 'Run the action without any visible response.', 'Usable interactions communicate state and remain accessible.')],
          [/devtools|debug|git|github|project structure|plan the project|build the interface|final website/, make(`A bug appears after a recent change during ${lesson.toLowerCase()}. Which workflow reduces guesswork?`, 'Reproduce the issue, inspect console/network or relevant code, isolate the change and test a fix.', 'Change several unrelated files at once.', 'Delete the project and start over immediately.', 'A repeatable debugging process isolates causes and verifies the result.')],
          [/metadata|page titles|variables|reuse|focus styles|accessibility|ui state|feedback|error handling|async|fetch|storage|testing|edge cases|code review|documentation|deployment|performance|optimisation|launch checklist/, make(`A feature added during ${lesson.toLowerCase()} works on your machine but may fail for another user. What is the most reliable next step?`, 'Test the expected path and edge cases, check accessibility and loading/error states, and verify the deployed result.', 'Assume the local preview proves the feature is production-ready.', 'Remove error handling so the feature cannot display an error.', 'Web features need validation across realistic inputs, user needs and the actual delivery environment.')]
        ],
        'Microsoft Word': [
          [/format|styles|table of contents|page layout|header|footer|reference|citation|mail merge/, make(`A long document created for ${lesson.toLowerCase()} needs consistent headings and a table of contents. What is the most maintainable approach?`, 'Apply built-in heading styles and generate the table of contents from them.', 'Format every heading manually with spaces and bold text only.', 'Type page numbers into the contents by hand before finishing.', 'Styles keep structure consistent and allow Word to update navigation and page references.')],
          [/table|image|shape|cv|letter|report|document|saving|file organisation|interface/, make(`Before delivering a document from ${lesson.toLowerCase()}, which check is most useful?`, 'Review layout, spelling, alignment, file name and whether the saved format meets the recipient’s needs.', 'Only check the first page.', 'Use repeated spaces to align every element and never preview print layout.', 'Professional documents need consistent formatting and a final review.')]
        ],
        'Microsoft Excel': [
          [/sum|average|count|min|max|formula|if|and|or|reference/, make(`A spreadsheet used for ${lesson.toLowerCase()} gives the wrong result after copying a formula down. What should you inspect first?`, 'Check cell references, ranges and whether any reference needs to be absolute.', 'Replace all formulas with typed answers.', 'Sort the rows until the result changes.', 'Copied formulas adjust relative references; absolute references lock needed rows or columns.')],
          [/sort|filter|table|data validation|conditional formatting|data entry|cells|workbook|worksheet/, make(`A colleague asks for ${lesson.toLowerCase()} on a sales sheet, but the totals must remain attached to the correct products. What should you do?`, 'Use the appropriate table/sort/filter tools on the full data range and verify the headers.', 'Sort only the sales column independently.', 'Delete rows that do not fit the current view.', 'Data tools should preserve each record as a complete row and keep the data structure intact.')],
          [/chart|visualisation|visualization|report|dashboard|budget|sales|payroll|spreadsheet/, make(`A report built during ${lesson.toLowerCase()} has many numbers but the manager cannot spot the main trend. What should you improve?`, 'Choose a chart or summary suited to the question, label it clearly and verify the source data.', 'Add 3D effects to every chart.', 'Hide the axis labels to make more room.', 'A useful visual makes the relevant comparison clear and accurately labelled.')],
          [/xlookup|lookup logic|duplicates|clean data|pivot tables|what-if/, make(`While using ${lesson.toLowerCase()}, you need a reliable answer from a changing dataset. Which approach is safest?`, 'Use the appropriate lookup, cleaning, summary or scenario tool, then verify the result against a small known example.', 'Hard-code the current result and remove the source data.', 'Change the source values until the answer looks plausible.', 'Spreadsheet analysis should remain traceable and should be checked against known values.')]
        ],
        'Microsoft PowerPoint': [
          [/typography|colour|color|image|shape|alignment|hierarchy|layout|theme|slide/, make(`A slide designed for ${lesson.toLowerCase()} looks crowded when projected. What is the best first improvement?`, 'Simplify the message, strengthen hierarchy and use consistent alignment and readable type.', 'Shrink all text until every sentence fits.', 'Add more animations to separate each line.', 'Slides work best when the audience can understand the main idea quickly.')],
          [/transition|animation|video|audio|interactive/, make(`An effect added during ${lesson.toLowerCase()} delays the presentation and distracts from the point. What should you do?`, 'Keep only effects that clarify sequence or meaning, and test timing in slideshow mode.', 'Apply a different animation to every object.', 'Set every transition to the longest duration.', 'Multimedia should support the speaker and not interrupt the message.')],
          [/story|speaker notes|structure|pitch|presentation|interface|creating slides/, make(`Before presenting the deck from ${lesson.toLowerCase()}, what is the most important rehearsal check?`, 'Confirm the story flows, key points are visible, media works and speaker notes support rather than duplicate the slides.', 'Read every paragraph directly from the screen without rehearsal.', 'Assume media will work because it worked during editing.', 'Presentation quality depends on both the message and a tested delivery.')],
          [/slide master|rehearsal|presenter view/, make(`Before delivering a deck using ${lesson.toLowerCase()}, which check prevents the most common avoidable problems?`, 'Verify shared slide formatting, rehearse timing in presentation mode, and test notes and media on the presentation setup.', 'Format each slide independently and skip rehearsal.', 'Assume presenter notes are visible to the audience by default.', 'Consistent master layouts and rehearsal make delivery more predictable.')]
        ]
      };
      const source = pick(banks[course] || []);
      if (source) return source;
      const defaults = {
        'Forex Trading': make(`In a fictional demo-market scenario about ${lesson.toLowerCase()}, which is the most disciplined next step?`, 'Check the relevant evidence, define the risk and invalidation point, and avoid treating a pattern or headline as a guarantee.', 'Increase position size because the setup sounds convincing.', 'Assume the next price move is certain and skip the risk plan.', 'Forex scenarios are uncertain. A sound learning process combines evidence, risk limits and an explicit plan; this is educational practice, not a live trade recommendation.'),
        'Graphic Design': make(`A client reviews your work on ${lesson}. Which result shows that the design solves the brief rather than merely looking decorative?`, 'The key message is clear, the layout supports the audience, and the final file meets the requested use.', 'The design contains the maximum number of effects.', 'The designer’s favourite colours are used regardless of the brief.', 'Design choices should serve the audience, purpose and delivery requirements.'),
        'Video Editing': make(`When reviewing your ${lesson} exercise, which test best checks editorial quality?`, 'Watch the whole sequence for story clarity, continuity, audio and delivery requirements.', 'Inspect only the first frame.', 'Add a transition anywhere a cut is visible.', 'A finished edit should work as a complete viewing experience.'),
        'Picture Editing': make(`How can you check whether your ${lesson} edit is ready to deliver?`, 'Compare it with the original, inspect edges and detail, and export for the intended use.', 'Judge only from a tiny thumbnail.', 'Overwrite the only original file.', 'A controlled review catches unwanted edits and export problems.'),
        'Web Development': make(`How should you verify a feature built for ${lesson}?`, 'Test the expected path, an edge case, keyboard use and a narrow viewport.', 'Assume it works because the first click succeeded.', 'Remove the checks that reveal errors.', 'A feature needs to behave reliably across realistic user conditions.'),
        'Microsoft Word': make(`What is the best final check for work produced in ${lesson}?`, 'Review consistency, structure, readability and the saved file before sharing it.', 'Use manual spaces for every alignment.', 'Skip previewing the finished document.', 'A reliable document workflow includes structural and visual review.'),
        'Microsoft Excel': make(`How should you verify a spreadsheet task in ${lesson}?`, 'Test the result with a small known example and check formulas, ranges and labels.', 'Assume the first displayed total is correct.', 'Remove formulas after calculating.', 'Checking with known values helps catch range and reference mistakes.'),
        'Microsoft PowerPoint': make(`How do you check a presentation task in ${lesson}?`, 'Run the slideshow and check clarity, consistency, timing and media playback.', 'Only inspect the slide thumbnails.', 'Add more text to avoid explaining the slide.', 'A deck must work in presentation mode, not only in the editor.')
      };
      return defaults[course] || null;
    }

    function getQuiz(course, lesson) {
      const source = (course === 'Forex Trading' ? forexQuizBank[lesson] : null) || buildCourseQuiz(course, lesson);
      if (!source) return null;
      // Rotate options deterministically so the correct answer is not always in the same position.
      const shift = [...lesson].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % source.options.length;
      const options = source.options.map((_, i) => source.options[(i + shift) % source.options.length]);
      return {...source, options, answer: (source.answer - shift + source.options.length) % source.options.length};
    }

    function challengeStorageKey(ch) {
      return `skillearn_challenge_work_${slugifyCourse(activeEmail() || 'guest')}_${slugifyCourse(ch.course)}_${slugifyCourse(ch.lesson)}`;
    }
    function isChallengeDone(ch) {
      try { return JSON.parse(localStorage.getItem(challengeStorageKey(ch)) || '{}').status === 'done'; }
      catch (_) { return false; }
    }

    function challengeCard(ch) {
      const xp = 300 + (ch.index % 4) * 100;
      const completed = isChallengeDone(ch);
      return `<article class="challenge-row-card">
        <div class="challenge-row-main">
          <div class="challenge-row-icon"><i class="fa-solid ${iconFor(ch.course)}" aria-hidden="true"></i></div>
          <div class="challenge-row-copy">
            <div class="challenge-row-kicker"><span>${escText(ch.course)}</span><em>${completed ? 'COMPLETED ✓' : 'LESSON CHALLENGE'}</em></div>
            <h3>${escText(ch.lesson)}</h3>
            <p>${escText(ch.brief)}</p>
            <div class="challenge-tags"><span>${escText(ch.module)}</span><span>Practical</span><span>Self-paced</span></div>
          </div>
        </div>
        <aside class="challenge-row-info">
          <span class="challenge-row-label">CHALLENGE INFO</span>
          <strong>+${xp} XP</strong>
          <span><i class="fa-solid fa-layer-group"></i>${escText(ch.module)}</span>
          <span><i class="fa-solid fa-circle-check"></i>1 lesson task</span>
          <button class="btn btn-dark" type="button" data-open-challenge="${ch.globalIndex}">Open challenge <i class="fa-solid fa-arrow-right"></i></button>
        </aside>
      </article>`;
    }

    function courseChannel(course, challenges) {
      const icon = iconFor(course);
      const count = challenges.length;
      return `<section class="challenge-course-channel" data-challenge-course="${escText(course)}">
        <div class="challenge-channel-main">
          <div class="challenge-channel-icon"><i class="fa-solid ${icon}" aria-hidden="true"></i></div>
          <div><span class="section-kicker">CHALLENGE CHANNEL</span><h2>${escText(course)}</h2><p>${escText(courseInfo[course] || 'A practical challenge channel connected to this course.')}</p></div>
        </div>
        <div class="challenge-channel-stat"><strong>${count}</strong><span>lesson challenges</span></div>
      </section>
      <div class="challenge-course-list">${challenges.map(challengeCard).join('')}</div>`;
    }

    const courseArtwork = {
      'Forex Trading':'course-images/forex.svg',
      'Graphic Design':'course-images/graphic-design.svg',
      'Video Editing':'course-images/video-editing.svg',
      'Picture Editing':'course-images/picture-editing.svg',
      'Web Development':'course-images/web-development.svg',
      'Microsoft Word':'course-images/word.svg',
      'Microsoft Excel':'course-images/excel.svg',
      'Microsoft PowerPoint':'course-images/powerpoint.svg'
    };

    function courseLandingCard(course, challenges) {
      const href = `challenges.html?course=${encodeURIComponent(course)}`;
      const artwork = courseArtwork[course] || 'course-images/forex.svg';
      const isForex = course === 'Forex Trading';
      const completedCount = challenges.filter(isChallengeDone).length;
      return `<a class="challenge-course-card${isForex ? ' challenge-course-card-forex' : ''}" href="${href}" data-challenge-course-card="${escText(course)}">
        <div class="challenge-course-card-art"><img src="${artwork}" alt="${escText(course)} challenge artwork" loading="lazy"><span class="challenge-art-badge"><i class="fa-solid ${iconFor(course)}" aria-hidden="true"></i> PRACTICAL CHALLENGES</span></div>
        <div class="challenge-course-card-content">
          <div class="challenge-course-card-kicker"><span>CHALLENGE CHANNEL</span><span class="challenge-course-level">Self-paced</span></div>
          <h2>${escText(course)}</h2>
          <p>${escText(courseInfo[course] || 'Practice what you learned with focused, hands-on tasks.')}</p>
          <div class="challenge-course-card-footer"><div class="challenge-course-card-stats"><strong>${completedCount}/${challenges.length}</strong><span>completed</span><i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>Track your progress</span></div><span class="challenge-course-card-cta">Explore challenges <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div>
        </div>
      </a>`;
    }

    const all = [];
    let globalChallengeIndex = 0;
    Object.keys(window.SKILLEARN_CHALLENGES).forEach(course => {
      let courseIndex = 0;
      window.SKILLEARN_CHALLENGES[course].forEach(module => {
        module.lessons.forEach(lesson => {
          const item = makeChallenge(course, module.title, lesson, courseIndex++);
          item.globalIndex = globalChallengeIndex++;
          all.push(item);
        });
      });
    });

    if (lessonName && data) {
      const courseChallenges = [];
      let courseIndex = 0;
      data.forEach(module => module.lessons.forEach(lesson => courseChallenges.push(makeChallenge(courseName, module.title, lesson, courseIndex++))));
      const found = courseChallenges.find(ch => ch.lesson === lessonName);
      if (found) {
        const key = challengeStorageKey(found);
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (_) { saved = {}; }
        const quiz = getQuiz(found.course, found.lesson);
        focus.hidden = false;
        focus.innerHTML = `<div class="challenge-focus-main">
          <span class="section-kicker">PRACTICAL ASSESSMENT</span><h2>${escText(found.lesson)}</h2>
          <p>${escText(found.brief)}</p>
          <div class="challenge-focus-meta"><span>${escText(found.course)}</span><span>${escText(found.module)}</span><span>Applied task</span></div>
          <section class="challenge-task-panel"><h3><i class="fa-solid fa-list-check"></i> Your brief</h3><p>${escText(found.deliverable)}</p><ol><li>Complete the task using the tools or method from the lesson.</li><li>Write what you did and explain one important decision.</li><li>Use the success checks before submitting your work for self-review.</li></ol></section>
          ${quiz ? `<section class="challenge-quiz-panel"><span class="challenge-panel-kicker">CHECK YOUR UNDERSTANDING</span><h3>${escText(quiz.q)}</h3><div class="challenge-quiz-options">${quiz.options.map((option,i)=>`<label class="challenge-quiz-option"><input type="radio" name="challengeQuizAnswer" value="${i}" ${String(saved.quizAnswer)===String(i)?'checked':''}><span>${escText(option)}</span></label>`).join('')}</div><button class="btn btn-ghost" type="button" id="checkChallengeAnswer">Check answer</button><p id="challengeQuizFeedback" class="challenge-feedback" aria-live="polite"></p></section>` : `<section class="challenge-quiz-panel"><span class="challenge-panel-kicker">THINK IT THROUGH</span><h3>What would you do in this situation, and why?</h3><p>Explain your approach in your own words. Refer to the lesson concept rather than just naming it.</p></section>`}
          <label class="challenge-response-label" for="challengeResponse">Your working notes / explanation</label><textarea id="challengeResponse" class="challenge-response" rows="5" placeholder="Describe your steps, decisions, calculations or design choices…">${escText(saved.response || '')}</textarea>
          <div class="challenge-evidence-upload"><label for="challengeEvidence"><i class="fa-solid fa-paperclip" aria-hidden="true"></i> Attach project evidence <span>(optional, up to 1 MB)</span></label><input id="challengeEvidence" type="file" accept="image/*,.pdf,.zip,.html,.css,.js,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mov,.mp3,.wav"><small>Upload a screenshot, document, project file or export. Your written explanation is also saved to your portfolio.</small></div>
          <div class="challenge-save-row"><button class="btn btn-ghost" type="button" id="saveChallengeDraft"><i class="fa-regular fa-floppy-disk"></i> Save draft</button><span id="challengeSaveStatus" aria-live="polite">${saved.updatedAt ? 'Draft saved on this device.' : 'Your work stays on this device.'}</span></div>
          <button class="btn btn-primary challenge-review-submit" type="button" id="submitChallengeReview"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Submit work for review</button>
        </div><aside class="challenge-brief"><span class="challenge-panel-kicker">SUCCESS CHECKLIST</span><h3>Before you finish</h3><p>Tick each item only when your work meets it.</p><div class="challenge-rubric">${found.checks.map((item,i)=>`<label><input type="checkbox" data-rubric-check="${i}" ${saved.checks && saved.checks.includes(i)?'checked':''}><span>${escText(item)}</span></label>`).join('')}</div><div class="challenge-completion-box"><b>Completion rule</b><p>Save a meaningful explanation, meet all success checks, and answer the knowledge question correctly when one is provided.</p><button class="btn btn-primary" type="button" id="challengeDoneBtn">${saved.status==='done'?'Practice completed ✓':'Mark practice complete'}</button><p id="challengeSubmitFeedback" class="challenge-feedback" aria-live="polite"></p></div><a class="challenge-back-link" href="challenges.html?course=${encodeURIComponent(found.course)}"><i class="fa-solid fa-arrow-left"></i> Back to ${escText(found.course)} challenges</a></aside>`;

        document.getElementById('challengeHeroTitle').innerHTML = `Put your skills <span>to the test.</span>`;
        document.getElementById('challengeHeroText').textContent = `Apply what you learned in ${found.lesson}. Save your working notes and use the checklist to review your practical result.`;
        grid.innerHTML = '';

        const response = document.getElementById('challengeResponse');
        const saveStatus = document.getElementById('challengeSaveStatus');
        const rubricChecks = () => [...focus.querySelectorAll('[data-rubric-check]')].filter(el => el.checked).map(el => Number(el.dataset.rubricCheck));
        const selectedAnswer = () => focus.querySelector('input[name="challengeQuizAnswer"]:checked')?.value;
        const persist = (status) => {
          const chosen = selectedAnswer(); const quizCorrect = !quiz ? null : (saved.checkedAnswer !== undefined && String(saved.checkedAnswer) === String(chosen) && saved.checkedCorrect === true); const attemptScore = quiz ? (quizCorrect ? Math.max(60, 100 - Math.max(0, Number(saved.attempts || 1) - 1) * 15) : 0) : null; const bestScore = quiz ? Math.max(Number(saved.bestScore || 0), attemptScore || 0) : null; const next = {response: response.value, checks: rubricChecks(), quizAnswer: chosen, checkedAnswer: saved.checkedAnswer, checkedCorrect: saved.checkedCorrect, quizCorrect, attempts: Number(saved.attempts || 0), score: bestScore, bestScore, lastAttemptScore: attemptScore, status: status || saved.status || 'draft', updatedAt: new Date().toISOString()};
          localStorage.setItem(key, JSON.stringify(next)); saved = next;
          if (saveStatus) saveStatus.textContent = 'Draft saved on this device.';
          return next;
        };
        document.getElementById('saveChallengeDraft').addEventListener('click', () => {
          persist('draft'); saveStatus.textContent = 'Draft saved successfully.';
        });
        if (quiz) {
          document.getElementById('checkChallengeAnswer').addEventListener('click', () => {
            const value = selectedAnswer();
            const feedback = document.getElementById('challengeQuizFeedback');
            if (value === undefined) { feedback.textContent = 'Choose an answer first.'; feedback.dataset.state = 'warn'; return; }
            const correct = Number(value) === quiz.answer;
            saved.checkedAnswer = value; saved.checkedCorrect = correct;
            saved.attempts = Number(saved.attempts || 0) + 1;
            const score = correct ? Math.max(60, 100 - Math.max(0, saved.attempts - 1) * 15) : 0;
            feedback.textContent = (correct ? `Correct · Attempt score: ${score}/100; best score: ${Math.max(Number(saved.bestScore || 0), score)}/100. ` : `Not quite · Attempt score: 0/100 on attempt ${saved.attempts}. `) + quiz.why;
            feedback.dataset.state = correct ? 'success' : 'error';
            persist(saved.status || 'draft');
          });
        }
        document.getElementById('challengeDoneBtn').addEventListener('click', () => {
          const feedback = document.getElementById('challengeSubmitFeedback');
          const answer = selectedAnswer();
          const allChecks = rubricChecks().length === found.checks.length;
          const enoughWriting = response.value.trim().length >= 25;
          const quizCorrect = !quiz || (saved.quizCorrect === true && answer !== undefined && Number(answer) === quiz.answer);
          if (!enoughWriting || !allChecks || !quizCorrect) {
            const needs = [];
            if (!enoughWriting) needs.push('write at least a couple of sentences about your work');
            if (!allChecks) needs.push('complete every success check');
            if (!quizCorrect) needs.push('answer the knowledge question correctly');
            feedback.textContent = 'Almost there — ' + needs.join(', ') + '.';
            feedback.dataset.state = 'warn';
            persist('draft');
            return;
          }
          const wasAlreadyDone = saved.status === 'done';
          persist('done');
          if (!wasAlreadyDone) addNotification(activeEmail(), 'Challenge completed', `You completed ${found.lesson} in ${found.course}. Keep going to unlock course achievements.`, 'challenges.html?course='+encodeURIComponent(found.course), 'success');
          maybeAwardCourseCertificate(found.course);
          const doneBtn = document.getElementById('challengeDoneBtn');
          doneBtn.textContent = 'Challenge completed ✓';
          feedback.textContent = 'Practice marked complete on this device. Use “Submit work for review” to add it to your profile portfolio.';
          feedback.dataset.state = 'success';
        });
        const submitForReview = $('#submitChallengeReview');
        submitForReview?.addEventListener('click', async () => {
          const feedback = document.getElementById('challengeSubmitFeedback');
          const answer = selectedAnswer();
          const allChecks = rubricChecks().length === found.checks.length;
          const responseText = response.value.trim();
          const quizCorrect = !quiz || (saved.quizCorrect === true && answer !== undefined && Number(answer) === quiz.answer);
          const fileInput = $('#challengeEvidence');
          const file = fileInput?.files?.[0];
          if (responseText.length < 50 || !allChecks || !quizCorrect) {
            const needs = [];
            if (responseText.length < 50) needs.push('write at least 50 characters explaining your work');
            if (!allChecks) needs.push('complete every success check');
            if (!quizCorrect) needs.push('answer the knowledge question correctly');
            feedback.textContent = 'Before submitting, ' + needs.join(', ') + '.';
            feedback.dataset.state = 'warn'; persist('draft'); return;
          }
          if (file && file.size > 1024 * 1024) { feedback.textContent = 'That file is larger than 1 MB. Please attach a smaller export or screenshot.'; feedback.dataset.state = 'warn'; return; }
          const saveRecord = fileData => {
            const account = getAccount() || {};
            const record = { id: `sub_${Date.now()}_${Math.random().toString(36).slice(2,8)}`, userEmail: activeEmail(), userName: account.name || account.username || 'Learner', course: found.course, module: found.module, lesson: found.lesson, brief: found.brief, response: responseText, fileName: file?.name || '', fileType: file?.type || '', fileData: fileData || '', status: 'submitted', submittedAt: new Date().toISOString(), feedback: '', quizQuestion: quiz?.q || '', quizCorrect: !!quizCorrect };
            const rows = getSubmissions(); rows.unshift(record); saveSubmissions(rows);
            addNotification(record.userEmail, 'Practical work submitted', `${record.course} · ${record.lesson} was added to your portfolio and is awaiting review.`, 'profile.html#portfolio', 'success');
            persist('done');
            feedback.textContent = 'Submitted for instructor review. You can track the work and feedback in Profile → My Portfolio.'; feedback.dataset.state = 'success';
            submitForReview.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Submitted for review'; submitForReview.disabled = true;
          };
          if (file) {
            const reader = new FileReader();
            reader.onload = () => saveRecord(String(reader.result || ''));
            reader.onerror = () => { feedback.textContent = 'The file could not be read. Try another file or submit without an attachment.'; feedback.dataset.state = 'error'; };
            reader.readAsDataURL(file);
          } else saveRecord('');
        });
        if (quiz && saved.quizAnswer !== undefined) {
          const feedback = document.getElementById('challengeQuizFeedback');
          if (saved.quizCorrect === true && Number(saved.quizAnswer) === quiz.answer) { feedback.textContent = `Correct · Score: ${Number(saved.score || 0)}/100. ` + quiz.why; feedback.dataset.state = 'success'; }
        }
        return;
      }
    }

    const coursesToRender = data
      ? [{course:courseName, challenges: all.filter(ch => ch.course === courseName)}]
      : Object.keys(window.SKILLEARN_CHALLENGES).map(course => ({course, challenges: all.filter(ch => ch.course === course)}));

    if (!courseName) {
      document.getElementById('challengeHeroTitle').innerHTML = `Choose a <span>challenge channel.</span>`;
      document.getElementById('challengeHeroText').textContent = 'Open a course to see its practical challenges. Each channel keeps the lesson tasks together on a dedicated page, so you can get straight to the work you want to do.';
      grid.classList.add('challenge-course-card-grid');
      grid.innerHTML = coursesToRender.map(group => courseLandingCard(group.course, group.challenges)).join('');
      return;
    }

    document.getElementById('challengeHeroTitle').innerHTML = `Explore <span>${escText(courseName)} challenges.</span>`;
    document.getElementById('challengeHeroText').textContent = `All ${coursesToRender[0]?.challenges.length || 0} practical challenges for ${courseName}, organised in one place. Choose a task to view its brief and completion checklist.`;
    grid.innerHTML = coursesToRender.map(group => courseChannel(group.course, group.challenges)).join('');

    grid.querySelectorAll('[data-open-challenge]').forEach(btn => btn.addEventListener('click', () => {
      const ch = all.find(item => item.globalIndex === +btn.dataset.openChallenge && (!courseName || item.course === courseName));
      if (ch) goTo(`challenges.html?course=${encodeURIComponent(ch.course)}&lesson=${encodeURIComponent(ch.lesson)}`);
    }));
  }

  // Shared registry: new SkillLearn pages can register here and the global AI can navigate to them.
  window.SkillLearnNavigation = SKILLEARN_NAVIGATION;

  function setupLandingScrollReveal() {
    if (currentPage() !== 'public-home') return;
    const sections = Array.from(document.querySelectorAll('body[data-page="public-home"] main > section'));
    if (!sections.length) return;
    sections.forEach((section, index) => {
      section.classList.add('sl-scroll-reveal');
      if (index === 0) section.classList.add('sl-landing-first');
    });

    const reduced = document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      sections.forEach(section => section.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, { threshold: [0, 0.12, 0.5], rootMargin: '-7% 0px -7% 0px' });

    sections.forEach(section => observer.observe(section));
  }

  window.addEventListener('pageshow', repairPageVisibility);

  document.addEventListener('DOMContentLoaded', () => {
    repairPageVisibility();
    setupThemeWatcher();
    if (!routeGuard()) return;
    setupNavigationTransitions();
    setupContinuousCosmicBackground();
    setupLandingScrollReveal();
    setupSignup(); setupSignin(); setupOnboarding();
    buildHeader();
    // Installable SL AI desktop-window support. This requires HTTPS or localhost.
    if (isLoggedIn()) {
      if (!document.querySelector('link[rel="manifest"]')) { const manifestLink=document.createElement('link'); manifestLink.rel='manifest'; manifestLink.href='sl-ai.webmanifest'; document.head.appendChild(manifestLink); }
      if ('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost' || location.hostname==='127.0.0.1')) { navigator.serviceWorker.register('sw.js').catch(error=>console.warn('SkillLearn app install support could not register its service worker.',error)); }
    }
    // The AI assistant belongs to the authenticated app shell, not to one page.
    // Keep a single instance on every logged-in route, including onboarding.
    if (isLoggedIn()) buildAI();
    setupProfile(); setupDashboardLearningStats(); setupSettings(); setupCourseLibrary(); setupCourseDetail(); setupSeparateCourseLearning(); setupChallengesPage(); setupInstructorReviews(); setupNotificationsPage(); setupHelpPage();
    setupSmartHeader();
  });
})();
