/*
 * Playbook modern layer: ambient glow, cursor spotlight, command palette, day celebration.
 * Decoration and navigation only. Never writes saved data. See AGENTS.md section 18.
 */
(function (global) {
  'use strict';
  var doc = global.document;
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bootAt = Date.now();
  var isMac = /Mac|iPhone|iPad/.test(global.navigator.platform || '');
  var KEY_LABEL = isMac ? '⌘K' : 'Ctrl K';

  /* ---------- Ambient glow ---------- */
  function aurora() {
    if (doc.getElementById('pb-aurora')) return;
    var el = doc.createElement('div');
    el.id = 'pb-aurora';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><i></i><i></i>';
    doc.body.insertBefore(el, doc.body.firstChild);
  }

  /* ---------- Cursor spotlight ---------- */
  var SPOT_SEL = '.pb-card, .pb-widget, .pb-col-card, .pb-fold, .pb-hero, .pb-focus-card';
  function spotlight() {
    if (reduce) return;
    var pending = null, ticking = false;
    doc.addEventListener('pointermove', function (e) {
      pending = e;
      if (ticking) return;
      ticking = true;
      global.requestAnimationFrame(function () {
        ticking = false;
        var t = pending && pending.target && pending.target.closest ? pending.target.closest(SPOT_SEL) : null;
        if (!t) return;
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (pending.clientX - r.left) + 'px');
        t.style.setProperty('--my', (pending.clientY - r.top) + 'px');
      });
    }, { passive: true });
  }

  /* ---------- Command palette ---------- */
  var COMMANDS = [
    { g: 'Go to', label: 'Today', icon: 'today', hue: '#38bdf8', hash: '#/today', words: 'home daily log dashboard' },
    { g: 'Go to', label: 'Habit cut', icon: 'self_improvement', hue: '#a78bfa', hash: '#/habit-tracker', words: 'pressure plan slips' },
    { g: 'Go to', label: 'Time blocking', icon: 'calendar_view_day', hue: '#a78bfa', hash: '#/time-blocking', words: 'schedule planned actual timeline' },
    { g: 'Go to', label: 'Step-back routine', icon: 'self_improvement', hue: '#a78bfa', hash: '#/step-back', words: 'pressure pause triggers' },
    { g: 'Go to', label: 'Team Insight', icon: 'forum', hue: '#4ade80', hash: '#/team-insight', words: 'week tasks conversation teammate' },
    { g: 'Go to', label: 'Workspace Reset', icon: 'desk', hue: '#4ade80', hash: '#/workspace-reset', words: 'week tasks security photos' },
    { g: 'Go to', label: 'Weekly Reflection', icon: 'quiz', hue: '#4ade80', hash: '#/weekly-reflection', words: 'week tasks questions' },
    { g: 'Go to', label: 'Submission checklist', icon: 'task_alt', hue: '#f472b6', hash: '#/submission-checklist', words: 'criteria complete' },
    { g: 'Go to', label: 'Report details', icon: 'edit_note', hue: '#f472b6', hash: '#/submission-details', words: 'submission name starter' },
    { g: 'Go to', label: 'Final video', icon: 'videocam', hue: '#f472b6', hash: '#/submission-video', words: 'submission recording' },
    { g: 'Go to', label: 'Export and download', icon: 'download', hue: '#f472b6', hash: '#/submission-export', words: 'submission pdf zip files' },
    { g: 'Go to', label: 'My pillars', icon: 'view_column', hue: '#fbbf24', hash: '#/my-pillars', words: 'setup name' },
    { g: 'Go to', label: 'Settings and backup', icon: 'settings', hue: '#fbbf24', hash: '#/settings', words: 'setup restore reset data' },
    { g: 'Actions', label: 'Copy a day\'s plan', icon: 'content_copy', hue: '#38bdf8', hash: '#/time-blocking', click: '#tb-copy-toggle', words: 'time blocks duplicate' },
    { g: 'Actions', label: 'Start 3-minute pause', icon: 'timer', hue: '#38bdf8', hash: '#/step-back', click: '#pressure-timer-btn', words: 'pressure step back timer' },
    { g: 'Actions', label: 'Download JSON backup', icon: 'download', hue: '#38bdf8', hash: '#/settings', click: '#export-json-btn', words: 'export data save' },
    { g: 'Actions', label: 'Open today\'s daily log', icon: 'checklist', hue: '#38bdf8', hash: '#/today', scroll: 'section[aria-label="Daily log"]', words: 'pillars tasks notes' }
  ];

  var cmd = { el: null, input: null, list: null, items: [], idx: 0, lastFocus: null };

  function score(c, q) {
    var hay = (c.label + ' ' + c.g + ' ' + (c.words || '')).toLowerCase();
    var parts = q.toLowerCase().split(/\s+/).filter(Boolean);
    var s = 0;
    for (var i = 0; i < parts.length; i++) {
      var at = hay.indexOf(parts[i]);
      if (at === -1) return -1;
      s += at === 0 || hay.charAt(at - 1) === ' ' ? 2 : 1;
      if (c.label.toLowerCase().indexOf(parts[i]) === 0) s += 2;
    }
    return s;
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; });
  }

  function renderList() {
    var q = cmd.input.value.trim();
    var found = COMMANDS.map(function (c) { return { c: c, s: q ? score(c, q) : 0 }; })
      .filter(function (x) { return x.s >= 0; });
    if (q) found.sort(function (a, b) { return b.s - a.s; });
    cmd.items = found.map(function (x) { return x.c; });
    if (cmd.idx >= cmd.items.length) cmd.idx = Math.max(0, cmd.items.length - 1);
    if (!cmd.items.length) {
      cmd.list.innerHTML = '<div class="pb-cmdk-empty">No match. Try “time”, “backup” or “reflection”.</div>';
      return;
    }
    var html = '', lastG = '';
    cmd.items.forEach(function (c, i) {
      if (c.g !== lastG) { html += '<div class="pb-cmdk-group">' + esc(c.g) + '</div>'; lastG = c.g; }
      html += '<div class="pb-cmdk-item' + (i === cmd.idx ? ' is-active' : '') + '" role="option" data-i="' + i + '" aria-selected="' + (i === cmd.idx ? 'true' : 'false') + '">' +
        '<span class="pb-cmdk-ico"><span class="material-symbols-outlined" style="color:' + c.hue + '" aria-hidden="true">' + esc(c.icon) + '</span></span>' +
        '<span>' + esc(c.label) + '</span><span class="pb-cmdk-hint">' + (c.click || c.scroll ? 'Action' : 'Page') + '</span></div>';
    });
    cmd.list.innerHTML = html;
    var act = cmd.list.querySelector('.is-active');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
  }

  function whenReady(selector, fn, tries) {
    var n = tries || 0;
    var el = doc.querySelector(selector);
    if (el) { fn(el); return; }
    if (n < 30) setTimeout(function () { whenReady(selector, fn, n + 1); }, 80);
  }

  function run(c) {
    closePalette();
    var go = function () {
      if (c.click) whenReady(c.click, function (el) { el.click(); });
      if (c.scroll) whenReady(c.scroll, function (el) { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    };
    if (global.location.hash === c.hash) { go(); return; }
    global.location.hash = c.hash;
    setTimeout(go, 120);
  }

  function openPalette() {
    if (!cmd.el) buildPalette();
    cmd.lastFocus = doc.activeElement;
    cmd.el.hidden = false;
    cmd.input.value = '';
    cmd.idx = 0;
    renderList();
    cmd.input.focus();
  }

  function closePalette() {
    if (!cmd.el || cmd.el.hidden) return;
    cmd.el.hidden = true;
    if (cmd.lastFocus && cmd.lastFocus.focus) cmd.lastFocus.focus();
  }

  function buildPalette() {
    var el = doc.createElement('div');
    el.id = 'pb-cmdk';
    el.hidden = true;
    el.innerHTML =
      '<div class="pb-cmdk-panel" role="dialog" aria-modal="true" aria-label="Search and jump">' +
        '<div class="pb-cmdk-input-row"><span class="material-symbols-outlined" aria-hidden="true">search</span>' +
          '<input id="pb-cmdk-input" type="text" autocomplete="off" spellcheck="false" placeholder="Jump to a page or run an action" aria-label="Search pages and actions">' +
          '<span class="pb-kbd">Esc</span></div>' +
        '<div class="pb-cmdk-list" role="listbox" aria-label="Results"></div>' +
        '<div class="pb-cmdk-foot"><span><span class="pb-kbd">↑</span> <span class="pb-kbd">↓</span> move</span><span><span class="pb-kbd">Enter</span> open</span><span><span class="pb-kbd">' + KEY_LABEL + '</span> toggle</span></div>' +
      '</div>';
    doc.body.appendChild(el);
    cmd.el = el;
    cmd.input = el.querySelector('#pb-cmdk-input');
    cmd.list = el.querySelector('.pb-cmdk-list');
    el.addEventListener('mousedown', function (e) { if (e.target === el) closePalette(); });
    cmd.input.addEventListener('input', function () { cmd.idx = 0; renderList(); });
    cmd.list.addEventListener('mousemove', function (e) {
      var it = e.target.closest('.pb-cmdk-item');
      if (it) {
        var i = parseInt(it.getAttribute('data-i'), 10);
        if (i !== cmd.idx) { cmd.idx = i; cmd.list.querySelectorAll('.pb-cmdk-item').forEach(function (n) { var on = n === it; n.classList.toggle('is-active', on); n.setAttribute('aria-selected', on ? 'true' : 'false'); }); }
      }
    });
    cmd.list.addEventListener('click', function (e) {
      var it = e.target.closest('.pb-cmdk-item');
      if (it) run(cmd.items[parseInt(it.getAttribute('data-i'), 10)]);
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (cmd.items.length) { cmd.idx = (cmd.idx + 1) % cmd.items.length; renderList(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (cmd.items.length) { cmd.idx = (cmd.idx - 1 + cmd.items.length) % cmd.items.length; renderList(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (cmd.items[cmd.idx]) run(cmd.items[cmd.idx]); }
      else if (e.key === 'Tab') { e.preventDefault(); cmd.input.focus(); }
    });
  }

  function paletteKeys() {
    doc.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        if (cmd.el && !cmd.el.hidden) closePalette(); else openPalette();
      }
    });
    doc.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('#pb-cmdk-open') : null;
      if (b) openPalette();
    });
    // Show the right key label on the sidebar button.
    function labelBtn() { doc.querySelectorAll('#pb-cmdk-open .pb-kbd').forEach(function (k) { k.textContent = KEY_LABEL; }); }
    labelBtn();
    setTimeout(labelBtn, 400);
  }

  /* ---------- Day celebration ---------- */
  function dayFull(state) {
    var d = state.currentDay;
    if (!(d >= 1 && d <= 7)) return false;
    var active = (state.pillars || []).filter(function (p) { return p.active; });
    if (!active.length) return false;
    var log = (state.dailyLogs && state.dailyLogs[d]) || { completedPillars: [] };
    return active.every(function (p) { return (log.completedPillars || []).indexOf(p.id) !== -1; });
  }

  function celebrate() {
    var Store = global.PlaybookStore;
    if (!Store) return;
    var prev = false;
    var prevDay = -1;
    try { var s0 = Store.loadState(); prev = dayFull(s0); prevDay = s0.currentDay; } catch (e) { /* ignore */ }
    doc.addEventListener('playbook:saved', function () {
      var st;
      try { st = Store.loadState(); } catch (e) { return; }
      var now = dayFull(st);
      if (st.currentDay !== prevDay) { prevDay = st.currentDay; prev = now; return; }
      if (now && !prev && Date.now() - bootAt > 2500) {
        if (global.PlaybookMotion && global.PlaybookMotion.confetti) global.PlaybookMotion.confetti(global.innerWidth / 2, global.innerHeight * 0.35);
        if (global.PlaybookUI && global.PlaybookUI.showToast) global.PlaybookUI.showToast('Day ' + st.currentDay + ' complete. All pillars are checked.');
      }
      prev = now;
    });
  }

  function boot() {
    aurora();
    paletteKeys();
    if (!reduce) { spotlight(); celebrate(); }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
