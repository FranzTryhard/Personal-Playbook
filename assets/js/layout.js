/**
 * Personal Playbook Shared Shell & Design System UI Helpers
 * Maintains a persistent navigation shell, theme toggle, reusable UI components,
 * toast notifications, and safe HTML escaping.
 */
(function (global) {
  'use strict';

  var THEME_KEY = 'personal_playbook_theme';

  // Each item has an icon color (hue) and, for groups, sub-items. Sub-item links point at the
  // same routes the in-page tabs use, so old links and bookmarks keep working.
  var NAV_ITEMS = [
    { id: 'today', label: 'Today', icon: 'today', href: '#/today', hue: 'cyan' },
    { id: 'pressure-plan', label: 'Pressure Plan', icon: 'self_improvement', href: '#/pressure-plan', hue: 'violet', subs: [
      { label: 'Habit cut', hash: 'habit-tracker' },
      { label: 'Time blocking', hash: 'time-blocking' },
      { label: 'Step-back routine', hash: 'step-back' }
    ] },
    { id: 'week-tasks', label: 'Week Tasks', icon: 'task_alt', href: '#/week-tasks', hue: 'green', subs: [
      { label: 'Team Insight', hash: 'team-insight' },
      { label: 'Workspace Reset', hash: 'workspace-reset' },
      { label: 'Weekly Reflection', hash: 'weekly-reflection' }
    ] },
    { id: 'submission-center', label: 'Submission', icon: 'inventory_2', href: '#/submission-center', hue: 'pink', subs: [
      { label: 'Checklist', hash: 'submission-checklist', badgeId: 'side-open-count' },
      { label: 'Report details', hash: 'submission-details' },
      { label: 'Video', hash: 'submission-video' },
      { label: 'Export', hash: 'submission-export' }
    ] },
    { id: 'setup', label: 'Setup & Backup', icon: 'settings', href: '#/setup', hue: 'amber', subs: [
      { label: 'My Pillars', hash: 'my-pillars' },
      { label: 'Backup & data', hash: 'settings' }
    ] }
  ];
  var SUB_HUES = ['cyan', 'violet', 'green', 'pink'];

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

  // Dark mode is switched off for now. The app always uses the light theme.
  // (The dark styles remain in styles.css under html.dark so it can be turned back on.)
  function getTheme() {
    return 'light';
  }

  function applyTheme() {
    document.documentElement.classList.remove('dark');
    try {
      global.localStorage.removeItem(THEME_KEY);
    } catch (e) {}
    return 'light';
  }

  function toggleTheme() {
    return 'light';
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
      ? '<span class="material-symbols-outlined pb-icon-tile shrink-0" aria-hidden="true">' + escapeHtml(opts.icon) + '</span>'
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
          '<span class="material-symbols-outlined pb-icon-tile" aria-hidden="true">' + escapeHtml(opts.icon || 'analytics') + '</span>' +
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

    function navGroupHtml(item) {
      var isActive = item.id === activeId;
      var cls = isActive ? 'pb-nav-link is-active' : 'pb-nav-link';
      var ariaCurrent = isActive ? ' aria-current="page"' : '';
      var link =
        '<a href="' + escapeHtml(item.href) + '" data-nav-id="' + escapeHtml(item.id) + '"' + ariaCurrent + ' class="' + cls + '">' +
          '<span class="pb-nav-ico" data-hue="' + item.hue + '"><span class="material-symbols-outlined" aria-hidden="true">' + escapeHtml(item.icon) + '</span></span>' +
          '<span class="pb-nav-text">' + escapeHtml(item.label) + '</span>' +
          (item.subs ? '<span class="material-symbols-outlined pb-nav-chev" aria-hidden="true">expand_more</span>' : '') +
        '</a>';
      if (!item.subs) return '<div class="pb-nav-group" data-group="' + escapeHtml(item.id) + '">' + link + '</div>';
      var subs = item.subs.map(function (sub, i) {
        return '<a href="#/' + escapeHtml(sub.hash) + '" class="pb-sub-link" data-sub-hash="' + escapeHtml(sub.hash) + '">' +
          '<span class="pb-sub-dot" data-hue="' + SUB_HUES[i % SUB_HUES.length] + '" aria-hidden="true"></span>' +
          '<span class="pb-nav-text">' + escapeHtml(sub.label) + '</span>' +
          (sub.badgeId ? '<span id="' + sub.badgeId + '" class="pb-sub-badge" hidden></span>' : '') +
        '</a>';
      }).join('');
      return '<div class="pb-nav-group' + (isActive ? ' is-open' : '') + '" data-group="' + escapeHtml(item.id) + '">' + link +
        '<div class="pb-sub-wrap"><div class="pb-sub-list">' + subs + '</div></div></div>';
    }
    var mainItems = NAV_ITEMS.filter(function (i) { return i.id !== 'setup'; });
    var setupItem = NAV_ITEMS.filter(function (i) { return i.id === 'setup'; })[0];
    var navLinksHtml = mainItems.map(navGroupHtml).join('') +
      '<div class="pb-nav-sep" role="separator"></div>' + navGroupHtml(setupItem);

    var Store0 = global.PlaybookStore;
    var days = (Store0 && Store0.DAY_SCHEDULE) || [];
    var curDay = 0;
    try { curDay = Store0.loadState().currentDay || 0; } catch (e) { /* ignore */ }
    var dayOptions = days.map(function (d) {
      return '<option value="' + d.day + '"' + (d.day === curDay ? ' selected' : '') + '>' + escapeHtml('Day ' + d.day + ' · ' + d.date + (d.day === 0 ? ' (Setup)' : d.day === 8 ? ' (Submit)' : '')) + '</option>';
    }).join('');

    mount.innerHTML =
      '<!-- Mobile Top Bar -->' +
      '<header id="app-mobile-bar" class="lg:hidden flex items-center justify-between px-gutter-md py-gutter-sm sticky top-0 z-30">' +
        '<a href="#/today" class="flex items-center gap-gutter-sm">' +
          '<img src="assets/img/logo.png" alt="" class="pb-brand-logo">' +
          '<span class="font-headline text-title-sm pb-text">Playbook</span>' +
        '</a>' +
        '<button id="mobile-nav-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="app-sidebar" class="pb-btn-secondary pb-btn-sm">' +
          '<span class="material-symbols-outlined text-[20px]">menu</span>' +
        '</button>' +
      '</header>' +

      '<!-- Mobile Drawer Backdrop -->' +
      '<div id="mobile-nav-backdrop" class="hidden fixed inset-0 pb-modal-backdrop z-40 lg:hidden"></div>' +

      '<!-- Persistent Left Sidebar -->' +
      '<aside id="app-sidebar" class="hidden lg:flex fixed lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto inset-y-0 left-0 z-50 w-[264px] shrink-0 flex-col justify-between p-gutter-md">' +
        '<div class="flex flex-col gap-gutter-md">' +
          '<div class="flex items-center justify-between px-gutter-xs pt-gutter-xs">' +
            '<a href="#/today" class="pb-brand-row" title="Personal Playbook, Dec 11 – Dec 19, 2026">' +
              '<img src="assets/img/logo.png" alt="" class="pb-brand-logo">' +
              '<span class="pb-brand-name">Playbook</span>' +
            '</a>' +
            '<button id="mobile-nav-close" type="button" aria-label="Close navigation menu" class="lg:hidden pb-btn-secondary pb-btn-sm">' +
              '<span class="material-symbols-outlined text-[18px]">close</span>' +
            '</button>' +
          '</div>' +
          '<div class="pb-switcher">' +
            '<select id="side-day" aria-label="Current day" class="pb-select pb-input-compact">' + dayOptions + '</select>' +
          '</div>' +
          '<nav aria-label="Primary" class="flex flex-col gap-gutter-xs">' +
            navLinksHtml +
          '</nav>' +
        '</div>' +
        '<div class="flex flex-col gap-gutter-sm">' +
          '<a href="#/submission-checklist" class="pb-focus-card" id="side-progress" aria-label="Submission progress">' +
            '<span class="pb-focus-eyebrow"><span class="material-symbols-outlined" aria-hidden="true">flag</span>Next to finish</span>' +
            '<span id="side-next" class="pb-focus-title">Loading…</span>' +
            '<span class="pb-focus-row"><span class="pb-text-muted">Submission</span><span id="side-progress-count" class="tabular-nums">0 / 21</span></span>' +
            '<span class="pb-progress-track"><span id="side-progress-bar" class="pb-progress-fill" style="width: 0%;"></span></span>' +
          '</a>' +
          '<div class="pb-profile">' +
            '<span id="side-avatar" class="pb-avatar" aria-hidden="true">PB</span>' +
            '<span class="pb-profile-text">' +
              '<span id="side-name" class="pb-profile-name">Add your name</span>' +
              '<span class="pb-profile-sub"><span id="save-indicator" class="pb-save-dot">Local Ready</span></span>' +
            '</span>' +
            '<a href="#/my-pillars" class="pb-profile-go" aria-label="Edit your name in My Pillars" title="Edit your name"><span class="material-symbols-outlined" aria-hidden="true">edit</span></a>' +
          '</div>' +
        '</div>' +
      '</aside>';

    bindShellEvents();
  }

  function setActiveSub() {
    var cur = String(global.location.hash || '').replace(/^#\/?/, '').split('?')[0];
    var subs = document.querySelectorAll('#app-sidebar a[data-sub-hash]');
    var any = false;
    Array.prototype.forEach.call(subs, function (a) {
      var on = a.getAttribute('data-sub-hash') === cur;
      if (on) any = true;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Open the group that holds the active sub-item (covers pages that switch tab on their own).
    if (any) {
      Array.prototype.forEach.call(document.querySelectorAll('#app-sidebar .pb-nav-group'), function (g) {
        if (g.querySelector('a.pb-sub-link.is-active')) g.classList.add('is-open');
      });
    }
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
      var group = link.closest('.pb-nav-group');
      if (group) group.classList.toggle('is-open', isActive);
    });
    setActiveSub();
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

    var daySel = document.getElementById('side-day');
    if (daySel) {
      daySel.addEventListener('change', function () {
        var Store = global.PlaybookStore;
        var st = Store.loadState();
        var next = parseInt(daySel.value, 10) || 0;
        if (st.currentDay === next) return;
        st.currentDay = next;
        Store.addActivity(st, 'Switched active day to Day ' + next, 'progress');
        Store.saveState(st);
        showToast('Active day updated to Day ' + next + '.');
      });
    }
    document.addEventListener('playbook:saved', function () {
      var sel = document.getElementById('side-day');
      var st = global.PlaybookStore.loadState();
      if (sel && String(st.currentDay) !== sel.value) {
        sel.value = String(st.currentDay);
        if (global.PlaybookMenu) global.PlaybookMenu.enhance();
      }
    });
    global.addEventListener('playbook:tab', setActiveSub);
    global.addEventListener('hashchange', setActiveSub);

    if (openBtn) openBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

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
    setActiveSub: setActiveSub,
    closeDrawer: closeDrawer,
    showToast: showToast,
    hideToast: hideToast
  };
})(window);
