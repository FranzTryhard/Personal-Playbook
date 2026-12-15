/**
 * Playbook Calendar.
 * Replaces the browser's built-in date picker with a popover that shows the 9 course
 * days (Dec 11-19) as tiles with progress dots from the real daily log, plus a month grid
 * for any other date. The real <input type="date"> stays in the page (hidden) and keeps
 * its "YYYY-MM-DD" value, so saved data and exports are unchanged. Opt out with data-native.
 */
(function (global) {
  'use strict';

  var YEAR = 2026;
  var COURSE_START = 11; // Dec 11 is Day 0
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  var WEEKDAYS_LONG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var openCal = null;
  var pending = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function parse(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
  }
  function todayParts() {
    var t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  }
  function weekday(y, m, d) { return new Date(y, m, d).getDay(); }
  function daysIn(y, m) { return new Date(y, m + 1, 0).getDate(); }

  function courseDayOf(p) {
    if (!p || p.y !== YEAR || p.m !== 11) return -1;
    var n = p.d - COURSE_START;
    return n >= 0 && n <= 8 ? n : -1;
  }

  function nice(v) {
    var p = parse(v);
    if (!p) return '';
    var c = courseDayOf(p);
    return WEEKDAYS_LONG[weekday(p.y, p.m, p.d)] + ', ' + MONTHS[p.m].slice(0, 3) + ' ' + p.d + (c >= 0 ? ' · Day ' + c : '');
  }

  // Progress for a course day, read from the saved daily log. Day 0 and Day 8 have no pillar log.
  function dayStatus(state, day) {
    if (!state || day < 1 || day > 7) return 'none';
    var active = (state.pillars || []).filter(function (p) { return p.active; });
    var log = (state.dailyLogs || {})[day];
    if (!log || !active.length) return 'none';
    var n = active.filter(function (p) { return (log.completedPillars || []).indexOf(p.id) !== -1; }).length;
    return n === active.length ? 'full' : (n > 0 ? 'partial' : 'none');
  }

  function buildCalendar(input) {
    var wrap = document.createElement('div');
    wrap.className = 'pb-date' + (input.classList.contains('pb-input-compact') ? ' pb-date-compact' : '');
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'pb-date-trigger';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    var label = input.id ? document.querySelector('label[for="' + input.id + '"]') : null;
    var al = input.getAttribute('aria-label') || (label && label.textContent.trim());
    if (al) trigger.setAttribute('aria-label', al);
    trigger.innerHTML = '<span class="material-symbols-outlined pb-date-ico" aria-hidden="true">calendar_month</span><span class="pb-date-label"></span>';
    wrap.appendChild(trigger);
    var labelEl = trigger.querySelector('.pb-date-label');

    function sync() {
      var t = nice(input.value);
      var next = t || 'Pick a date';
      if (labelEl.textContent !== next) labelEl.textContent = next;
      trigger.classList.toggle('is-empty', !t);
      trigger.disabled = input.disabled;
    }
    sync();
    input.addEventListener('change', sync);
    trigger.addEventListener('mouseenter', sync);

    var panel = null;
    var view = null; // {y, m}
    var focusIso = '';

    function commit(v) {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    }

    function position() {
      var r = trigger.getBoundingClientRect();
      var w = panel.offsetWidth, h = panel.offsetHeight;
      var left = Math.min(Math.max(8, r.left), global.innerWidth - w - 8);
      var top = r.bottom + 6;
      if (top + h > global.innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
      panel.style.left = left + 'px';
      panel.style.top = top + 'px';
    }

    function paint(keepFocus) {
      var state = global.PlaybookStore && global.PlaybookStore.loadState ? global.PlaybookStore.loadState() : null;
      var cur = parse(input.value);
      var today = todayParts();
      var schedule = (global.PlaybookStore && global.PlaybookStore.DAY_SCHEDULE) || [];

      var strip = '';
      for (var d = 0; d <= 8; d++) {
        var dd = COURSE_START + d;
        var isSel = cur && cur.y === YEAR && cur.m === 11 && cur.d === dd;
        var st = dayStatus(state, d);
        var isToday = today.y === YEAR && today.m === 11 && today.d === dd;
        var info = schedule[d] || {};
        strip +=
          '<button type="button" class="pb-date-tile' + (isSel ? ' is-selected' : '') + (isToday ? ' is-today' : '') + '" data-iso="' + iso(YEAR, 11, dd) + '"' +
          ' title="' + (info.milestone ? String(info.milestone).replace(/"/g, '&quot;') : '') + '">' +
            '<span class="pb-date-tile-wd">' + WEEKDAYS[weekday(YEAR, 11, dd)] + '</span>' +
            '<span class="pb-date-tile-num">' + dd + '</span>' +
            '<span class="pb-date-tile-day">Day ' + d + '</span>' +
            '<span class="pb-date-dot is-' + st + '" aria-hidden="true"></span>' +
          '</button>';
      }

      var first = weekday(view.y, view.m, 1);
      var total = daysIn(view.y, view.m);
      var cells = '';
      for (var i = 0; i < first; i++) cells += '<span class="pb-date-blank"></span>';
      for (var n = 1; n <= total; n++) {
        var v = iso(view.y, view.m, n);
        var inCourse = courseDayOf({ y: view.y, m: view.m, d: n }) >= 0;
        var sel = cur && cur.y === view.y && cur.m === view.m && cur.d === n;
        var tod = today.y === view.y && today.m === view.m && today.d === n;
        cells += '<button type="button" tabindex="' + (v === focusIso ? '0' : '-1') + '" class="pb-date-cell' + (sel ? ' is-selected' : '') + (tod ? ' is-today' : '') + (inCourse ? ' is-course' : '') + '" data-iso="' + v + '" aria-label="' + MONTHS[view.m] + ' ' + n + ', ' + view.y + '"' + (sel ? ' aria-pressed="true"' : '') + '>' + n + '</button>';
      }

      var html =
        '<div class="pb-date-head">' +
          '<span class="pb-date-eyebrow">Course week</span>' +
          '<span class="pb-date-sub">Dec 11 – 19</span>' +
        '</div>' +
        '<div class="pb-date-strip">' + strip + '</div>' +
        '<div class="pb-date-legend"><span><i class="pb-date-dot is-full"></i>All pillars</span><span><i class="pb-date-dot is-partial"></i>Some</span><span><i class="pb-date-dot is-none"></i>None logged</span></div>' +
        '<div class="pb-date-month">' +
          '<button type="button" class="pb-date-nav" data-nav="-1" aria-label="Previous month"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>' +
          '<span class="pb-date-month-name">' + MONTHS[view.m] + ' ' + view.y + '</span>' +
          '<button type="button" class="pb-date-nav" data-nav="1" aria-label="Next month"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>' +
        '</div>' +
        '<div class="pb-date-grid" role="grid">' +
          WEEKDAYS.map(function (w) { return '<span class="pb-date-wd">' + w + '</span>'; }).join('') +
          cells +
        '</div>' +
        '<div class="pb-date-foot">' +
          '<button type="button" class="pb-link" data-act="today">Today</button>' +
          '<button type="button" class="pb-link" data-act="clear">Clear</button>' +
        '</div>';

      // Month changes slide the grid; everything else repaints in place.
      panel.innerHTML = html;
      if (keepFocus) {
        var f = panel.querySelector('.pb-date-cell[data-iso="' + focusIso + '"]');
        if (f) f.focus();
      }
    }

    function close(returnFocus) {
      if (!panel) return;
      var p = panel;
      panel = null;
      openCal = null;
      trigger.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', onDoc, true);
      document.removeEventListener('keydown', onKey, true);
      global.removeEventListener('resize', onResize);
      global.removeEventListener('scroll', onResize, true);
      p.classList.remove('is-open');
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 160);
      if (returnFocus) trigger.focus();
    }

    function onDoc(e) {
      if (panel && !panel.contains(e.target) && !trigger.contains(e.target)) close(false);
    }
    function onResize(e) {
      if (!panel) return;
      if (e && e.type === 'scroll' && panel.contains(e.target)) return;
      position();
    }

    function shiftFocus(days) {
      var p = parse(focusIso) || { y: view.y, m: view.m, d: 1 };
      var dt = new Date(p.y, p.m, p.d + days);
      focusIso = iso(dt.getFullYear(), dt.getMonth(), dt.getDate());
      view = { y: dt.getFullYear(), m: dt.getMonth() };
      paint(true);
    }

    function onKey(e) {
      if (!panel) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      var onCell = document.activeElement && document.activeElement.classList.contains('pb-date-cell');
      if (!onCell) return;
      var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (map[e.key] !== undefined) { e.preventDefault(); shiftFocus(map[e.key]); }
      else if (e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault();
        var p = parse(focusIso);
        var dt = new Date(p.y, p.m + (e.key === 'PageDown' ? 1 : -1), 1);
        focusIso = iso(dt.getFullYear(), dt.getMonth(), 1);
        view = { y: dt.getFullYear(), m: dt.getMonth() };
        paint(true);
      }
    }

    function open() {
      if (openCal) openCal.close(false);
      var cur = parse(input.value);
      var base = cur || (courseDayOf(todayParts()) >= 0 ? todayParts() : { y: YEAR, m: 11, d: COURSE_START });
      view = { y: base.y, m: base.m };
      focusIso = iso(base.y, base.m, base.d);
      panel = document.createElement('div');
      panel.className = 'pb-date-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Choose a date');
      document.body.appendChild(panel);
      paint(false);
      position();
      trigger.setAttribute('aria-expanded', 'true');
      global.requestAnimationFrame(function () { if (panel) panel.classList.add('is-open'); });
      document.addEventListener('mousedown', onDoc, true);
      document.addEventListener('keydown', onKey, true);
      global.addEventListener('resize', onResize);
      global.addEventListener('scroll', onResize, true);
      openCal = { close: close };

      panel.addEventListener('click', function (e) {
        var pick = e.target.closest('[data-iso]');
        if (pick) { commit(pick.getAttribute('data-iso')); close(true); return; }
        var nav = e.target.closest('[data-nav]');
        if (nav) {
          var dt = new Date(view.y, view.m + Number(nav.getAttribute('data-nav')), 1);
          view = { y: dt.getFullYear(), m: dt.getMonth() };
          focusIso = iso(view.y, view.m, 1);
          paint(false);
          position();
          return;
        }
        var act = e.target.closest('[data-act]');
        if (act) {
          if (act.getAttribute('data-act') === 'today') { var t = todayParts(); commit(iso(t.y, t.m, t.d)); }
          else commit('');
          close(true);
        }
      });
    }

    trigger.addEventListener('click', function () {
      if (panel) close(false); else open();
    });
    trigger.addEventListener('keydown', function (e) {
      if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && !panel) { e.preventDefault(); open(); }
    });

    input.classList.add('pb-native-hidden');
    input.setAttribute('tabindex', '-1');
    input.setAttribute('aria-hidden', 'true');
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
  }

  function enhance() {
    pending = false;
    Array.prototype.forEach.call(document.querySelectorAll('#view-root input[type="date"]:not([data-pb-enhanced]):not([data-native])'), function (el) {
      el.setAttribute('data-pb-enhanced', '1');
      try { buildCalendar(el); } catch (e) { /* keep the native input if anything goes wrong */ }
    });
  }

  function soon() {
    if (pending) return;
    pending = true;
    global.requestAnimationFrame(enhance);
  }

  document.addEventListener('DOMContentLoaded', function () {
    enhance();
    new MutationObserver(soon).observe(document.getElementById('view-root') || document.body, { childList: true, subtree: true });
  });

  global.PlaybookCalendar = { enhance: enhance };
})(window);
