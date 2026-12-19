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
      '<section aria-label="Habit tracking metrics" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">event_available</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Days logged</span><span id="habit-stat-logged" class="pb-widget-value">0 / 7</span><span class="pb-widget-sub">Dec 12 – Dec 18</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">trending_up</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">On-track rate</span><span id="habit-success-rate" class="pb-widget-value">0%</span>' +
          '<div class="pb-progress-track pb-widget-bar"><div id="habit-rate-bar" class="pb-progress-fill" style="width: 0%;"></div></div></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="amber"><span class="material-symbols-outlined" aria-hidden="true">timer</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Total time lost</span><span id="habit-time-lost-total" class="pb-widget-value">0 min</span><span class="pb-widget-sub">Across logged slips</span></div></article>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm" aria-label="7-day trend">' +
        UI.sectionHeader({
          icon: 'bar_chart',
          title: '7-day trend',
          rightHtml: '<div class="pb-legend"><span><i style="background:#5bd89a"></i>Avoided</span><span><i style="background:#f5b84b"></i>In limit</span><span><i style="background:#f27b7b"></i>Slipped</span><span><i style="background:#4a4a52"></i>Not logged</span></div>'
        }) +
        '<div id="habit-chart"></div>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'tune',
          title: 'Habit Cut Plan',
          rightHtml: '<button id="habit-setup-toggle" type="button" class="pb-btn-secondary pb-btn-sm hidden">Edit</button>'
        }) +
        '<div id="habit-setup-summary" class="pb-habit-summary hidden"></div>' +
        '<div id="habit-setup-fields" class="pb-fields-2">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Habit to Cut</span>' +
            '<textarea id="habit-name" rows="3" class="pb-textarea"></textarea>' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Replacement Action</span>' +
            '<textarea id="habit-replacement" rows="3" class="pb-textarea"></textarea>' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Daily limit / rule</span>' +
            '<input id="habit-limit" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Common trigger / cue</span>' +
            '<input id="habit-cue" type="text" class="pb-input">' +
          '</label>' +
        '</div>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'list_alt',
          title: '7-Day Habit Cut Log (Dec 12–18)'
        }) +
        '<div class="pb-habit-scroll">' +
          '<div class="pb-habit-grid pb-habit-head" aria-hidden="true">' +
            '<span>Day</span><span>Did I slip?</span><span>Slips</span><span>Time lost</span><span>Did I use my replacement?</span><span>Trigger note</span>' +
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

    // The two plan fields still holding the app's starter text take the student's own wording.
    // Anything the student has already written is left alone.
    var starter = Store.createDefaultState().habitTracker;
    var plan = {
      habitName: 'Excessive social media and unnecessary phone usage.',
      replacement: 'Use that time for studying, reading, or completing important tasks instead of scrolling.'
    };
    var planChanged = false;
    ['habitName', 'replacement'].forEach(function (k) {
      if (String(ht[k] || '').trim() === String(starter[k] || '').trim()) {
        ht[k] = plan[k];
        planChanged = true;
      }
    });
    if (planChanged) Store.saveState(state);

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
          ['Habit to cut', ht.habitName], ['Replacement action', ht.replacement], ['Limit', ht.dailyLimit], ['Trigger', ht.cue]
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

    var chartEl = root.querySelector('#habit-chart');
    var chartFirst = true;
    function renderChart() {
      if (!chartEl) return;
      var W = 700, H = 150, top = 22, bottom = 38, left = 8, colW = (W - left * 2) / 7, base = H - bottom;
      var max = 30;
      for (var i = 1; i <= 7; i++) max = Math.max(max, Number((ht.days[i] || {}).timeLostMinutes || 0));
      var bars = '', labels = '';
      for (var d = 1; d <= 7; d++) {
        var e = ht.days[d] || {};
        var status = e.status && e.status !== 'pending' ? e.status : 'pending';
        var cls = status === 'avoided' ? 'bar-avoided' : status === 'reduced' ? 'bar-reduced' : status === 'slipped' ? 'bar-slipped' : 'bar-pending';
        var mins = Number(e.timeLostMinutes || 0);
        var h = status === 'pending' ? 4 : Math.max(5, Math.round((mins / max) * (base - top)));
        var x = left + (d - 1) * colW + colW * 0.2, w = colW * 0.6;
        bars += '<rect class="bar ' + cls + '" x="' + x.toFixed(1) + '" y="' + (base - h) + '" width="' + w.toFixed(1) + '" height="' + h + '" rx="6" style="animation-delay:' + ((d - 1) * 70) + 'ms"></rect>';
        if (status !== 'pending') {
          bars += '<text class="pb-chart-val" x="' + (x + w / 2).toFixed(1) + '" y="' + (base - h - 6) + '" text-anchor="middle">' + mins + ' min</text>';
        }
        var cx = (x + w / 2).toFixed(1);
        labels += '<text x="' + cx + '" y="' + (base + 16) + '" text-anchor="middle">Day ' + d + '</text>' +
          '<text x="' + cx + '" y="' + (base + 30) + '" text-anchor="middle" style="font-size:10px;opacity:.7">' + UI.escapeHtml(Store.DAY_SCHEDULE[d].date) + (Number(e.incidents || 0) ? ' · ' + Number(e.incidents) + ' slip' + (Number(e.incidents) === 1 ? '' : 's') : '') + '</text>';
      }
      chartEl.innerHTML =
        '<svg class="pb-chart' + (chartFirst ? ' is-new' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Minutes lost to the habit on each of the seven days">' +
          '<defs>' +
            '<linearGradient id="pbGradGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ef0b5"/><stop offset="1" stop-color="#3cae78"/></linearGradient>' +
            '<linearGradient id="pbGradAmber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#d79a2c"/></linearGradient>' +
            '<linearGradient id="pbGradRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9b9b"/><stop offset="1" stop-color="#d95858"/></linearGradient>' +
          '</defs>' +
          '<line x1="' + left + '" x2="' + (W - left) + '" y1="' + base + '" y2="' + base + '"></line>' +
          bars + labels +
        '</svg>';
      chartFirst = false;
    }

    function updateSummary() {
      renderChart();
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
            '<select aria-label="Day ' + d + ' did I use my replacement" data-habit-rep="' + d + '" data-pb-segmented class="habit-rep-select pb-select pb-input-compact">' +
              '<option value="pending" data-short="—"' + (entry.replacementUsed === 'pending' ? ' selected' : '') + '>Not set</option>' +
              '<option value="yes" data-short="Yes"' + (entry.replacementUsed === 'yes' ? ' selected' : '') + '>Yes</option>' +
              '<option value="no" data-short="No"' + (entry.replacementUsed === 'no' ? ' selected' : '') + '>No</option>' +
            '</select>' +
            '<input type="text" aria-label="Day ' + d + ' trigger note" data-habit-note="' + d + '" value="' + UI.escapeHtml(entry.triggerNote || '') + '" placeholder="What triggered it?" class="habit-note-input pb-input pb-input-compact">' +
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
