/**
 * Time Blocking View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  // Saved times stay "HH:MM". Show them the way the time picker does (the browser's own format).
  function fmtTime(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
    if (!m) return String(v || '');
    var d = new Date(2000, 0, 1, parseInt(m[1], 10), parseInt(m[2], 10));
    try { return d.toLocaleTimeString([], { hour: new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hour12 ? 'numeric' : '2-digit', minute: '2-digit' }); } catch (e) { return String(v); }
  }

  function dayOptions() {
    var dates = ['Dec 12', 'Dec 13', 'Dec 14', 'Dec 15', 'Dec 16', 'Dec 17', 'Dec 18'];
    return dates.map(function (d, i) { return '<option value="' + (i + 1) + '">Day ' + (i + 1) + ' (' + d + ')</option>'; }).join('');
  }

  function render() {
    var daySelectHtml =
      '<div class="flex items-center gap-gutter-sm">' +
        '<label for="tb-day-select" class="font-label text-label-md pb-text-muted">Day</label>' +
        '<select id="tb-day-select" class="pb-select pb-input-compact w-auto font-label">' +
          '<option value="1">Day 1 (Dec 12)</option>' +
          '<option value="2">Day 2 (Dec 13)</option>' +
          '<option value="3">Day 3 (Dec 14)</option>' +
          '<option value="4">Day 4 (Dec 15)</option>' +
          '<option value="5">Day 5 (Dec 16)</option>' +
          '<option value="6">Day 6 (Dec 17)</option>' +
          '<option value="7">Day 7 (Dec 18)</option>' +
        '</select>' +
      '</div>';

    return (
      '<div class="pb-embed-actions">' + daySelectHtml +
        '<button id="tb-copy-toggle" type="button" class="pb-btn-secondary pb-btn-sm" aria-expanded="false" aria-controls="tb-copy-panel">' +
          '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span><span>Copy plan</span>' +
        '</button>' +
      '</div>' +

      '<div id="tb-copy-panel" hidden>' +
        '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm" aria-label="Copy a day\'s plan">' +
          UI.sectionHeader({ icon: 'content_copy', title: 'Copy a day\'s plan', subtitle: 'Copies times, activities and categories. Actual, difference and learned notes stay blank.' }) +
          '<div class="pb-copy-row">' +
            '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">From</span><select id="tb-copy-from" class="pb-select pb-input-compact font-label">' + dayOptions() + '</select></label>' +
            '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">To</span><select id="tb-copy-to" class="pb-select pb-input-compact font-label">' + dayOptions() + '</select></label>' +
            '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">If the day has blocks</span><select id="tb-copy-mode" class="pb-select pb-input-compact font-label"><option value="add">Add, skip matches</option><option value="replace">Replace them</option></select></label>' +
            '<div class="pb-copy-actions"><button id="tb-copy-go" type="button" class="pb-btn-primary pb-btn-sm">Copy plan</button><button id="tb-copy-cancel" type="button" class="pb-btn-secondary pb-btn-sm">Cancel</button></div>' +
          '</div>' +
          '<p id="tb-copy-note" class="font-body text-body-sm pb-text-muted" role="status"></p>' +
        '</section>' +
      '</div>' +

      '<section aria-label="Time blocking summary" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">calendar_view_day</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Blocks scheduled</span><span id="tb-stat-total" class="pb-widget-value">0</span><span class="pb-widget-sub">for the selected day</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">check_box</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Completed</span><span id="tb-stat-done" class="pb-widget-value">0 / 0</span>' +
          '<div class="pb-progress-track pb-widget-bar"><div id="tb-stat-bar" class="pb-progress-fill" style="width: 0%;"></div></div></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="pink"><span class="material-symbols-outlined" aria-hidden="true">compare_arrows</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Actuals reviewed</span><span id="tb-stat-reviewed" class="pb-widget-value">0 / 0</span><span class="pb-widget-sub">actual or variance noted</span></div></article>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'add_circle',
          title: 'Add Time Block',
          rightHtml: '<button id="tb-seed-btn" type="button" class="pb-btn-secondary pb-btn-sm">Load Full-Day Template</button>'
        }) +
        '<form id="tb-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-gutter-sm items-end">' +
          '<label class="lg:col-span-2 flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-sm pb-text-muted">Start</span>' +
            '<input id="tb-start" type="time" required value="17:00" class="pb-input pb-input-compact font-mono">' +
          '</label>' +
          '<label class="lg:col-span-2 flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-sm pb-text-muted">End</span>' +
            '<input id="tb-end" type="time" required value="18:00" class="pb-input pb-input-compact font-mono">' +
          '</label>' +
          '<label class="lg:col-span-4 flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-sm pb-text-muted">Planned activity</span>' +
            '<input id="tb-activity" type="text" required placeholder="e.g., Dinner &amp; evening unwind" class="pb-input pb-input-compact">' +
          '</label>' +
          '<label class="lg:col-span-2 flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-sm pb-text-muted">Category</span>' +
            '<select id="tb-category" class="pb-select pb-input-compact">' +
              '<option value="Deep Work">Deep Work</option>' +
              '<option value="Pillar">Pillar</option>' +
              '<option value="Execution">Execution</option>' +
              '<option value="Break">Break</option>' +
              '<option value="Admin">Admin</option>' +
            '</select>' +
          '</label>' +
          '<div class="lg:col-span-2">' +
            '<button type="submit" class="pb-btn-primary pb-btn-sm w-full">' +
              '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>' +
              '<span>Add Block</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'schedule',
          title: 'Planned vs. Actual Schedule',
          rightHtml: UI.badge('0 / 0 completed', 'accent', 'tb-stats')
        }) +
        '<div id="tb-list" class="flex flex-col gap-gutter-sm"></div>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var tb = state.timeBlocking;
    var daySelect = root.querySelector('#tb-day-select');
    var form = root.querySelector('#tb-form');
    var seedBtn = root.querySelector('#tb-seed-btn');
    var listEl = root.querySelector('#tb-list');
    var statsEl = root.querySelector('#tb-stats');
    var statTotalEl = root.querySelector('#tb-stat-total');
    var statDoneEl = root.querySelector('#tb-stat-done');
    var statBarEl = root.querySelector('#tb-stat-bar');
    var statReviewedEl = root.querySelector('#tb-stat-reviewed');

    daySelect.value = String(tb.selectedDay || 4);

    function updateSummary(dayBlocks) {
      var doneCount = dayBlocks.filter(function (b) { return b.done; }).length;
      var reviewedCount = dayBlocks.filter(function (b) {
        return (b.actualActivity && b.actualActivity.trim()) || (b.difference && b.difference.trim());
      }).length;
      var pct = dayBlocks.length > 0 ? Math.round((doneCount / dayBlocks.length) * 100) : 0;

      if (statsEl) {
        statsEl.textContent = doneCount + ' / ' + dayBlocks.length + ' completed';
        statsEl.className = (dayBlocks.length > 0 && doneCount === dayBlocks.length)
          ? 'pb-badge pb-badge-success tabular-nums'
          : 'pb-badge pb-badge-accent tabular-nums';
      }
      if (statTotalEl) statTotalEl.textContent = String(dayBlocks.length);
      if (statDoneEl) statDoneEl.textContent = doneCount + ' / ' + dayBlocks.length;
      if (statBarEl) statBarEl.style.width = pct + '%';
      if (statReviewedEl) statReviewedEl.textContent = reviewedCount + ' / ' + dayBlocks.length;
    }

    function renderBlocks() {
      var selectedDay = parseInt(daySelect.value, 10) || 4;
      var dayBlocks = (tb.blocks || [])
        .filter(function (b) { return b.day === selectedDay; })
        .sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });

      updateSummary(dayBlocks);

      if (dayBlocks.length === 0) {
        listEl.innerHTML = '<p class="font-body text-body-sm pb-text-muted">No time blocks added for Day ' + selectedDay + ' yet. Add blocks above or click "Load Full-Day Template".</p>';
        return;
      }

      listEl.innerHTML = dayBlocks.map(function (block) {
        var idEsc = UI.escapeHtml(block.id);
        return (
          '<div class="pb-row-card flex flex-col gap-gutter-sm">' +
            '<div class="flex flex-wrap items-center justify-between gap-gutter-sm">' +
              '<div class="flex flex-wrap items-center gap-gutter-sm min-w-0">' +
                '<input type="checkbox" data-tb-check="' + idEsc + '" class="tb-check pb-checkbox"' + (block.done ? ' checked' : '') + '>' +
                '<span class="font-mono text-mono-md pb-text-primary tabular-nums shrink-0">' + UI.escapeHtml(fmtTime(block.start)) + ' – ' + UI.escapeHtml(fmtTime(block.end)) + '</span>' +
                '<span class="font-title text-title-sm pb-text ' + (block.done ? 'line-through opacity-70' : '') + '">' + UI.escapeHtml(block.activity) + '</span>' +
                UI.badge(block.category, block.done ? 'success' : 'accent') +
              '</div>' +
              '<button type="button" data-tb-delete="' + idEsc + '" aria-label="Remove block" class="tb-delete-btn pb-btn-secondary pb-btn-sm">' +
                '<span class="material-symbols-outlined text-[16px]">delete</span>' +
              '</button>' +
            '</div>' +
            '<div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">' +
              '<label class="flex flex-col gap-gutter-xs">' +
                '<span class="font-label text-label-sm pb-text-muted">Actual activity</span>' +
                '<input type="text" data-tb-field="actualActivity" data-tb-id="' + idEsc + '" value="' + UI.escapeHtml(block.actualActivity || '') + '" class="tb-field-input pb-input pb-input-compact">' +
              '</label>' +
              '<label class="flex flex-col gap-gutter-xs">' +
                '<span class="font-label text-label-sm pb-text-muted">Difference / what changed</span>' +
                '<input type="text" data-tb-field="difference" data-tb-id="' + idEsc + '" value="' + UI.escapeHtml(block.difference || '') + '" class="tb-field-input pb-input pb-input-compact">' +
              '</label>' +
              '<label class="flex flex-col gap-gutter-xs">' +
                '<span class="font-label text-label-sm pb-text-muted">What I learned</span>' +
                '<input type="text" data-tb-field="learned" data-tb-id="' + idEsc + '" value="' + UI.escapeHtml(block.learned || '') + '" class="tb-field-input pb-input pb-input-compact">' +
              '</label>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    daySelect.addEventListener('change', function () {
      tb.selectedDay = parseInt(daySelect.value, 10) || 4;
      Store.saveState(state);
      renderBlocks();
    });

    seedBtn.addEventListener('click', function () {
      var selectedDay = parseInt(daySelect.value, 10) || 4;
      var existingForDay = (tb.blocks || []).some(function (b) { return b.day === selectedDay; });
      if (existingForDay && !window.confirm('Add the full-day template blocks to Day ' + selectedDay + '?')) {
        return;
      }
      Store.DEFAULT_TIME_BLOCKS.forEach(function (tpl, idx) {
        tb.blocks.push({
          id: 'tb-' + Date.now() + '-' + idx,
          day: selectedDay,
          start: tpl.start,
          end: tpl.end,
          activity: tpl.activity,
          category: tpl.category,
          actualActivity: '',
          difference: '',
          learned: '',
          done: false
        });
      });
      Store.addActivity(state, 'Loaded full-day time-block template for Day ' + selectedDay, 'time-block');
      Store.saveState(state);
      renderBlocks();
      UI.showToast('Full-day template added to Day ' + selectedDay + '.');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var start = root.querySelector('#tb-start').value;
      var end = root.querySelector('#tb-end').value;
      var activity = root.querySelector('#tb-activity').value.trim();
      var category = root.querySelector('#tb-category').value;
      var selectedDay = parseInt(daySelect.value, 10) || 4;

      if (!activity) return;

      tb.blocks.push({
        id: 'tb-' + Date.now(),
        day: selectedDay,
        start: start,
        end: end,
        activity: activity,
        category: category,
        actualActivity: '',
        difference: '',
        learned: '',
        done: false
      });

      root.querySelector('#tb-activity').value = '';
      Store.addActivity(state, 'Added time block on Day ' + selectedDay + ': ' + activity, 'time-block');
      Store.saveState(state);
      renderBlocks();
      UI.showToast('Time block added.');
    });

    listEl.addEventListener('change', function (e) {
      if (e.target.classList.contains('tb-check')) {
        var id = e.target.getAttribute('data-tb-check');
        var item = tb.blocks.find(function (b) { return b.id === id; });
        if (item) {
          item.done = e.target.checked;
          Store.saveState(state);
          renderBlocks();
        }
      }
    });

    listEl.addEventListener('input', function (e) {
      if (e.target.classList.contains('tb-field-input')) {
        var id = e.target.getAttribute('data-tb-id');
        var field = e.target.getAttribute('data-tb-field');
        var item = tb.blocks.find(function (b) { return b.id === id; });
        if (item && field) {
          item[field] = e.target.value;
          Store.saveState(state);
          var selectedDay = parseInt(daySelect.value, 10) || 4;
          var dayBlocks = (tb.blocks || []).filter(function (b) { return b.day === selectedDay; });
          updateSummary(dayBlocks);
        }
      }
    });

    listEl.addEventListener('click', function (e) {
      var delBtn = e.target.closest('.tb-delete-btn');
      if (delBtn) {
        var id = delBtn.getAttribute('data-tb-delete');
        tb.blocks = tb.blocks.filter(function (b) { return b.id !== id; });
        Store.saveState(state);
        renderBlocks();
      }
    });

    // ---- Copy a day's plan ----
    var copyToggle = root.querySelector('#tb-copy-toggle');
    var copyPanel = root.querySelector('#tb-copy-panel');
    var copyFrom = root.querySelector('#tb-copy-from');
    var copyTo = root.querySelector('#tb-copy-to');
    var copyMode = root.querySelector('#tb-copy-mode');
    var copyGo = root.querySelector('#tb-copy-go');
    var copyCancel = root.querySelector('#tb-copy-cancel');
    var copyNote = root.querySelector('#tb-copy-note');
    var armed = false;

    function blocksOf(day) {
      return (tb.blocks || []).filter(function (b) { return b.day === day; });
    }
    function sameBlock(a, b) {
      return String(a.start) === String(b.start) && String(a.end) === String(b.end) &&
        String(a.activity || '').trim().toLowerCase() === String(b.activity || '').trim().toLowerCase();
    }
    function setSelect(sel, value) {
      sel.value = String(value);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function disarm() {
      armed = false;
      copyGo.textContent = 'Copy plan';
      copyGo.className = 'pb-btn-primary pb-btn-sm';
    }
    function refreshCopyNote() {
      var from = parseInt(copyFrom.value, 10), to = parseInt(copyTo.value, 10);
      var src = blocksOf(from).length, dst = blocksOf(to).length;
      var msg;
      if (from === to) msg = 'Pick two different days.';
      else if (!src) msg = 'Day ' + from + ' has no blocks to copy yet.';
      else if (!dst) msg = src + ' block' + (src === 1 ? '' : 's') + ' will be copied to Day ' + to + '.';
      else if (copyMode.value === 'replace') msg = 'Day ' + to + ' has ' + dst + ' block' + (dst === 1 ? '' : 's') + '. Replacing deletes them, including any actual, difference and learned notes you wrote.';
      else msg = 'Day ' + to + ' already has ' + dst + ' block' + (dst === 1 ? '' : 's') + '. Only blocks that are not already there will be added.';
      copyNote.textContent = msg;
      copyNote.className = 'font-body text-body-sm ' + ((copyMode.value === 'replace' && dst && src && from !== to) ? 'pb-text-warning' : 'pb-text-muted');
    }
    function openCopy(open) {
      copyPanel.hidden = !open;
      copyToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var cur = parseInt(daySelect.value, 10) || 4;
        setSelect(copyFrom, cur);
        setSelect(copyTo, cur < 7 ? cur + 1 : cur - 1);
        disarm();
        refreshCopyNote();
      }
    }
    copyToggle.addEventListener('click', function () { openCopy(copyPanel.hidden); });
    copyCancel.addEventListener('click', function () { openCopy(false); });
    [copyFrom, copyTo, copyMode].forEach(function (el) {
      el.addEventListener('change', function () { disarm(); refreshCopyNote(); });
    });

    copyGo.addEventListener('click', function () {
      var from = parseInt(copyFrom.value, 10), to = parseInt(copyTo.value, 10);
      var src = blocksOf(from).slice().sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
      if (from === to) { refreshCopyNote(); return; }
      if (!src.length) { UI.showToast('Day ' + from + ' has no blocks to copy.'); return; }
      var replace = copyMode.value === 'replace';
      var existing = blocksOf(to);
      if (replace && existing.length && !armed) {
        armed = true;
        copyGo.textContent = 'Yes, replace ' + existing.length + ' block' + (existing.length === 1 ? '' : 's');
        copyGo.className = 'pb-btn-primary pb-btn-sm';
        copyNote.textContent = 'This cannot be undone. Press the button again to delete Day ' + to + '\'s ' + existing.length + ' block' + (existing.length === 1 ? '' : 's') + ' and copy Day ' + from + '\'s plan.';
        copyNote.className = 'font-body text-body-sm pb-text-warning';
        return;
      }
      if (replace) {
        tb.blocks = tb.blocks.filter(function (b) { return b.day !== to; });
        existing = [];
      }
      var added = 0, skipped = 0;
      src.forEach(function (b, i) {
        if (!replace && existing.some(function (x) { return sameBlock(x, b); })) { skipped += 1; return; }
        tb.blocks.push({
          id: 'tb-' + Date.now() + '-c' + i,
          day: to,
          start: b.start,
          end: b.end,
          activity: b.activity,
          category: b.category,
          actualActivity: '',
          difference: '',
          learned: '',
          done: false
        });
        added += 1;
      });
      disarm();
      if (!added) {
        refreshCopyNote();
        UI.showToast('Nothing new to copy. Day ' + to + ' already has these blocks.');
        return;
      }
      Store.addActivity(state, 'Copied ' + added + ' time block' + (added === 1 ? '' : 's') + ' from Day ' + from + ' to Day ' + to, 'time-block');
      tb.selectedDay = to;
      daySelect.value = String(to);
      daySelect.dispatchEvent(new Event('change', { bubbles: true }));
      Store.saveState(state);
      renderBlocks();
      openCopy(false);
      UI.showToast('Copied ' + added + ' block' + (added === 1 ? '' : 's') + ' from Day ' + from + ' to Day ' + to + (skipped ? ' (' + skipped + ' already there)' : '') + '.');
    });

    renderBlocks();
  }

  Router.register('time-blocking', {
    title: 'Time Blocking',
    render: render,
    mount: mount
  });
})();
