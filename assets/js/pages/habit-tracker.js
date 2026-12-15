/**
 * Habit Cut Tracker View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function statusBadge(status) {
    if (status === 'avoided') return UI.badge('Avoided', 'success');
    if (status === 'reduced') return UI.badge('Within Limit', 'warning');
    if (status === 'slipped') return UI.badge('Slipped', 'error');
    return UI.badge('Pending', 'neutral');
  }

  function render() {
    return (
      UI.pageHeader({
        eyebrow: 'Pressure Plan · Habit Cut',
        title: 'Habit Cut Tracker',
        subtitle: 'Choose one time-wasting habit, keep the same replacement action all week, and record slips, time lost, and notes honestly.',
        actionsHtml: UI.badge('0 / 7 days logged', 'accent', 'habit-summary-badge')
      }) +

      '<section aria-label="Habit tracking metrics" class="pb-card pb-habit-stats">' +
        '<div class="pb-habit-stat">' +
          '<span class="font-label text-label-md pb-text-muted">Days logged</span>' +
          '<span id="habit-stat-logged" class="pb-stat-value">0 / 7</span>' +
          '<span class="font-body text-body-sm pb-text-muted tabular-nums">Dec 12 – Dec 18</span>' +
        '</div>' +
        '<div class="pb-habit-stat">' +
          '<span class="font-label text-label-md pb-text-muted">On-track rate</span>' +
          '<span id="habit-success-rate" class="pb-stat-value">0%</span>' +
          '<div class="pb-progress-track"><div id="habit-rate-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
        '</div>' +
        '<div class="pb-habit-stat">' +
          '<span class="font-label text-label-md pb-text-muted">Total time lost</span>' +
          '<span id="habit-time-lost-total" class="pb-stat-value">0 min</span>' +
          '<span class="font-body text-body-sm pb-text-muted">Across logged slips</span>' +
        '</div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'tune',
          title: 'Habit to Reduce & Replacement Action',
          subtitle: 'Define your trigger cue and the healthy replacement action.',
          rightHtml: '<button id="habit-setup-toggle" type="button" class="pb-btn-secondary pb-btn-sm hidden">Edit</button>'
        }) +
        '<div id="habit-setup-summary" class="pb-habit-summary hidden"></div>' +
        '<div id="habit-setup-fields" class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Habit to reduce</span>' +
            '<input id="habit-name" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Daily limit / rule</span>' +
            '<input id="habit-limit" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Common trigger / cue</span>' +
            '<input id="habit-cue" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Replacement action</span>' +
            '<input id="habit-replacement" type="text" class="pb-input">' +
          '</label>' +
        '</div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'list_alt',
          title: '7-Day Habit Cut Log (Dec 12–18)',
          subtitle: 'Track slips, approximate minutes lost, and whether you used your replacement action.'
        }) +
        '<div class="pb-habit-scroll">' +
          '<div class="pb-habit-grid pb-habit-head" aria-hidden="true">' +
            '<span>Day</span><span>Did I slip?</span><span>Slips</span><span>Time lost</span><span>Replacement</span><span>Trigger note</span>' +
          '</div>' +
          '<div id="habit-days-list" class="flex flex-col gap-gutter-xs"></div>' +
        '</div>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var ht = state.habitTracker;

    var nameInput = root.querySelector('#habit-name');
    var limitInput = root.querySelector('#habit-limit');
    var cueInput = root.querySelector('#habit-cue');
    var replacementInput = root.querySelector('#habit-replacement');
    var daysList = root.querySelector('#habit-days-list');
    var summaryBadge = root.querySelector('#habit-summary-badge');
    var statLogged = root.querySelector('#habit-stat-logged');
    var successRateEl = root.querySelector('#habit-success-rate');
    var rateBarEl = root.querySelector('#habit-rate-bar');
    var timeLostTotalEl = root.querySelector('#habit-time-lost-total');

    nameInput.value = ht.habitName || '';
    limitInput.value = ht.dailyLimit || '';
    cueInput.value = ht.cue || '';
    replacementInput.value = ht.replacement || '';

    var setupFields = root.querySelector('#habit-setup-fields');
    var setupSummary = root.querySelector('#habit-setup-summary');
    var setupToggle = root.querySelector('#habit-setup-toggle');
    var editingSetup = !(ht.habitName && ht.replacement);

    function renderSetup() {
      var filled = Boolean(ht.habitName && ht.replacement);
      setupFields.classList.toggle('hidden', !editingSetup);
      setupSummary.classList.toggle('hidden', editingSetup || !filled);
      setupToggle.classList.toggle('hidden', !filled);
      setupToggle.textContent = editingSetup ? 'Done' : 'Edit';
      if (!editingSetup && filled) {
        var parts = [
          ['Reducing', ht.habitName], ['Limit', ht.dailyLimit], ['Trigger', ht.cue], ['Instead', ht.replacement]
        ].filter(function (p) { return p[1]; });
        setupSummary.innerHTML = parts.map(function (p) {
          return '<div class="flex flex-col gap-gutter-xs min-w-0"><span class="font-label text-label-sm pb-text-muted">' + UI.escapeHtml(p[0]) + '</span><span class="font-body text-body-md pb-text">' + UI.escapeHtml(p[1]) + '</span></div>';
        }).join('');
      }
    }

    setupToggle.addEventListener('click', function () {
      editingSetup = !editingSetup;
      renderSetup();
    });

    function updateSummary() {
      var logged = 0;
      var onTrack = 0;
      var totalMinutesLost = 0;
      for (var d = 1; d <= 7; d++) {
        var entry = ht.days[d] || {};
        if (entry.status && entry.status !== 'pending') logged += 1;
        if (entry.status === 'avoided' || entry.status === 'reduced') onTrack += 1;
        totalMinutesLost += Number(entry.timeLostMinutes || 0);
      }
      var pct = logged > 0 ? Math.round((onTrack / logged) * 100) : 0;
      if (summaryBadge) summaryBadge.textContent = logged + ' / 7 days logged';
      if (statLogged) statLogged.textContent = logged + ' / 7';
      if (successRateEl) successRateEl.textContent = pct + '%';
      if (rateBarEl) rateBarEl.style.width = pct + '%';
      if (timeLostTotalEl) timeLostTotalEl.textContent = totalMinutesLost + ' min';
    }

    function renderDays() {
      var html = '';
      for (var d = 1; d <= 7; d++) {
        var dayMeta = Store.DAY_SCHEDULE[d];
        var entry = ht.days[d] || { status: 'pending', incidents: 0, timeLostMinutes: 0, replacementUsed: 'pending', triggerNote: '' };
        var isToday = state.currentDay === d;
        var rowCls = 'pb-row-card pb-habit-grid pb-habit-row' +
          (isToday ? ' is-today' : '') +
          (entry.status === 'pending' && !isToday ? ' is-idle' : '');

        html +=
          '<div class="' + rowCls + '">' +
            '<div class="flex flex-col gap-gutter-xs min-w-0">' +
              '<span class="font-title text-title-sm pb-text">Day ' + d + '</span>' +
              '<span class="font-label text-label-sm ' + (isToday ? 'pb-text' : 'pb-text-muted') + '">' + UI.escapeHtml(dayMeta.date) + (isToday ? ' · Today' : '') + '</span>' +
            '</div>' +
            '<select aria-label="Day ' + d + ' habit status" data-habit-day="' + d + '" data-pb-segmented class="habit-status-select pb-select pb-input-compact">' +
              '<option value="pending" data-short="—"' + (entry.status === 'pending' ? ' selected' : '') + '>Not logged</option>' +
              '<option value="avoided" data-short="Avoided" data-tone="success"' + (entry.status === 'avoided' ? ' selected' : '') + '>No — Avoided</option>' +
              '<option value="reduced" data-short="In limit" data-tone="warning"' + (entry.status === 'reduced' ? ' selected' : '') + '>Reduced / within limit</option>' +
              '<option value="slipped" data-short="Slipped" data-tone="error"' + (entry.status === 'slipped' ? ' selected' : '') + '>Yes — Slipped</option>' +
            '</select>' +
            '<input type="number" min="0" max="50" aria-label="Day ' + d + ' slip count" data-habit-inc="' + d + '" value="' + Number(entry.incidents || 0) + '" class="habit-inc-input pb-input pb-input-compact tabular-nums">' +
            '<div class="pb-habit-unit"><input type="number" min="0" max="600" aria-label="Day ' + d + ' minutes lost" data-habit-timelost="' + d + '" value="' + Number(entry.timeLostMinutes || 0) + '" class="habit-timelost-input pb-input pb-input-compact tabular-nums"><span class="font-label text-label-sm pb-text-muted">min</span></div>' +
            '<select aria-label="Day ' + d + ' replacement used" data-habit-rep="' + d + '" data-pb-segmented class="habit-rep-select pb-select pb-input-compact">' +
              '<option value="pending" data-short="—"' + (entry.replacementUsed === 'pending' ? ' selected' : '') + '>Not set</option>' +
              '<option value="yes" data-short="Yes"' + (entry.replacementUsed === 'yes' ? ' selected' : '') + '>Yes</option>' +
              '<option value="no" data-short="No"' + (entry.replacementUsed === 'no' ? ' selected' : '') + '>No</option>' +
            '</select>' +
            '<input type="text" aria-label="Day ' + d + ' trigger note" data-habit-note="' + d + '" value="' + UI.escapeHtml(entry.triggerNote || '') + '" placeholder="What happened / trigger..." class="habit-note-input pb-input pb-input-compact">' +
          '</div>';
      }

      daysList.innerHTML = html;
      updateSummary();
    }

    [
      [nameInput, 'habitName'],
      [limitInput, 'dailyLimit'],
      [cueInput, 'cue'],
      [replacementInput, 'replacement']
    ].forEach(function (pair) {
      pair[0].addEventListener('input', function () {
        ht[pair[1]] = pair[0].value;
        Store.saveState(state);
      });
    });

    renderSetup();

    daysList.addEventListener('change', function (e) {
      if (e.target.classList.contains('habit-status-select')) {
        var day = parseInt(e.target.getAttribute('data-habit-day'), 10);
        ht.days[day].status = e.target.value;
        if (e.target.value !== 'pending') {
          Store.addActivity(state, 'Updated Day ' + day + ' habit cut log (' + e.target.value + ')', 'habit');
        }
        Store.saveState(state);
        var row = e.target.closest('.pb-habit-row');
        if (row) row.classList.toggle('is-idle', e.target.value === 'pending' && state.currentDay !== day);
        updateSummary();
      } else if (e.target.classList.contains('habit-rep-select')) {
        var dayRep = parseInt(e.target.getAttribute('data-habit-rep'), 10);
        ht.days[dayRep].replacementUsed = e.target.value;
        Store.saveState(state);
      }
    });

    daysList.addEventListener('input', function (e) {
      if (e.target.classList.contains('habit-inc-input')) {
        var dayInc = parseInt(e.target.getAttribute('data-habit-inc'), 10);
        ht.days[dayInc].incidents = Math.max(0, parseInt(e.target.value, 10) || 0);
        Store.saveState(state);
      } else if (e.target.classList.contains('habit-timelost-input')) {
        var dayTl = parseInt(e.target.getAttribute('data-habit-timelost'), 10);
        ht.days[dayTl].timeLostMinutes = Math.max(0, parseInt(e.target.value, 10) || 0);
        Store.saveState(state);
        updateSummary();
      } else if (e.target.classList.contains('habit-note-input')) {
        var dayNote = parseInt(e.target.getAttribute('data-habit-note'), 10);
        ht.days[dayNote].triggerNote = e.target.value;
        Store.saveState(state);
      }
    });

    renderDays();
  }

  Router.register('habit-tracker', {
    title: 'Habit Tracker',
    render: render,
    mount: mount
  });
})();
