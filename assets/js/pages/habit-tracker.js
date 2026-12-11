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

      '<section aria-label="Habit tracking metrics" class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">' +
        UI.statCard({
          label: 'Days Logged',
          icon: 'calendar_today',
          value: '0 / 7',
          valueId: 'habit-stat-logged',
          subtext: 'Dec 12 – Dec 18'
        }) +
        UI.statCard({
          label: 'On-Track Rate',
          icon: 'trending_down',
          value: '0%',
          valueId: 'habit-success-rate',
          progressHtml: '<div class="pb-progress-track"><div id="habit-rate-bar" class="pb-progress-fill" style="width: 0%;"></div></div>',
          subtext: 'Avoided or within limit'
        }) +
        UI.statCard({
          label: 'Total Time Lost',
          icon: 'schedule',
          value: '0 min',
          valueId: 'habit-time-lost-total',
          subtext: 'Across logged slips'
        }) +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'tune',
          title: 'Habit to Reduce & Replacement Action',
          subtitle: 'Define your trigger cue and the healthy replacement action.'
        }) +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">' +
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
        '<div id="habit-days-list" class="flex flex-col gap-gutter-sm"></div>' +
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

        html +=
          '<div class="pb-row-card flex flex-col gap-gutter-sm">' +
            '<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-center">' +
              '<div class="md:col-span-3 flex items-center justify-between md:justify-start gap-gutter-sm">' +
                '<div class="flex flex-col">' +
                  '<span class="font-title text-title-sm pb-text">Day ' + d + ' · ' + UI.escapeHtml(dayMeta.date) + '</span>' +
                  '<span class="font-label text-label-sm pb-text-muted">Did I slip?</span>' +
                '</div>' +
                statusBadge(entry.status) +
              '</div>' +
              '<div class="md:col-span-3">' +
                '<select data-habit-day="' + d + '" class="habit-status-select pb-select pb-input-compact">' +
                  '<option value="pending"' + (entry.status === 'pending' ? ' selected' : '') + '>Not logged</option>' +
                  '<option value="avoided"' + (entry.status === 'avoided' ? ' selected' : '') + '>No — Avoided</option>' +
                  '<option value="reduced"' + (entry.status === 'reduced' ? ' selected' : '') + '>Reduced / within limit</option>' +
                  '<option value="slipped"' + (entry.status === 'slipped' ? ' selected' : '') + '>Yes — Slipped</option>' +
                '</select>' +
              '</div>' +
              '<div class="md:col-span-3 flex items-center gap-gutter-xs">' +
                '<label class="font-label text-label-sm pb-text-muted shrink-0">Time lost (min):</label>' +
                '<input type="number" min="0" max="600" data-habit-timelost="' + d + '" value="' + Number(entry.timeLostMinutes || 0) + '" class="habit-timelost-input pb-input pb-input-compact tabular-nums">' +
              '</div>' +
              '<div class="md:col-span-3 flex items-center gap-gutter-xs">' +
                '<label class="font-label text-label-sm pb-text-muted shrink-0">Replacement:</label>' +
                '<select data-habit-rep="' + d + '" class="habit-rep-select pb-select pb-input-compact">' +
                  '<option value="pending"' + (entry.replacementUsed === 'pending' ? ' selected' : '') + '>—</option>' +
                  '<option value="yes"' + (entry.replacementUsed === 'yes' ? ' selected' : '') + '>Yes</option>' +
                  '<option value="no"' + (entry.replacementUsed === 'no' ? ' selected' : '') + '>No</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-center">' +
              '<div class="md:col-span-3 flex items-center gap-gutter-xs">' +
                '<label class="font-label text-label-sm pb-text-muted shrink-0">Slip count:</label>' +
                '<input type="number" min="0" max="50" data-habit-inc="' + d + '" value="' + Number(entry.incidents || 0) + '" class="habit-inc-input pb-input pb-input-compact tabular-nums">' +
              '</div>' +
              '<div class="md:col-span-9">' +
                '<input type="text" data-habit-note="' + d + '" value="' + UI.escapeHtml(entry.triggerNote || '') + '" placeholder="What happened / trigger note..." class="habit-note-input pb-input pb-input-compact">' +
              '</div>' +
            '</div>' +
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

    daysList.addEventListener('change', function (e) {
      if (e.target.classList.contains('habit-status-select')) {
        var day = parseInt(e.target.getAttribute('data-habit-day'), 10);
        ht.days[day].status = e.target.value;
        if (e.target.value !== 'pending') {
          Store.addActivity(state, 'Updated Day ' + day + ' habit cut log (' + e.target.value + ')', 'habit');
        }
        Store.saveState(state);
        renderDays();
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
