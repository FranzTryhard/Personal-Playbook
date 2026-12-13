/**
 * Personal Playbook Shared Shell & Design System UI Helpers
 * Maintains a persistent navigation shell, theme toggle, reusable UI components,
 * toast notifications, and safe HTML escaping.
 */
(function (global) {
  'use strict';

  var THEME_KEY = 'personal_playbook_theme';

  var NAV_ITEMS = [
    { id: 'today', label: 'Today', icon: 'today', href: '#/today' },
    { id: 'pressure-plan', label: 'Pressure Plan', icon: 'self_improvement', href: '#/pressure-plan' },
    { id: 'week-tasks', label: 'Week Tasks', icon: 'task_alt', href: '#/week-tasks' },
    { id: 'submission-center', label: 'Submission', icon: 'inventory_2', href: '#/submission-center' },
    { id: 'setup', label: 'Setup & Backup', icon: 'settings', href: '#/setup' }
  ];

  // When a page is shown inside a tabbed or stacked host page, its own big title is
  // replaced by a slim header so the host page's title is the only one on screen.
  var embedMode = false;
  function setEmbed(on) { embedMode = Boolean(on); }


  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getTheme() {
    try {
      return global.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
  }

  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      global.localStorage.setItem(THEME_KEY, next);
    } catch (e) {}

    var iconEl = document.getElementById('theme-toggle-icon');
    var labelEl = document.getElementById('theme-toggle-label');
    if (iconEl) iconEl.textContent = next === 'dark' ? 'light_mode' : 'dark_mode';
    if (labelEl) labelEl.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
    return next;
  }

  function toggleTheme() {
    return applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  // Reusable Design System Component Builders
  function pageHeader(opts) {
    if (embedMode) {
      var slimSub = opts.subtitle
        ? '<p class="font-body text-body-md pb-text-muted text-pretty max-w-2xl">' + escapeHtml(opts.subtitle) + '</p>'
        : '';
      var slimActions = opts.actionsHtml ? '<div class="flex flex-wrap items-center gap-gutter-sm shrink-0">' + opts.actionsHtml + '</div>' : '';
      if (!slimSub && !slimActions) return '';
      return '<header class="pb-page-header">' + '<div class="min-w-0">' + slimSub + '</div>' + slimActions + '</header>';
    }
    var eyebrow = opts.eyebrow ? '<span class="pb-eyebrow">' + escapeHtml(opts.eyebrow) + '</span>' : '';
    var subtitle = opts.subtitle
      ? '<p class="font-body text-body-md pb-text-muted text-pretty max-w-2xl">' + escapeHtml(opts.subtitle) + '</p>'
      : '';
    var actions = opts.actionsHtml ? '<div class="flex flex-wrap items-center gap-gutter-sm shrink-0">' + opts.actionsHtml + '</div>' : '';

    return (
      '<header class="pb-page-header">' +
        '<div class="flex flex-col gap-gutter-xs min-w-0">' +
          eyebrow +
          '<h1 class="font-headline text-headline-lg pb-text text-balance">' + escapeHtml(opts.title) + '</h1>' +
          subtitle +
        '</div>' +
        actions +
      '</header>'
    );
  }

  function emptyState(opts) {
    return (
      '<div class="pb-empty">' +
        '<span class="material-symbols-outlined text-[28px] pb-text-accent" aria-hidden="true">' + escapeHtml(opts.icon || 'inbox') + '</span>' +
        '<p class="font-title text-title-sm pb-text">' + escapeHtml(opts.title) + '</p>' +
        (opts.text ? '<p class="font-body text-body-sm pb-text-muted">' + escapeHtml(opts.text) + '</p>' : '') +
        (opts.actionHtml || '') +
      '</div>'
    );
  }

  var savedTimer = null;
  var lastRenderAt = 0;
  function markRendered() { lastRenderAt = Date.now(); }

  // Small "Saved" confirmation near the content. Ignored right after a page loads.
  function notifySaved() {
    try { document.dispatchEvent(new CustomEvent('playbook:saved')); } catch (e) { /* ignore */ }
    if (Date.now() - lastRenderAt < 500) return;
    var pill = document.getElementById('pb-saved-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'pb-saved-pill';
      pill.className = 'pb-saved-pill';
      pill.setAttribute('role', 'status');
      pill.setAttribute('aria-live', 'polite');
      pill.innerHTML = '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">check</span><span>Saved</span>';
      document.body.appendChild(pill);
    }
    pill.classList.add('is-visible');
    if (savedTimer) clearTimeout(savedTimer);
    savedTimer = setTimeout(function () { pill.classList.remove('is-visible'); }, 1400);
    if (global.PlaybookPolish) global.PlaybookPolish.refreshSoon();
  }

  function sectionHeader(opts) {
    var icon = opts.icon
      ? '<span class="material-symbols-outlined text-[20px] pb-text-primary shrink-0" aria-hidden="true">' + escapeHtml(opts.icon) + '</span>'
      : '';
    var subtitle = opts.subtitle
      ? '<p class="font-body text-body-sm pb-text-muted">' + escapeHtml(opts.subtitle) + '</p>'
      : '';
    var right = opts.rightHtml ? '<div class="flex items-center gap-gutter-sm shrink-0">' + opts.rightHtml + '</div>' : '';

    return (
      '<header class="pb-card-header">' +
        '<div class="flex flex-col gap-gutter-xs min-w-0">' +
          '<div class="flex items-center gap-gutter-sm">' +
            icon +
            '<h2 class="font-headline text-headline-md pb-text">' + escapeHtml(opts.title) + '</h2>' +
          '</div>' +
          subtitle +
        '</div>' +
        right +
      '</header>'
    );
  }

  function statCard(opts) {
    var valueIdAttr = opts.valueId ? ' id="' + escapeHtml(opts.valueId) + '"' : '';
    var subIdAttr = opts.subId ? ' id="' + escapeHtml(opts.subId) + '"' : '';
    var footer = opts.footerHtml ? '<div class="pt-gutter-xs">' + opts.footerHtml + '</div>' : '';

    return (
      '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
        '<header class="flex items-center justify-between gap-gutter-sm">' +
          '<span class="font-label text-label-md pb-text-muted">' + escapeHtml(opts.label) + '</span>' +
          '<span class="material-symbols-outlined text-[18px] pb-text-accent" aria-hidden="true">' + escapeHtml(opts.icon || 'analytics') + '</span>' +
        '</header>' +
        '<div class="flex flex-col gap-gutter-sm">' +
          '<span' + valueIdAttr + ' class="pb-stat-value">' + escapeHtml(opts.value) + '</span>' +
          (opts.progressHtml || '') +
          (opts.subtext ? '<span' + subIdAttr + ' class="font-body text-body-sm pb-text-muted tabular-nums">' + escapeHtml(opts.subtext) + '</span>' : '') +
        '</div>' +
        footer +
      '</article>'
    );
  }

  function badge(text, variant, id) {
    var map = {
      accent: 'pb-badge-accent',
      success: 'pb-badge-success',
      warning: 'pb-badge-warning',
      error: 'pb-badge-error',
      neutral: 'pb-badge-neutral'
    };
    var cls = map[variant] || 'pb-badge-neutral';
    var idAttr = id ? ' id="' + escapeHtml(id) + '"' : '';
    return '<span' + idAttr + ' class="pb-badge ' + cls + '">' + escapeHtml(text) + '</span>';
  }

  function renderShell(activeId) {
    var mount = document.getElementById('app-shell-nav');
    if (!mount) return;
    mount.className = 'contents';

    var currentTheme = getTheme();
    var navLinksHtml = NAV_ITEMS.map(function (item) {
      var isActive = item.id === activeId;
      var cls = isActive ? 'pb-nav-link is-active' : 'pb-nav-link';
      var ariaCurrent = isActive ? ' aria-current="page"' : '';

      return (
        '<a href="' + escapeHtml(item.href) + '" data-nav-id="' + escapeHtml(item.id) + '"' + ariaCurrent + ' class="' + cls + '">' +
          '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">' + escapeHtml(item.icon) + '</span>' +
          '<span>' + escapeHtml(item.label) + '</span>' +
        '</a>'
      );
    }).join('');

    mount.innerHTML =
      '<!-- Mobile Top Bar -->' +
      '<header id="app-mobile-bar" class="lg:hidden flex items-center justify-between px-gutter-md py-gutter-sm sticky top-0 z-30">' +
        '<a href="#/today" class="flex items-center gap-gutter-sm">' +
          '<span class="pb-brand-badge"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">menu_book</span></span>' +
          '<span class="font-headline text-title-sm pb-text">Personal Playbook</span>' +
        '</a>' +
        '<button id="mobile-nav-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="app-sidebar" class="pb-btn-secondary pb-btn-sm">' +
          '<span class="material-symbols-outlined text-[20px]">menu</span>' +
        '</button>' +
      '</header>' +

      '<!-- Mobile Drawer Backdrop -->' +
      '<div id="mobile-nav-backdrop" class="hidden fixed inset-0 pb-modal-backdrop z-40 lg:hidden"></div>' +

      '<!-- Persistent Left Sidebar -->' +
      '<aside id="app-sidebar" class="hidden lg:flex fixed lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto inset-y-0 left-0 z-50 w-60 shrink-0 flex-col justify-between p-gutter-md">' +
        '<div class="flex flex-col gap-gutter-lg">' +
          '<div class="flex items-center justify-between px-gutter-xs pt-gutter-xs">' +
            '<a href="#/today" class="flex items-center gap-gutter-sm min-w-0">' +
              '<span class="pb-brand-badge"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">menu_book</span></span>' +
              '<div class="flex flex-col min-w-0">' +
                '<span class="font-headline text-title-sm pb-text truncate">Personal Playbook</span>' +
                '<span class="font-body text-label-sm pb-text-muted">Dec 11 – Dec 19, 2026</span>' +
              '</div>' +
            '</a>' +
            '<button id="mobile-nav-close" type="button" aria-label="Close navigation menu" class="lg:hidden pb-btn-secondary pb-btn-sm">' +
              '<span class="material-symbols-outlined text-[18px]">close</span>' +
            '</button>' +
          '</div>' +
          '<nav aria-label="Primary" class="flex flex-col gap-gutter-xs">' +
            navLinksHtml +
          '</nav>' +
        '</div>' +
        '<div class="pt-gutter-md pb-divider-top px-gutter-xs flex flex-col gap-gutter-sm">' +
          '<button id="sidebar-theme-toggle" type="button" class="pb-btn-secondary pb-btn-sm w-full justify-between">' +
            '<span id="theme-toggle-label">' + (currentTheme === 'dark' ? 'Light mode' : 'Dark mode') + '</span>' +
            '<span id="theme-toggle-icon" class="material-symbols-outlined text-[16px]" aria-hidden="true">' + (currentTheme === 'dark' ? 'light_mode' : 'dark_mode') + '</span>' +
          '</button>' +
          '<div class="pb-side-progress" id="side-progress" aria-label="Submission progress">' +
            '<div class="flex items-center justify-between">' +
              '<span class="font-label text-label-md pb-text-muted">Submission</span>' +
              '<span id="side-progress-count" class="font-label text-label-md pb-text tabular-nums">0 / 21</span>' +
            '</div>' +
            '<div class="pb-progress-track"><div id="side-progress-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
          '</div>' +
          '<div class="flex items-center justify-between">' +
            '<span class="font-label text-label-md pb-text-muted">Auto-save</span>' +
            '<span id="save-indicator" class="pb-badge pb-badge-success">Local Ready</span>' +
          '</div>' +
          '<span class="font-body text-body-sm pb-text-muted">Saved in browser storage</span>' +
        '</div>' +
      '</aside>';

    bindShellEvents();
  }

  function setActiveNav(activeId) {
    var links = document.querySelectorAll('#app-sidebar a[data-nav-id]');
    links.forEach(function (link) {
      var isActive = link.getAttribute('data-nav-id') === activeId;
      link.className = isActive ? 'pb-nav-link is-active' : 'pb-nav-link';
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function closeDrawer() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('mobile-nav-backdrop');
    var openBtn = document.getElementById('mobile-nav-toggle');
    if (!sidebar || !backdrop) return;
    sidebar.classList.add('hidden');
    sidebar.classList.remove('flex');
    backdrop.classList.add('hidden');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
  }

  function openDrawer() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('mobile-nav-backdrop');
    var openBtn = document.getElementById('mobile-nav-toggle');
    if (!sidebar || !backdrop) return;
    sidebar.classList.remove('hidden');
    sidebar.classList.add('flex');
    backdrop.classList.remove('hidden');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
  }

  function bindShellEvents() {
    var openBtn = document.getElementById('mobile-nav-toggle');
    var closeBtn = document.getElementById('mobile-nav-close');
    var backdrop = document.getElementById('mobile-nav-backdrop');
    var sidebar = document.getElementById('app-sidebar');
    var themeBtn = document.getElementById('sidebar-theme-toggle');

    if (openBtn) openBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar && !sidebar.classList.contains('hidden') && window.innerWidth < 1024) {
        closeDrawer();
      }
    });
  }

  var toastTimer = null;

  function hideToast() {
    var toast = document.getElementById('app-toast');
    if (toast) toast.classList.add('hidden');
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showToast(message) {
    var toast = document.getElementById('app-toast');
    var toastText = document.getElementById('app-toast-text');
    var toastClose = document.getElementById('app-toast-close');
    if (!toast || !toastText) return;

    toastText.textContent = message;
    toast.classList.remove('hidden');

    if (toastClose && !toastClose.dataset.bound) {
      toastClose.dataset.bound = 'true';
      toastClose.addEventListener('click', hideToast);
    }

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 4000);
  }

  global.PlaybookUI = {
    NAV_ITEMS: NAV_ITEMS,
    escapeHtml: escapeHtml,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    pageHeader: pageHeader,
    emptyState: emptyState,
    notifySaved: notifySaved,
    markRendered: markRendered,
    setEmbed: setEmbed,
    sectionHeader: sectionHeader,
    statCard: statCard,
    badge: badge,
    renderShell: renderShell,
    setActiveNav: setActiveNav,
    closeDrawer: closeDrawer,
    showToast: showToast,
    hideToast: hideToast
  };
})(window);
