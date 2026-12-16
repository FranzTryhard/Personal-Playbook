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
      '<nav aria-label="Tracking Days" id="day-tabs" class="pb-days"></nav>' +
      '<p class="pb-day-line"><span class="material-symbols-outlined" aria-hidden="true">flag</span><span id="selected-day-heading">Day 1 — Dec 12</span></p>' +

      '<section class="pb-log-cols">' +
        '<article class="pb-card pb-col-card">' +
          '<header class="pb-col-head">' +
            '<span class="pb-col-title"><span class="pb-col-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">check_circle</span></span>Pillars</span>' +
            '<span id="day-pillars-count" class="pb-badge pb-badge-neutral tabular-nums">0 / 4</span>' +
          '</header>' +
          '<div id="day-pillars-checklist" class="pb-col-body"></div>' +
        '</article>' +

        '<article class="pb-card pb-col-card">' +
          '<header class="pb-col-head">' +
            '<span class="pb-col-title"><span class="pb-col-ico" data-hue="violet"><span class="material-symbols-outlined" aria-hidden="true">checklist</span></span>Top 3 tasks</span>' +
            '<span id="day-mits-count" class="pb-badge pb-badge-neutral tabular-nums">0 / 3</span>' +
          '</header>' +
          '<div id="day-mits-list" class="pb-col-body"></div>' +
        '</article>' +

        '<article class="pb-card pb-col-card">' +
          '<header class="pb-col-head">' +
            '<span class="pb-col-title"><span class="pb-col-ico" data-hue="pink"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span></span>Notes</span>' +
          '</header>' +
          '<div class="pb-col-body">' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="pb-field-label">Obstacles</span>' +
              '<textarea id="day-obstacles" rows="2" placeholder="What got in the way?" class="pb-textarea"></textarea>' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="pb-field-label">Wins</span>' +
              '<textarea id="day-notes" rows="2" placeholder="What went well?" class="pb-textarea"></textarea>' +
            '</label>' +
            '<div class="pb-reading">' +
              '<label class="flex flex-col gap-gutter-xs">' +
                '<span class="pb-field-label">Book</span>' +
                '<input id="reading-book" type="text" placeholder="Title" class="pb-input pb-input-compact">' +
              '</label>' +
              '<label class="flex flex-col gap-gutter-xs">' +
                '<span class="pb-field-label">Chapters</span>' +
                '<input id="reading-chapters" type="text" inputmode="numeric" placeholder="e.g., 4" class="pb-input pb-input-compact">' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</article>' +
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

    var openDesc = {};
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
        var cls = isSelected ? 'pb-chip is-selected' : 'pb-chip';

        html +=
          '<button type="button" data-day="' + d + '" class="day-tab-btn ' + cls + '" title="' + doneCount + ' of ' + activePillars.length + ' pillars">' +
            '<span class="pb-chip-day">Day ' + d + '</span>' +
            '<span class="pb-chip-date">' + UI.escapeHtml(info.date) + '</span>' +
            '<span class="pb-chip-count tabular-nums">' + doneCount + '/' + activePillars.length + '</span>' +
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
      headingEl.textContent = 'Day ' + selectedDay + ' · ' + info.date + ' — ' + info.milestone;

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
          var more = openDesc[pillar.id];
          return (
            '<div class="pb-pillar">' +
              '<label class="pb-pillar-main">' +
                '<input type="checkbox" class="pillar-check pb-checkbox" data-pillar-id="' + UI.escapeHtml(pillar.id) + '"' + (checked ? ' checked' : '') + '>' +
                '<span class="pb-pillar-text"><span class="pb-pillar-name">' + UI.escapeHtml(pillar.name) + '</span>' +
                '<span class="pb-pillar-target">' + UI.escapeHtml(pillar.target) + '</span></span>' +
              '</label>' +
              '<button type="button" class="pb-pillar-more' + (more ? ' is-open' : '') + '" data-more="' + UI.escapeHtml(pillar.id) + '" aria-expanded="' + (more ? 'true' : 'false') + '" aria-label="Show description for ' + UI.escapeHtml(pillar.name) + '">' +
                '<span class="material-symbols-outlined" aria-hidden="true">expand_more</span></button>' +
              '<p class="pb-pillar-desc"' + (more ? '' : ' hidden') + '>' + UI.escapeHtml(pillar.description) + '</p>' +
            '</div>'
          );
        }).join('');
      }

      var mitsDone = log.mits.filter(function (m) { return m.done; }).length;
      mitsCountEl.textContent = mitsDone + ' / ' + log.mits.length;
      mitsCountEl.className = mitsDone === log.mits.length ? 'pb-badge pb-badge-success tabular-nums' : 'pb-badge pb-badge-neutral tabular-nums';
      if (statMits) statMits.textContent = mitsDone + ' / ' + log.mits.length;

      mitsListEl.innerHTML = log.mits.map(function (mit, idx) {
        return (
          '<div class="pb-mit">' +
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

    pillarsListEl.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-more]');
      if (!btn) return;
      var id = btn.getAttribute('data-more');
      openDesc[id] = !openDesc[id];
      var desc = btn.parentNode.querySelector('.pb-pillar-desc');
      if (desc) desc.hidden = !openDesc[id];
      btn.classList.toggle('is-open', openDesc[id]);
      btn.setAttribute('aria-expanded', openDesc[id] ? 'true' : 'false');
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
