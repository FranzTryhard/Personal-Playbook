/**
 * Dashboard View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function render() {
    var daySelectHtml =
      '<div class="flex items-center gap-gutter-sm">' +
        '<label for="day-selector" class="font-label text-label-md pb-text-muted shrink-0">Current Day</label>' +
        '<select id="day-selector" class="pb-select pb-input-compact w-auto font-label">' +
          '<option value="0">Day 0 (Dec 11 — Setup)</option>' +
          '<option value="1">Day 1 (Dec 12)</option>' +
          '<option value="2">Day 2 (Dec 13)</option>' +
          '<option value="3">Day 3 (Dec 14)</option>' +
          '<option value="4">Day 4 (Dec 15)</option>' +
          '<option value="5">Day 5 (Dec 16)</option>' +
          '<option value="6">Day 6 (Dec 17)</option>' +
          '<option value="7">Day 7 (Dec 18)</option>' +
          '<option value="8">Day 8 (Dec 19 — Submit)</option>' +
        '</select>' +
      '</div>';

    return (
      UI.pageHeader({
        eyebrow: 'Overview',
        title: 'Assignment Overview',
        subtitle: 'Track your seven-day pillar practice, daily commitments, and submission readiness.',
        actionsHtml: daySelectHtml
      }) +

      '<section id="next-up" aria-label="Next up"></section>' +

      '<section aria-label="Key progress metrics" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">' +
        UI.statCard({
          label: 'Assignment Progress',
          icon: 'flag',
          value: 'Day 0 / 8',
          valueId: 'metric-day-value',
          progressHtml: '<div class="pb-progress-track"><div id="metric-day-bar" class="pb-progress-fill" style="width: 11%;"></div></div>',
          subtext: 'Setup & baseline day',
          subId: 'metric-day-caption',
          footerHtml: '<a href="#/weekly-reflection" class="pb-link">View week milestones</a>'
        }) +
        UI.statCard({
          label: 'Seven-Day Completion',
          icon: 'donut_large',
          value: '0%',
          valueId: 'metric-seven-day',
          progressHtml: '<div id="metric-seven-day-ring" class="pb-ring" style="--pct: 0" aria-hidden="true"></div>',
          subtext: '0 / 28 pillar check-ins',
          subId: 'metric-seven-day-sub',
          footerHtml: '<span class="font-body text-body-sm pb-text-muted">Updates as you tick pillars above</span>'
        }) +
        UI.statCard({
          label: 'Active Daily Pillars',
          icon: 'view_column',
          value: '4 / 4',
          valueId: 'metric-active-pillars',
          subtext: '75 min/day + 10 pages',
          subId: 'metric-pillars-summary',
          footerHtml: '<a href="#/my-pillars" class="pb-link">Manage pillars</a>'
        }) +
        UI.statCard({
          label: 'Current Streak',
          icon: 'local_fire_department',
          value: '0 days',
          valueId: 'metric-streak-value',
          progressHtml: '<div id="streak-strip" class="pb-strip" aria-label="Pillar completion by day"></div>',
          subtext: 'Target: 7 consecutive days',
          footerHtml: '<span id="metric-streak-caption" class="font-body text-body-sm pb-text-muted">Complete all active pillars on Day 1</span>'
        }) +
      '</section>' +

      '<section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">' +
        '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'history',
              title: 'Recent Activity',
              rightHtml: UI.badge('Log', 'neutral')
            }) +
            '<ul id="recent-activity-list" class="flex flex-col gap-gutter-sm"></ul>' +
          '</div>' +
        '</article>' +

        '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'event_note',
              title: 'Schedule Milestones',
              rightHtml: UI.badge('Dec 12–19', 'accent')
            }) +
            '<ul id="upcoming-schedule-list" class="flex flex-col gap-gutter-sm"></ul>' +
          '</div>' +
          '<a href="#/time-blocking" class="pb-link">Open time-blocking plan</a>' +
        '</article>' +

        '<article class="md:col-span-2 lg:col-span-1 h-full pb-card flex flex-col justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'fact_check',
              title: 'Submission Readiness',
              rightHtml: UI.badge('0 / 21', 'accent', 'readiness-count')
            }) +
            '<div class="pb-progress-track"><div id="readiness-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
            '<ul id="readiness-summary-list" class="flex flex-col gap-gutter-xs"></ul>' +
          '</div>' +
          '<a href="#/submission-center" class="pb-btn-primary w-full">Open Submission</a>' +
        '</article>' +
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
          icon: 'check_circle',
          eyebrow: 'Next up · Day ' + day,
          title: 'Log today’s pillars',
          detail: (active.length - done) + ' of ' + active.length + ' pillars are not checked yet.',
          action: '<button type="button" class="pb-btn-primary" data-scroll-log>Go to daily log</button>'
        };
      }
    }
    if (result) {
      var open = result.items.filter(function (it) { return it.status !== 'complete'; });
      if (open.length === 0) {
        return {
          icon: 'celebration',
          eyebrow: 'All done',
          title: 'Everything is complete',
          detail: 'All 21 criteria are complete. Review the preview and download your files.',
          action: '<a href="#/submission-center" class="pb-btn-primary">Open Submission</a>',
          done: true
        };
      }
      var it = open[0];
      var route = String(it.href).replace(/^#\/?/, '');
      var onThisPage = route === 'daily-tracker' || route === 'dashboard' || route === 'today';
      return {
        icon: 'flag',
        eyebrow: 'Next up · ' + open.length + ' to go',
        title: it.label,
        detail: (it.missing && it.missing[0]) || 'This item needs attention.',
        action: onThisPage
          ? '<button type="button" class="pb-btn-primary" data-scroll-log>Go to daily log</button>'
          : '<a href="' + UI.escapeHtml(it.href) + '" class="pb-btn-primary">Open</a>'
      };
    }
    return null;
  }

  function mount(root, state) {
    function updateView() {
      var nu = root.querySelector('#next-up');
      var Sub0 = window.PlaybookSubmission;
      if (nu) {
        var res0 = Sub0 && Sub0.evaluate ? Sub0.evaluate(state, Sub0.photos ? Sub0.photos.getMeta() : {}) : null;
        var n = nextUp(state, res0);
        nu.innerHTML = n
          ? '<div class="pb-nextup' + (n.done ? ' is-done' : '') + '">' +
              '<span class="pb-nextup-icon material-symbols-outlined" aria-hidden="true">' + UI.escapeHtml(n.icon) + '</span>' +
              '<div class="flex flex-col gap-gutter-xs min-w-0">' +
                '<span class="pb-eyebrow">' + UI.escapeHtml(n.eyebrow) + '</span>' +
                '<h2 class="font-headline text-headline-md pb-text">' + UI.escapeHtml(n.title) + '</h2>' +
                '<p class="font-body text-body-md pb-text-muted">' + UI.escapeHtml(n.detail) + '</p>' +
              '</div>' +
              '<div class="shrink-0">' + n.action + '</div>' +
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

      var dayVal = root.querySelector('#metric-day-value');
      var dayBar = root.querySelector('#metric-day-bar');
      var dayCaption = root.querySelector('#metric-day-caption');
      var daySelect = root.querySelector('#day-selector');
      if (dayVal && dayBar && dayCaption && daySelect) {
        daySelect.value = String(state.currentDay);
        dayVal.textContent = 'Day ' + state.currentDay + ' / 8';
        var pct = Math.max(11, Math.round(((state.currentDay + 1) / 9) * 100));
        dayBar.style.width = pct + '%';
        dayCaption.textContent = dayInfo.caption;
      }

      var sevenDayEl = root.querySelector('#metric-seven-day');
      var sevenDayBar = root.querySelector('#metric-seven-day-bar');
      var sevenDaySubEl = root.querySelector('#metric-seven-day-sub');
      if (sevenDayEl && sevenDaySubEl) {
        sevenDayEl.textContent = metrics.completionPct + '%';
        var ringEl = root.querySelector('#metric-seven-day-ring');
        if (ringEl) ringEl.style.setProperty('--pct', String(metrics.completionPct));
        sevenDaySubEl.textContent = metrics.completedCheckIns + ' / ' + metrics.totalExpectedCheckIns + ' pillar check-ins';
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
        if (metrics.streak >= 7) {
          streakCapEl.textContent = '7-day target achieved';
        } else if (metrics.streak > 0) {
          streakCapEl.textContent = metrics.partialDaysCount > 0
            ? 'Full-pillar streak (' + metrics.partialDaysCount + ' partial day' + (metrics.partialDaysCount === 1 ? '' : 's') + ')'
            : 'Full-pillar consecutive streak';
        } else if (metrics.partialDaysCount > 0) {
          streakCapEl.textContent = metrics.partialDaysCount + ' partial day(s) logged';
        } else {
          streakCapEl.textContent = 'Complete all active pillars on Day 1';
        }
      }

      var pillarsList = root.querySelector('#dashboard-pillars-list');
      if (pillarsList) {
        pillarsList.innerHTML = state.pillars.map(function (pillar) {
          return (
            '<div class="pb-subcard flex flex-col justify-between gap-gutter-sm">' +
              '<div class="flex flex-col gap-gutter-xs">' +
                '<div class="flex items-start justify-between gap-gutter-sm">' +
                  '<h3 class="font-headline text-title-sm pb-text">' + UI.escapeHtml(pillar.name) + '</h3>' +
                  UI.badge(pillar.active ? 'Active' : 'Paused', pillar.active ? 'success' : 'neutral') +
                '</div>' +
                '<p class="font-body text-body-sm pb-text-muted">' + UI.escapeHtml(pillar.description) + '</p>' +
              '</div>' +
              '<span class="font-label text-label-md pb-text-primary tabular-nums">' + UI.escapeHtml(pillar.target) + '</span>' +
            '</div>'
          );
        }).join('');
      }

      var stepsContainer = root.querySelector('#dashboard-pressure-steps');
      if (stepsContainer) {
        var steps = (state.pressurePlan && state.pressurePlan.steps) || [];
        stepsContainer.innerHTML = steps.slice(0, 3).map(function (step, idx) {
          return (
            '<div class="pb-subcard flex items-start gap-gutter-sm">' +
              '<span class="pb-step-num" aria-hidden="true">' + (idx + 1) + '</span>' +
              '<div class="flex flex-col gap-gutter-xs min-w-0">' +
                '<span class="font-label text-label-lg pb-text">' + UI.escapeHtml(step.title.replace(/^\d+\.\s*/, '')) + '</span>' +
                '<p class="font-body text-body-sm pb-text-muted">' + UI.escapeHtml(step.detail) + '</p>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      var activityList = root.querySelector('#recent-activity-list');
      if (activityList) {
        var entries = (state.activityLog || []).slice(0, 6);
        if (entries.length === 0) {
          activityList.innerHTML = '<li>' + UI.emptyState({
            icon: 'edit_note',
            title: 'No activity yet',
            text: 'Check off your first pillar and it will show up here.',
            actionHtml: '<button type="button" class="pb-btn-secondary pb-btn-sm" data-scroll-log>Go to daily log</button>'
          }) + '</li>';
        } else {
          activityList.innerHTML = entries.map(function (entry) {
            return (
              '<li class="flex items-start gap-gutter-sm pb-gutter-xs">' +
                '<span class="material-symbols-outlined text-[16px] pb-text-success mt-0.5 shrink-0" aria-hidden="true">check_circle</span>' +
                '<div class="flex flex-col min-w-0">' +
                  '<span class="font-body text-body-sm pb-text break-words">' + UI.escapeHtml(entry.text) + '</span>' +
                  '<span class="font-body text-label-sm pb-text-muted">' + UI.escapeHtml(entry.date) + '</span>' +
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
          var textClass = isCurrent
            ? 'pb-text font-semibold'
            : (isPast ? 'pb-text' : 'pb-text-muted');
          var dateClass = isCurrent ? 'pb-text-primary font-semibold' : 'pb-text-muted';
          return (
            '<li class="flex items-center justify-between gap-gutter-sm ' + rowClass + '">' +
              '<span class="font-body text-body-sm ' + textClass + '">' + UI.escapeHtml(item.milestone) + '</span>' +
              '<span class="font-label text-label-sm ' + dateClass + ' tabular-nums shrink-0">' + UI.escapeHtml(item.date) + '</span>' +
            '</li>'
          );
        }).join('');
      }

      var readinessCount = root.querySelector('#readiness-count');
      var readinessBar = root.querySelector('#readiness-bar');
      var readinessList = root.querySelector('#readiness-summary-list');
      var Sub = window.PlaybookSubmission;
      if (readinessCount && readinessList && Sub && Sub.evaluate) {
        // One shared score: the same 21-point check the Submission page uses.
        var result = Sub.evaluate(state, Sub.photos ? Sub.photos.getMeta() : {});
        readinessCount.textContent = result.complete + ' / ' + result.total;
        readinessCount.className = result.ready
          ? 'pb-badge pb-badge-success tabular-nums'
          : 'pb-badge pb-badge-accent tabular-nums';
        if (readinessBar) readinessBar.style.width = result.pct + '%';
        readinessList.innerHTML = Sub.SECTIONS.map(function (sec) {
          var info = result.bySection[sec.id];
          var done = info.complete === info.total;
          var icon = done ? 'check_box' : 'check_box_outline_blank';
          var iconColor = done ? 'pb-text-success' : 'pb-text-muted';
          var labelColor = done ? 'pb-text' : 'pb-text-muted';
          return (
            '<li class="flex items-center justify-between gap-gutter-sm py-0.5">' +
              '<span class="flex items-center gap-gutter-sm min-w-0">' +
                '<span class="material-symbols-outlined text-[16px] ' + iconColor + ' shrink-0" aria-hidden="true">' + icon + '</span>' +
                '<a href="#/submission-center" class="font-body text-body-sm ' + labelColor + ' hover:underline">' + UI.escapeHtml(sec.title) + '</a>' +
              '</span>' +
              '<span class="font-label text-label-sm pb-text-muted tabular-nums">' + info.complete + ' / ' + info.total + '</span>' +
            '</li>'
          );
        }).join('');
      }
    }

    root.addEventListener('click', function (e) {
      var go = e.target.closest && e.target.closest('[data-scroll-log]');
      if (!go) return;
      var host = document.querySelector('section[aria-label="Daily log"]') || document.getElementById('view-root');
      host.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var daySelectEl = root.querySelector('#day-selector');
    if (daySelectEl) {
      daySelectEl.addEventListener('change', function (e) {
        state.currentDay = parseInt(e.target.value, 10) || 0;
        Store.addActivity(state, 'Switched active day to Day ' + state.currentDay, 'progress');
        Store.saveState(state);
        updateView();
        UI.showToast('Active day updated to Day ' + state.currentDay + '.');
      });
    }

    // Other parts of the Today page save into the same state object; keep the overview in step.
    savedHandler = function () { updateView(); };
    document.addEventListener('playbook:saved', savedHandler);

    updateView();
  }

  var savedHandler = null;

  function unmount() {
    if (savedHandler) document.removeEventListener('playbook:saved', savedHandler);
    savedHandler = null;
  }

  Router.register('dashboard', {
    title: 'Dashboard',
    render: render,
    mount: mount,
    unmount: unmount
  });
})();
