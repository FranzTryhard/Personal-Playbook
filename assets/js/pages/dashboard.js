/**
 * Dashboard View
 * Shown on the Today page as small widgets (this file's "dashboard" part), with the
 * recent-activity and milestone lists as folded sections after the daily log ("dashboard-more").
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function esc(v) { return UI.escapeHtml(v); }

  function widget(o) {
    var lead = o.leadHtml || '<span class="pb-widget-ico" data-hue="' + o.hue + '"><span class="material-symbols-outlined" aria-hidden="true">' + esc(o.icon) + '</span></span>';
    return (
      '<article class="pb-widget">' +
        lead +
        '<div class="pb-widget-body">' +
          '<span class="pb-widget-label">' + esc(o.label) + '</span>' +
          '<span id="' + o.valueId + '" class="pb-widget-value">' + esc(o.value) + '</span>' +
          (o.extraHtml || '') +
          '<span' + (o.subId ? ' id="' + o.subId + '"' : '') + ' class="pb-widget-sub">' + esc(o.sub) + '</span>' +
        '</div>' +
      '</article>'
    );
  }

  function heroTiles() {
    var html = '';
    for (var d = 0; d <= 8; d++) {
      var label = d === 0 ? 'Setup' : (d === 8 ? 'Submit' : Store.DAY_SCHEDULE[d].date);
      html += '<span class="pb-herotile" data-hero-day="' + d + '" title="Day ' + d + '"><span>D' + d + '</span><small>' + esc(label) + '</small></span>';
    }
    return html;
  }

  function render() {
    return (
      '<section aria-label="Today overview" class="pb-hero">' +
        '<div class="min-w-0">' +
          '<span id="hero-eyebrow" class="pb-hero-eyebrow">Day 0 of 8</span>' +
          '<h2 id="hero-title" class="pb-hero-title">Setup & baseline day</h2>' +
          '<p id="hero-sub" class="pb-hero-sub"></p>' +
          '<div id="hero-days" class="pb-hero-days" aria-label="Progress by day">' + heroTiles() + '</div>' +
        '</div>' +
        '<div id="hero-ring" class="pb-hero-ring" style="--pct: 0" role="img" aria-label="Week completion">' +
          '<div class="pb-hero-ring-in"><b id="hero-pct">0%</b><span>this week</span></div>' +
        '</div>' +
        '<div class="pb-hero-streak">' +
          '<span class="material-symbols-outlined" aria-hidden="true">local_fire_department</span>' +
          '<b id="hero-streak">0</b><span>day streak</span>' +
        '</div>' +
      '</section>' +

      '<section aria-label="Key progress" class="pb-widgets">' +
        widget({ hue: 'cyan', icon: 'flag', label: 'Assignment', valueId: 'metric-day-value', value: 'Day 0 / 8', subId: 'metric-day-caption', sub: 'Setup & baseline day',
          extraHtml: '<div class="pb-progress-track pb-widget-bar"><div id="metric-day-bar" class="pb-progress-fill" style="width: 11%;"></div></div>' }) +
        widget({ leadHtml: '<div id="metric-seven-day-ring" class="pb-ring pb-widget-ring" style="--pct: 0" aria-hidden="true"></div>', label: '7-day completion', valueId: 'metric-seven-day', value: '0%', subId: 'metric-seven-day-sub', sub: '0 / 28 check-ins' }) +
        widget({ hue: 'violet', icon: 'view_column', label: 'Active pillars', valueId: 'metric-active-pillars', value: '4 / 4', subId: 'metric-pillars-summary', sub: '75 min/day + 10 pages' }) +
        widget({ hue: 'amber', icon: 'local_fire_department', label: 'Streak', valueId: 'metric-streak-value', value: '0 days',
          extraHtml: '<div id="streak-strip" class="pb-strip pb-widget-strip" aria-label="Pillar completion by day"></div>', subId: 'metric-streak-caption', sub: 'Target: 7 days' }) +
      '</section>'
    );
  }

  function renderMore() {
    return (
      '<section aria-label="More" class="pb-folds">' +
        '<details class="pb-fold">' +
          '<summary class="pb-fold-summary"><span class="pb-fold-title"><span class="material-symbols-outlined" aria-hidden="true">history</span>Recent activity</span>' +
            '<span class="material-symbols-outlined pb-fold-chev" aria-hidden="true">expand_more</span></summary>' +
          '<ul id="recent-activity-list" class="pb-fold-body flex flex-col gap-gutter-sm"></ul>' +
        '</details>' +
        '<details class="pb-fold">' +
          '<summary class="pb-fold-summary"><span class="pb-fold-title"><span class="material-symbols-outlined" aria-hidden="true">event_note</span>Week milestones</span>' +
            '<span class="material-symbols-outlined pb-fold-chev" aria-hidden="true">expand_more</span></summary>' +
          '<ul id="upcoming-schedule-list" class="pb-fold-body flex flex-col gap-gutter-sm"></ul>' +
        '</details>' +
      '</section>'
    );
  }

  function dayStatuses(state) {
    var active = state.pillars.filter(function (p) { return p.active; });
    var out = [];
    for (var d = 1; d <= 7; d++) {
      var log = state.dailyLogs[d] || { completedPillars: [] };
      var n = active.filter(function (p) { return (log.completedPillars || []).indexOf(p.id) !== -1; }).length;
      out.push(active.length > 0 && n === active.length ? 'full' : (n > 0 ? 'partial' : 'none'));
    }
    return out;
  }

  // Picks the single most useful thing to do now. Never changes any data.
  function nextUp(state, result) {
    var day = state.currentDay;
    if (day >= 1 && day <= 7) {
      var active = state.pillars.filter(function (p) { return p.active; });
      var log = state.dailyLogs[day] || { completedPillars: [] };
      var done = active.filter(function (p) { return (log.completedPillars || []).indexOf(p.id) !== -1; }).length;
      if (active.length > 0 && done < active.length) {
        return {
          title: 'Log today’s pillars',
          detail: (active.length - done) + ' of ' + active.length + ' pillars are not checked yet.',
          action: '<button type="button" class="pb-btn-primary pb-btn-sm" data-scroll-log>Go to log</button>'
        };
      }
    }
    if (result) {
      var open = result.items.filter(function (it) { return it.status !== 'complete'; });
      if (open.length === 0) {
        return {
          title: 'Everything is complete',
          detail: 'All 21 criteria are complete.',
          action: '<a href="#/submission-checklist" class="pb-btn-primary pb-btn-sm">Open Submission</a>',
          done: true
        };
      }
      var it = open[0];
      var route = String(it.href).replace(/^#\/?/, '');
      var onThisPage = route === 'daily-tracker' || route === 'dashboard' || route === 'today';
      return {
        title: it.label,
        detail: ((it.missing && it.missing[0]) || 'This item needs attention.') + ' (' + open.length + ' to go)',
        action: onThisPage
          ? '<button type="button" class="pb-btn-primary pb-btn-sm" data-scroll-log>Go to log</button>'
          : '<a href="' + esc(it.href) + '" class="pb-btn-primary pb-btn-sm">Open</a>'
      };
    }
    return null;
  }

  // Fills whatever parts of the Today page are on screen. Every lookup is optional because
  // the widgets and the folded lists are mounted as separate parts.
  function updateView(root, state) {
    var nu = document.getElementById('next-up');
    if (nu) {
      var Sub0 = window.PlaybookSubmission;
      var res0 = Sub0 && Sub0.evaluate ? Sub0.evaluate(state, Sub0.photos ? Sub0.photos.getMeta() : {}) : null;
      var n = nextUp(state, res0);
      nu.innerHTML = n
        ? '<div class="pb-nextline' + (n.done ? ' is-done' : '') + '" title="' + esc(n.detail) + '">' +
            '<span class="pb-nextline-label">Next up</span>' +
            '<span class="pb-nextline-title">' + esc(n.title) + '</span>' +
            n.action +
          '</div>'
        : '';
    }

    var strip = root.querySelector('#streak-strip');
    if (strip) {
      strip.innerHTML = dayStatuses(state).map(function (st, i) {
        var cur = state.currentDay === i + 1 ? ' is-current' : '';
        return '<span class="pb-dot is-' + st + cur + '" title="Day ' + (i + 1) + ': ' + st + '"><span>' + (i + 1) + '</span></span>';
      }).join('');
    }

    var metrics = Store.getMetrics(state);
    var dayInfo = Store.DAY_SCHEDULE[state.currentDay] || Store.DAY_SCHEDULE[0];

    var heroEl = root.querySelector('#hero-title');
    if (heroEl) {
      var statuses = dayStatuses(state);
      var activeP = state.pillars.filter(function (p) { return p.active; });
      var logNow = state.dailyLogs[state.currentDay] || { completedPillars: [] };
      var doneNow = activeP.filter(function (p) { return (logNow.completedPillars || []).indexOf(p.id) !== -1; }).length;
      root.querySelector('#hero-eyebrow').textContent = 'Day ' + state.currentDay + ' of 8 · ' + dayInfo.date;
      heroEl.textContent = dayInfo.milestone;
      root.querySelector('#hero-sub').textContent = (state.currentDay >= 1 && state.currentDay <= 7 && activeP.length)
        ? doneNow + ' of ' + activeP.length + ' pillars checked today'
        : dayInfo.caption;
      root.querySelector('#hero-pct').textContent = metrics.completionPct + '%';
      root.querySelector('#hero-ring').style.setProperty('--pct', String(metrics.completionPct));
      root.querySelector('#hero-streak').textContent = String(metrics.streak);
      root.querySelectorAll('[data-hero-day]').forEach(function (t) {
        var d = parseInt(t.getAttribute('data-hero-day'), 10);
        var st = d >= 1 && d <= 7 ? statuses[d - 1] : 'none';
        t.classList.toggle('is-full', st === 'full');
        t.classList.toggle('is-partial', st === 'partial');
        t.classList.toggle('is-current', d === state.currentDay);
      });
    }

    var dayVal = root.querySelector('#metric-day-value');
    var dayBar = root.querySelector('#metric-day-bar');
    var dayCaption = root.querySelector('#metric-day-caption');
    if (dayVal && dayBar && dayCaption) {
      dayVal.textContent = 'Day ' + state.currentDay + ' / 8';
      dayBar.style.width = Math.max(11, Math.round(((state.currentDay + 1) / 9) * 100)) + '%';
      dayCaption.textContent = dayInfo.caption;
    }

    var sevenDayEl = root.querySelector('#metric-seven-day');
    var sevenDaySubEl = root.querySelector('#metric-seven-day-sub');
    if (sevenDayEl && sevenDaySubEl) {
      sevenDayEl.textContent = metrics.completionPct + '%';
      var ringEl = root.querySelector('#metric-seven-day-ring');
      if (ringEl) ringEl.style.setProperty('--pct', String(metrics.completionPct));
      sevenDaySubEl.textContent = metrics.completedCheckIns + ' / ' + metrics.totalExpectedCheckIns + ' check-ins';
    }

    var activeEl = root.querySelector('#metric-active-pillars');
    var summaryEl = root.querySelector('#metric-pillars-summary');
    if (activeEl && summaryEl) {
      activeEl.textContent = metrics.activePillarsCount + ' / ' + metrics.totalPillarsCount;
      summaryEl.textContent = metrics.targetSummary;
    }

    var streakEl = root.querySelector('#metric-streak-value');
    var streakCapEl = root.querySelector('#metric-streak-caption');
    if (streakEl && streakCapEl) {
      streakEl.textContent = metrics.streak + (metrics.streak === 1 ? ' day' : ' days');
      if (metrics.streak >= 7) streakCapEl.textContent = '7-day target achieved';
      else if (metrics.partialDaysCount > 0) streakCapEl.textContent = metrics.partialDaysCount + ' partial day' + (metrics.partialDaysCount === 1 ? '' : 's');
      else streakCapEl.textContent = 'Target: 7 days';
    }

    var activityList = root.querySelector('#recent-activity-list');
    if (activityList) {
      var entries = (state.activityLog || []).slice(0, 6);
      if (entries.length === 0) {
        activityList.innerHTML = '<li class="font-body text-body-sm pb-text-muted">No activity yet. Check off a pillar and it shows up here.</li>';
      } else {
        activityList.innerHTML = entries.map(function (entry) {
          return (
            '<li class="flex items-start gap-gutter-sm">' +
              '<span class="material-symbols-outlined text-[16px] pb-text-success mt-0.5 shrink-0" aria-hidden="true">check_circle</span>' +
              '<div class="flex flex-col min-w-0">' +
                '<span class="font-body text-body-sm pb-text break-words">' + esc(entry.text) + '</span>' +
                '<span class="font-body text-label-sm pb-text-muted">' + esc(entry.date) + '</span>' +
              '</div>' +
            '</li>'
          );
        }).join('');
      }
    }

    var scheduleList = root.querySelector('#upcoming-schedule-list');
    if (scheduleList) {
      var upcoming = Store.DAY_SCHEDULE.filter(function (item) { return item.day >= 1; });
      scheduleList.innerHTML = upcoming.map(function (item) {
        var isCurrent = state.currentDay === item.day;
        var isPast = state.currentDay > item.day;
        var rowClass = isCurrent ? 'pb-highlight-panel py-gutter-xs px-gutter-sm' : 'py-gutter-xs';
        var textClass = isCurrent ? 'pb-text font-semibold' : (isPast ? 'pb-text' : 'pb-text-muted');
        var dateClass = isCurrent ? 'pb-text-primary font-semibold' : 'pb-text-muted';
        return (
          '<li class="flex items-center justify-between gap-gutter-sm ' + rowClass + '">' +
            '<span class="font-body text-body-sm ' + textClass + '">' + esc(item.milestone) + '</span>' +
            '<span class="font-label text-label-sm ' + dateClass + ' tabular-nums shrink-0">' + esc(item.date) + '</span>' +
          '</li>'
        );
      }).join('');
    }
  }

  function define(id, title, renderFn, withScroll) {
    var savedHandler = null;
    var clickHandler = null;
    Router.register(id, {
      title: title,
      render: renderFn,
      mount: function (root, state) {
        savedHandler = function () { updateView(root, Store.loadState()); };
        document.addEventListener('playbook:saved', savedHandler);
        if (withScroll) {
          clickHandler = function (e) {
            var go = e.target.closest && e.target.closest('[data-scroll-log]');
            if (!go) return;
            var host = document.querySelector('section[aria-label="Daily log"]') || document.getElementById('view-root');
            host.scrollIntoView({ behavior: 'smooth', block: 'start' });
          };
          document.addEventListener('click', clickHandler);
        }
        updateView(root, state);
      },
      unmount: function () {
        if (savedHandler) document.removeEventListener('playbook:saved', savedHandler);
        if (clickHandler) document.removeEventListener('click', clickHandler);
        savedHandler = null;
        clickHandler = null;
      }
    });
  }

  define('dashboard', 'Dashboard', render, true);
  define('dashboard-more', 'Activity', renderMore, false);
})();
