/**
 * Daily Tracker View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function render() {
    return (
      UI.pageHeader({
        eyebrow: 'Daily Execution',
        title: '7-Day Daily Tracker',
        subtitle: 'Check off completed pillars, track your 3 Most Important Tasks (MITs), and log daily obstacles.',
        actionsHtml: UI.badge('0% complete', 'accent', 'daily-overall-badge')
      }) +

      '<section aria-label="Daily tracker summary" class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">' +
        UI.statCard({
          label: 'Selected Day Pillars',
          icon: 'check_circle',
          value: '0 / 4',
          valueId: 'daily-stat-pillars',
          subtext: 'Daily commitments checked',
          subId: 'daily-stat-pillars-sub'
        }) +
        UI.statCard({
          label: 'Selected Day MITs',
          icon: 'checklist',
          value: '0 / 3',
          valueId: 'daily-stat-mits',
          subtext: 'Top priority tasks completed'
        }) +
        UI.statCard({
          label: '7-Day Progress',
          icon: 'donut_large',
          value: '0%',
          valueId: 'daily-stat-overall',
          progressHtml: '<div class="pb-progress-track"><div id="daily-stat-bar" class="pb-progress-fill" style="width: 0%;"></div></div>',
          subtext: '0 / 28 total check-ins',
          subId: 'daily-stat-overall-sub'
        }) +
      '</section>' +

      '<nav aria-label="Tracking Days" id="day-tabs" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-gutter-sm"></nav>' +

      '<section class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">' +
        '<article class="pb-card flex flex-col gap-gutter-md">' +
          '<header class="pb-card-header">' +
            '<div class="flex flex-col gap-gutter-xs">' +
              '<div class="flex items-center gap-gutter-sm">' +
                '<span class="material-symbols-outlined text-[20px] pb-text-primary" aria-hidden="true">check_circle</span>' +
                '<h2 id="selected-day-heading" class="font-headline text-headline-md pb-text">Day 1 — Dec 12</h2>' +
              '</div>' +
              '<p class="font-body text-body-sm pb-text-muted">Mark each active daily pillar completed today.</p>' +
            '</div>' +
            '<span id="day-pillars-count" class="pb-badge pb-badge-neutral tabular-nums">0 / 4</span>' +
          '</header>' +
          '<div id="day-pillars-checklist" class="flex flex-col gap-gutter-sm"></div>' +
        '</article>' +

        '<article class="pb-card flex flex-col gap-gutter-md">' +
          '<header class="pb-card-header">' +
            '<div class="flex flex-col gap-gutter-xs">' +
              '<div class="flex items-center gap-gutter-sm">' +
                '<span class="material-symbols-outlined text-[20px] pb-text-primary" aria-hidden="true">checklist</span>' +
                '<h2 class="font-headline text-headline-md pb-text">3 Most Important Tasks (MITs)</h2>' +
              '</div>' +
              '<p class="font-body text-body-sm pb-text-muted">Planned priorities and completion status for this day.</p>' +
            '</div>' +
            '<span id="day-mits-count" class="pb-badge pb-badge-neutral tabular-nums">0 / 3</span>' +
          '</header>' +
          '<div id="day-mits-list" class="flex flex-col gap-gutter-sm"></div>' +
        '</article>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'edit_note',
          title: 'Obstacles & End-of-Day Notes',
          subtitle: 'Record what happened honestly; plan tomorrow’s tasks each night.'
        }) +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Obstacles encountered &amp; how handled</span>' +
            '<textarea id="day-obstacles" rows="3" placeholder="What got in the way today? How did you handle it?" class="pb-textarea"></textarea>' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Daily reflection / wins</span>' +
            '<textarea id="day-notes" rows="3" placeholder="Key wins, energy level, or adjustments for tomorrow..." class="pb-textarea"></textarea>' +
          '</label>' +
        '</div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'menu_book',
          title: 'Reading this week',
          subtitle: 'Your book and how many chapters you read. This goes into the submission report.'
        }) +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Book title</span>' +
            '<input id="reading-book" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Chapters read this week</span>' +
            '<input id="reading-chapters" type="text" inputmode="numeric" placeholder="e.g., 4" class="pb-input">' +
          '</label>' +
        '</div>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var rdReading = state.finalSubmission.reportDetails || (state.finalSubmission.reportDetails = {});
    [['#reading-book', 'bookTitle'], ['#reading-chapters', 'chaptersRead']].forEach(function (pair) {
      var el = root.querySelector(pair[0]);
      if (!el) return;
      el.value = rdReading[pair[1]] || '';
      el.addEventListener('input', function () {
        rdReading[pair[1]] = el.value;
        Store.saveState(state);
      });
    });

    var selectedDay = state.currentDay >= 1 && state.currentDay <= 7 ? state.currentDay : 1;

    var tabsEl = root.querySelector('#day-tabs');
    var headingEl = root.querySelector('#selected-day-heading');
    var pillarsCountEl = root.querySelector('#day-pillars-count');
    var pillarsListEl = root.querySelector('#day-pillars-checklist');
    var mitsCountEl = root.querySelector('#day-mits-count');
    var mitsListEl = root.querySelector('#day-mits-list');
    var obstaclesEl = root.querySelector('#day-obstacles');
    var notesEl = root.querySelector('#day-notes');
    var overallBadge = root.querySelector('#daily-overall-badge');
    var statPillars = root.querySelector('#daily-stat-pillars');
    var statMits = root.querySelector('#daily-stat-mits');
    var statOverall = root.querySelector('#daily-stat-overall');
    var statBar = root.querySelector('#daily-stat-bar');
    var statOverallSub = root.querySelector('#daily-stat-overall-sub');

    function ensureDayLog(day) {
      if (!state.dailyLogs[day]) {
        state.dailyLogs[day] = {
          completedPillars: [],
          mits: [
            { text: '', done: false },
            { text: '', done: false },
            { text: '', done: false }
          ],
          obstacles: '',
          notes: ''
        };
      }
      return state.dailyLogs[day];
    }

    function renderTabs() {
      var activePillars = state.pillars.filter(function (p) { return p.active; });
      var html = '';
      for (var d = 1; d <= 7; d++) {
        var info = Store.DAY_SCHEDULE[d];
        var log = ensureDayLog(d);
        var doneCount = log.completedPillars.filter(function (id) {
          return activePillars.some(function (p) { return p.id === id; });
        }).length;
        var isSelected = d === selectedDay;
        var cls = isSelected ? 'pb-day-tab is-selected' : 'pb-day-tab';

        html +=
          '<button type="button" data-day="' + d + '" class="day-tab-btn ' + cls + '">' +
            '<span class="font-label text-label-md ' + (isSelected ? 'pb-text font-semibold' : 'pb-text') + '">Day ' + d + ' · ' + UI.escapeHtml(info.date) + '</span>' +
            '<span class="font-body text-label-sm pb-text-muted tabular-nums">' + doneCount + '/' + activePillars.length + ' pillars</span>' +
          '</button>';
      }
      tabsEl.innerHTML = html;
    }

    function renderDayWorkspace() {
      var metrics = Store.getMetrics(state);
      if (overallBadge) {
        overallBadge.textContent = metrics.completionPct + '% (' + metrics.completedCheckIns + '/' + metrics.totalExpectedCheckIns + ')';
        overallBadge.className = metrics.completionPct >= 100 ? 'pb-badge pb-badge-success tabular-nums' : 'pb-badge pb-badge-accent tabular-nums';
      }

      var info = Store.DAY_SCHEDULE[selectedDay];
      var log = ensureDayLog(selectedDay);
      headingEl.textContent = 'Day ' + selectedDay + ' — ' + info.date + ' (' + info.milestone + ')';

      var activePillars = state.pillars.filter(function (p) { return p.active; });
      var completedCount = log.completedPillars.filter(function (id) {
        return activePillars.some(function (p) { return p.id === id; });
      }).length;
      pillarsCountEl.textContent = completedCount + ' / ' + activePillars.length;
      pillarsCountEl.className = (activePillars.length > 0 && completedCount === activePillars.length)
        ? 'pb-badge pb-badge-success tabular-nums'
        : 'pb-badge pb-badge-neutral tabular-nums';

      if (statPillars) statPillars.textContent = completedCount + ' / ' + activePillars.length;
      if (statOverall) statOverall.textContent = metrics.completionPct + '%';
      if (statBar) statBar.style.width = metrics.completionPct + '%';
      if (statOverallSub) statOverallSub.textContent = metrics.completedCheckIns + ' / ' + metrics.totalExpectedCheckIns + ' total check-ins';

      if (activePillars.length === 0) {
        pillarsListEl.innerHTML = '<p class="font-body text-body-sm pb-text-muted">No active pillars. Enable pillars in My Pillars.</p>';
      } else {
        pillarsListEl.innerHTML = activePillars.map(function (pillar) {
          var checked = log.completedPillars.indexOf(pillar.id) !== -1;
          return (
            '<label class="pb-row-card flex items-start gap-gutter-sm cursor-pointer">' +
              '<input type="checkbox" class="pillar-check pb-checkbox mt-0.5" data-pillar-id="' + UI.escapeHtml(pillar.id) + '"' + (checked ? ' checked' : '') + '>' +
              '<div class="flex flex-col gap-gutter-xs min-w-0">' +
                '<span class="font-title text-title-sm pb-text">' + UI.escapeHtml(pillar.name) + '</span>' +
                '<span class="font-body text-body-sm pb-text-muted">' + UI.escapeHtml(pillar.description) + '</span>' +
                '<span class="font-label text-label-md pb-text-primary">' + UI.escapeHtml(pillar.target) + '</span>' +
              '</div>' +
            '</label>'
          );
        }).join('');
      }

      var mitsDone = log.mits.filter(function (m) { return m.done; }).length;
      mitsCountEl.textContent = mitsDone + ' / ' + log.mits.length;
      mitsCountEl.className = mitsDone === log.mits.length ? 'pb-badge pb-badge-success tabular-nums' : 'pb-badge pb-badge-neutral tabular-nums';
      if (statMits) statMits.textContent = mitsDone + ' / ' + log.mits.length;

      mitsListEl.innerHTML = log.mits.map(function (mit, idx) {
        return (
          '<div class="pb-row-card flex items-center gap-gutter-sm">' +
            '<input type="checkbox" aria-label="Mark MIT ' + (idx + 1) + ' done" data-mit-check="' + idx + '" class="mit-check pb-checkbox"' + (mit.done ? ' checked' : '') + '>' +
            '<input type="text" data-mit-text="' + idx + '" value="' + UI.escapeHtml(mit.text) + '" placeholder="Priority task #' + (idx + 1) + '" class="mit-input pb-input pb-input-compact">' +
          '</div>'
        );
      }).join('');

      obstaclesEl.value = log.obstacles || '';
      notesEl.value = log.notes || '';
    }

    function renderAll() {
      renderTabs();
      renderDayWorkspace();
    }

    tabsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.day-tab-btn');
      if (!btn) return;
      selectedDay = parseInt(btn.getAttribute('data-day'), 10) || 1;
      renderAll();
    });

    pillarsListEl.addEventListener('change', function (e) {
      if (!e.target.classList.contains('pillar-check')) return;
      var pid = e.target.getAttribute('data-pillar-id');
      var log = ensureDayLog(selectedDay);
      var idx = log.completedPillars.indexOf(pid);
      if (e.target.checked && idx === -1) {
        log.completedPillars.push(pid);
        Store.addActivity(state, 'Logged Day ' + selectedDay + ' pillar check-in', 'daily');
      } else if (!e.target.checked && idx !== -1) {
        log.completedPillars.splice(idx, 1);
      }
      Store.saveState(state);
      renderAll();
    });

    mitsListEl.addEventListener('change', function (e) {
      var log = ensureDayLog(selectedDay);
      if (e.target.classList.contains('mit-check')) {
        var idx = parseInt(e.target.getAttribute('data-mit-check'), 10);
        if (log.mits[idx]) {
          log.mits[idx].done = e.target.checked;
          Store.saveState(state);
          renderDayWorkspace();
        }
      }
    });

    mitsListEl.addEventListener('input', function (e) {
      if (e.target.classList.contains('mit-input')) {
        var idx = parseInt(e.target.getAttribute('data-mit-text'), 10);
        var log = ensureDayLog(selectedDay);
        if (log.mits[idx]) {
          log.mits[idx].text = e.target.value;
          Store.saveState(state);
        }
      }
    });

    obstaclesEl.addEventListener('input', function () {
      ensureDayLog(selectedDay).obstacles = obstaclesEl.value;
      Store.saveState(state);
    });

    notesEl.addEventListener('input', function () {
      ensureDayLog(selectedDay).notes = notesEl.value;
      Store.saveState(state);
    });

    renderAll();
  }

  Router.register('daily-tracker', {
    title: 'Daily Tracker',
    render: render,
    mount: mount
  });
})();
