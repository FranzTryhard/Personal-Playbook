/**
 * Completion marks. Shows a green check on a menu item or tab once every
 * submission criterion that belongs to that area is complete. Read-only: it
 * only reads the 21-point result and never changes saved data.
 */
(function (global) {
  'use strict';

  var timer = null;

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

  global.PlaybookPolish = { refresh: refresh, refreshSoon: refreshSoon };
})(window);
