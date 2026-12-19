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
      '<div class="pb-embed-actions"><input id="ws-date" type="date" class="pb-input pb-input-compact w-auto" aria-label="Reset date"></div>' +

      '<section aria-label="Reset summary" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">checklist</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Checklist</span><span id="ws-w-check" class="pb-widget-value">0 / 6</span><span class="pb-widget-sub">physical and security items</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Notes written</span><span id="ws-w-notes" class="pb-widget-value">0 / 2</span><span class="pb-widget-sub">before and after</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="amber"><span class="material-symbols-outlined" aria-hidden="true">timer</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Time spent</span><span id="ws-w-time" class="pb-widget-value">Not set</span><span class="pb-widget-sub">minutes for the reset</span></div></article>' +

      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'desk',
          title: 'Physical & Security Checklist',
          subtitle: 'Never enter passwords here.'
        }) +
        '<div class="pb-progress-track"><div id="ws-progress-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
        '<div id="ws-checklist" class="flex flex-col gap-gutter-sm"></div>' +
        '<form id="ws-add-form" class="flex items-center gap-gutter-sm">' +
          '<input id="ws-add-input" type="text" maxlength="160" autocomplete="off" placeholder="Add your own item, e.g., Verify Windows and installed software are up to date" class="pb-input flex-1 min-w-0" aria-label="New checklist item">' +
          '<button type="submit" class="pb-btn-primary pb-btn-sm">Add item</button>' +
        '</form>' +
      '</section>' +

      '<section class="pb-log-cols pb-cols-2">' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'photo_camera', title: 'Before Reset' }) +
          '<textarea id="ws-before" rows="4" placeholder="What distractions, clutter, or bottlenecks existed before?" class="pb-textarea"></textarea>' +
        '</article>' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'verified', title: 'After Reset' }) +
          '<textarea id="ws-after" rows="4" placeholder="How does the reset improve focus and starting friction?" class="pb-textarea"></textarea>' +
        '</article>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'photo_camera',
          title: 'Before and after photos',
          subtitle: 'Both photos go into your PDF. Stored only in this browser.'
        }) +
        '<div id="ws-photo-widget" class="flex flex-col gap-gutter-md"></div>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({ icon: 'timer', title: 'Reset details' }) +
        '<div class="pb-log-cols pb-cols-2">' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Time spent (minutes)</span>' +
            '<input id="ws-duration" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g., 25" class="pb-input"></label>' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Weekly reminder</span>' +
            '<textarea id="ws-reminder" rows="2" placeholder="What will you do each week to keep the workspace reset, and when?" class="pb-textarea"></textarea></label>' +
        '</div>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var ws = state.workspaceReset;
    var dateEl = root.querySelector('#ws-date');
    var listEl = root.querySelector('#ws-checklist');
    var beforeEl = root.querySelector('#ws-before');
    var afterEl = root.querySelector('#ws-after');
    var wCheck = root.querySelector('#ws-w-check');
    var wNotes = root.querySelector('#ws-w-notes');
    var wTime = root.querySelector('#ws-w-time');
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
      updateWidgets();
    });
    reminderEl.addEventListener('input', function () {
      rd.weeklyReminder = reminderEl.value;
      Store.saveState(state);
    });

    var Sub = window.PlaybookSubmission;
    if (Sub && Sub.photoWidget) {
      Sub.photoWidget.mount(root.querySelector('#ws-photo-widget'), { mode: 'manage' });
    }

    function updateWidgets() {
      var n = [ws.beforeNotes, ws.afterNotes].filter(function (t) { return String(t || '').trim(); }).length;
      if (wNotes) wNotes.textContent = n + ' / 2';
      var m = String(rd.resetDurationMinutes || '').trim();
      if (wTime) wTime.textContent = m ? m + ' min' : 'Not set';
    }

    function renderChecklist() {
      updateWidgets();
      var doneCount = ws.checklist.filter(function (item) { return item.done; }).length;
      var pct = ws.checklist.length > 0 ? Math.round((doneCount / ws.checklist.length) * 100) : 0;
      if (wCheck) wCheck.textContent = doneCount + ' / ' + ws.checklist.length;
      if (barEl) barEl.style.width = pct + '%';

      listEl.innerHTML = ws.checklist.map(function (item) {
        var custom = String(item.id).indexOf('ws-custom-') === 0;
        return (
          '<div class="flex items-center gap-gutter-xs">' +
            '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer flex-1 min-w-0">' +
              '<input type="checkbox" data-ws-id="' + UI.escapeHtml(item.id) + '" class="ws-check pb-checkbox"' + (item.done ? ' checked' : '') + '>' +
              '<span class="font-body text-body-md ' + (item.done ? 'line-through pb-text-muted' : 'pb-text') + '">' + UI.escapeHtml(item.label) + '</span>' +
            '</label>' +
            (custom ? '<button type="button" class="pb-btn-ghost pb-btn-sm ws-remove" data-ws-remove="' + UI.escapeHtml(item.id) + '" aria-label="Remove item" title="Remove item"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button>' : '') +
          '</div>'
        );
      }).join('');
    }

    var addForm = root.querySelector('#ws-add-form');
    var addInput = root.querySelector('#ws-add-input');
    addForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var label = addInput.value.trim();
      if (!label) return;
      var dup = ws.checklist.some(function (i) { return String(i.label).trim().toLowerCase() === label.toLowerCase(); });
      if (!dup) {
        ws.checklist.push({ id: 'ws-custom-' + Date.now().toString(36), label: label, done: false });
        Store.saveState(state);
        renderChecklist();
      }
      addInput.value = '';
    });
    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-ws-remove]');
      if (!btn) return;
      var id = btn.getAttribute('data-ws-remove');
      ws.checklist = ws.checklist.filter(function (i) { return i.id !== id; });
      Store.saveState(state);
      renderChecklist();
    });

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
        updateWidgets();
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
