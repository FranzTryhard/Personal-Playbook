/**
 * Completion marks. Shows a green check on a menu item or tab once every
 * submission criterion that belongs to that area is complete. Read-only: it
 * only reads the 21-point result and never changes saved data.
 */
(function (global) {
  'use strict';

  var timer = null;

  // Icon color by meaning. Unlisted icons stay the default blue.
  var ICON_TONES = {
    today: 'blue', menu_book: 'blue', view_column: 'blue', dashboard: 'blue', book: 'blue',
    self_improvement: 'violet', donut_large: 'violet', edit_note: 'violet', psychology: 'violet', auto_awesome: 'violet',
    task_alt: 'teal', checklist: 'teal', calendar_view_day: 'teal', event_note: 'teal', schedule: 'teal',
    inventory_2: 'amber', local_fire_department: 'amber', desk: 'amber', celebration: 'amber', warning: 'amber', light_mode: 'amber', dark_mode: 'amber',
    forum: 'rose', trending_down: 'rose', videocam: 'rose', picture_as_pdf: 'rose', favorite: 'rose',
    fact_check: 'green', check_circle: 'green', verified: 'green', photo_camera: 'green', image: 'green',
    settings: 'sky', flag: 'sky', history: 'sky', inbox: 'sky', analytics: 'sky', folder_zip: 'sky', download: 'sky'
  };
  var SKIP = /pb-text-(success|warning|error)|pb-nextup-icon/;
  var tintPending = false;

  function tintIcons() {
    tintPending = false;
    Array.prototype.forEach.call(document.querySelectorAll('.material-symbols-outlined'), function (el) {
      if (el.closest('.pb-btn-primary, .pb-btn-danger')) return;
      if (SKIP.test(el.className)) return;
      var tone = ICON_TONES[(el.textContent || '').trim()] || 'blue';
      if (el.getAttribute('data-tone') !== tone) el.setAttribute('data-tone', tone);
    });
  }

  function tintSoon() {
    if (tintPending) return;
    tintPending = true;
    global.requestAnimationFrame(tintIcons);
  }

  document.addEventListener('DOMContentLoaded', function () {
    tintIcons();
    new MutationObserver(tintSoon).observe(document.body, { childList: true, subtree: true });
  });

  function evaluate() {
    var Sub = global.PlaybookSubmission;
    if (!Sub || !Sub.evaluate || !global.PlaybookStore) return null;
    return Sub.evaluate(global.PlaybookStore.loadState(), Sub.photos ? Sub.photos.getMeta() : {});
  }

  function routeOf(href) { return String(href || '').replace(/^#\/?/, ''); }

  function setMark(el, done, total, doneCount, kind) {
    var mark = el.querySelector(':scope > .pb-' + kind + '-mark');
    if (done) {
      if (!mark) {
        mark = document.createElement('span');
        mark.className = 'material-symbols-outlined pb-' + kind + '-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = 'check_circle';
        el.appendChild(mark);
      }
      el.setAttribute('title', 'Complete (' + doneCount + ' of ' + total + ')');
    } else {
      if (mark) mark.remove();
      if (total > 0) el.setAttribute('title', doneCount + ' of ' + total + ' complete'); else el.removeAttribute('title');
    }
  }

  function refresh() {
    var result = evaluate();
    if (!result) return;
    var cnt = document.getElementById('side-progress-count');
    var bar = document.getElementById('side-progress-bar');
    if (cnt) cnt.textContent = result.complete + ' / ' + result.total;
    if (bar) bar.style.width = result.pct + '%';
    var nextEl = document.getElementById('side-next');
    if (nextEl) {
      var firstOpen = result.items.filter(function (it) { return it.status !== 'complete'; })[0];
      var t = firstOpen ? firstOpen.label : 'All criteria complete';
      if (nextEl.textContent !== t) nextEl.textContent = t;
    }
    var openBadge = document.getElementById('side-open-count');
    if (openBadge) {
      var open = result.total - result.complete;
      openBadge.hidden = open <= 0;
      if (openBadge.textContent !== String(open)) openBadge.textContent = String(open);
    }
    var nameEl = document.getElementById('side-name');
    if (nameEl) {
      var st = global.PlaybookStore.loadState();
      var nm = ((st.finalSubmission && st.finalSubmission.reportDetails && st.finalSubmission.reportDetails.studentName) || '').trim();
      var label = nm || 'Add your name';
      if (nameEl.textContent !== label) nameEl.textContent = label;
      var av = document.getElementById('side-avatar');
      var initials = nm ? nm.split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') : 'PB';
      if (av && av.textContent !== initials) av.textContent = initials;
    }
    var Router = global.PlaybookRouter;
    var byRoute = {};
    var byNav = {};
    result.items.forEach(function (it) {
      var route = routeOf(it.href);
      var page = Router.get(route);
      var nav = (page && page.nav) || route;
      [[byRoute, route], [byNav, nav]].forEach(function (pair) {
        var b = pair[0][pair[1]] = pair[0][pair[1]] || { total: 0, done: 0 };
        b.total += 1;
        if (it.status === 'complete') b.done += 1;
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#app-sidebar a[data-nav-id]'), function (a) {
      var id = a.getAttribute('data-nav-id');
      var b = id === 'submission-center'
        ? { total: result.total, done: result.complete }
        : byNav[id];
      if (!b) { setMark(a, false, 0, 0, 'nav'); return; }
      setMark(a, b.total > 0 && b.done === b.total, b.total, b.done, 'nav');
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-comp-route]'), function (tab) {
      var b = byRoute[tab.getAttribute('data-comp-route')];
      if (!b) { setMark(tab, false, 0, 0, 'tab'); return; }
      setMark(tab, b.total > 0 && b.done === b.total, b.total, b.done, 'tab');
    });
  }

  function refreshSoon() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(refresh, 300);
  }

  global.PlaybookPolish = { refresh: refresh, refreshSoon: refreshSoon, tintIcons: tintIcons };
})(window);
