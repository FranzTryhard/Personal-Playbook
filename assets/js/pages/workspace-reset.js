/**
 * Workspace Reset View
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
        eyebrow: 'Environment & Security',
        title: 'Workspace Reset & Device Security',
        subtitle: 'Attach Before & After workspace photos, clean physical & digital clutter, and verify device security (never enter passwords or sensitive details here).',
        actionsHtml: UI.badge('0 / 6 done', 'accent', 'ws-progress-badge')
      }) +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'desk',
          title: 'Physical & Security Checklist',
          subtitle: 'Complete all 6 items from Sheet 7 of Personal_Playbook_Tracker.xlsx.',
          rightHtml: '<input id="ws-date" type="date" class="pb-input pb-input-compact w-auto">'
        }) +
        '<div class="pb-progress-track"><div id="ws-progress-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
        '<div id="ws-checklist" class="flex flex-col gap-gutter-sm"></div>' +
      '</section>' +

      '<section class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">' +
        '<article class="h-full pb-card flex flex-col gap-gutter-md">' +
          UI.sectionHeader({
            icon: 'photo_camera',
            title: 'Before Reset',
            rightHtml: UI.badge('Notes', 'neutral')
          }) +
          '<textarea id="ws-before" rows="4" placeholder="What distractions, clutter, or bottlenecks existed before?" class="pb-textarea"></textarea>' +
        '</article>' +

        '<article class="h-full pb-card flex flex-col gap-gutter-md">' +
          UI.sectionHeader({
            icon: 'verified',
            title: 'After Reset',
            rightHtml: UI.badge('Notes', 'accent')
          }) +
          '<textarea id="ws-after" rows="4" placeholder="How does the reset improve focus and starting friction?" class="pb-textarea"></textarea>' +
        '</article>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'photo_camera',
          title: 'Before and after photos',
          subtitle: 'Attach both photos. They go into your PDF report and are stored only in this browser.'
        }) +
        '<div id="ws-photo-widget" class="flex flex-col gap-gutter-md"></div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'timer',
          title: 'Reset details',
          subtitle: 'The submission report needs how long the reset took and how you will keep it up.'
        }) +
        '<label class="flex flex-col gap-gutter-xs max-w-xs">' +
          '<span class="font-label text-label-md pb-text">Time spent (minutes)</span>' +
          '<input id="ws-duration" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g., 25" class="pb-input">' +
        '</label>' +
        '<label class="flex flex-col gap-gutter-xs">' +
          '<span class="font-label text-label-md pb-text">Weekly reminder</span>' +
          '<textarea id="ws-reminder" rows="3" placeholder="What will you do each week to keep the workspace reset, and when?" class="pb-textarea"></textarea>' +
        '</label>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var ws = state.workspaceReset;
    var dateEl = root.querySelector('#ws-date');
    var listEl = root.querySelector('#ws-checklist');
    var beforeEl = root.querySelector('#ws-before');
    var afterEl = root.querySelector('#ws-after');
    var badgeEl = root.querySelector('#ws-progress-badge');
    var barEl = root.querySelector('#ws-progress-bar');

    dateEl.value = ws.resetDate || '2026-12-16';
    beforeEl.value = ws.beforeNotes || '';
    afterEl.value = ws.afterNotes || '';

    // Duration and reminder are stored with the other submission report details.
    var rd = state.finalSubmission.reportDetails || (state.finalSubmission.reportDetails = {});
    var durationEl = root.querySelector('#ws-duration');
    var reminderEl = root.querySelector('#ws-reminder');
    durationEl.value = rd.resetDurationMinutes || '';
    reminderEl.value = rd.weeklyReminder || '';
    durationEl.addEventListener('input', function () {
      rd.resetDurationMinutes = durationEl.value;
      Store.saveState(state);
    });
    reminderEl.addEventListener('input', function () {
      rd.weeklyReminder = reminderEl.value;
      Store.saveState(state);
    });

    var Sub = window.PlaybookSubmission;
    if (Sub && Sub.photoWidget) {
      Sub.photoWidget.mount(root.querySelector('#ws-photo-widget'), { mode: 'manage' });
    }

    function renderChecklist() {
      var doneCount = ws.checklist.filter(function (item) { return item.done; }).length;
      var pct = ws.checklist.length > 0 ? Math.round((doneCount / ws.checklist.length) * 100) : 0;
      badgeEl.textContent = doneCount + ' / ' + ws.checklist.length + ' done';
      badgeEl.className = doneCount === ws.checklist.length
        ? 'pb-badge pb-badge-success tabular-nums shrink-0'
        : 'pb-badge pb-badge-accent tabular-nums shrink-0';
      if (barEl) barEl.style.width = pct + '%';

      listEl.innerHTML = ws.checklist.map(function (item) {
        return (
          '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
            '<input type="checkbox" data-ws-id="' + UI.escapeHtml(item.id) + '" class="ws-check pb-checkbox"' + (item.done ? ' checked' : '') + '>' +
            '<span class="font-body text-body-md ' + (item.done ? 'line-through pb-text-muted' : 'pb-text') + '">' + UI.escapeHtml(item.label) + '</span>' +
          '</label>'
        );
      }).join('');
    }

    listEl.addEventListener('change', function (e) {
      if (!e.target.classList.contains('ws-check')) return;
      var id = e.target.getAttribute('data-ws-id');
      var target = ws.checklist.find(function (item) { return item.id === id; });
      if (target) {
        target.done = e.target.checked;
        if (ws.checklist.every(function (i) { return i.done; })) {
          Store.addActivity(state, 'Completed workspace reset & security checklist', 'workspace');
        }
        Store.saveState(state);
        renderChecklist();
      }
    });

    dateEl.addEventListener('change', function () {
      ws.resetDate = dateEl.value;
      Store.saveState(state);
    });

    [
      [beforeEl, 'beforeNotes'],
      [afterEl, 'afterNotes']
    ].forEach(function (pair) {
      pair[0].addEventListener('input', function () {
        ws[pair[1]] = pair[0].value;
        Store.saveState(state);
      });
    });

    renderChecklist();
  }

  Router.register('workspace-reset', {
    title: 'Workspace Reset',
    render: render,
    mount: mount
  });
})();
