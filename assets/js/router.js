/**
 * Personal Playbook Client-Side Hash Router
 * Switches views synchronously inside the persistent shell with zero page reload flicker.
 */
(function (global) {
  'use strict';

  var pages = {};
  var activePageId = null;
  var started = false;

  function register(id, definition) {
    pages[id] = definition;
  }

  function get(id) {
    return pages[id] || null;
  }

  function parseRoute() {
    var raw = (global.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (!raw || !pages[raw]) {
      return 'today';
    }
    return raw;
  }

  function navigate(id) {
    var targetHash = '#/' + id;
    if (global.location.hash === targetHash) {
      renderCurrent();
    } else {
      global.location.hash = targetHash;
    }
  }

  function renderCurrent() {
    var routeId = parseRoute();
    var page = pages[routeId];
    var viewRoot = document.getElementById('view-root');
    if (!page || !viewRoot) return;

    if (activePageId && pages[activePageId] && typeof pages[activePageId].unmount === 'function') {
      try {
        pages[activePageId].unmount();
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    activePageId = routeId;
    document.title = page.title + ' — Personal Playbook';

    if (global.PlaybookUI) {
      global.PlaybookUI.setActiveNav(page.nav || routeId);
      global.PlaybookUI.closeDrawer();
      global.PlaybookUI.hideToast();
    }

    var state = global.PlaybookStore.loadState();
    viewRoot.classList.remove('view-enter');
    viewRoot.innerHTML = page.render(state);
    // Re-trigger subtle fade cleanly
    void viewRoot.offsetWidth;
    viewRoot.classList.add('view-enter');

    if (typeof page.mount === 'function') {
      page.mount(viewRoot, state);
    }

    if (global.PlaybookUI && global.PlaybookUI.markRendered) global.PlaybookUI.markRendered();
    if (global.PlaybookPolish) global.PlaybookPolish.refresh();

    if (global.scrollY > 0) {
      global.scrollTo(0, 0);
    }
  }

  function start() {
    if (started) return;
    started = true;

    var initialRoute = parseRoute();
    if (global.PlaybookUI) {
      global.PlaybookUI.renderShell(initialRoute);
    }

    if (!global.location.hash) {
      global.history.replaceState(null, '', '#/today');
    }

    global.addEventListener('hashchange', renderCurrent);
    renderCurrent();
  }

  global.PlaybookRouter = {
    register: register,
    get: get,
    navigate: navigate,
    parseRoute: parseRoute,
    renderCurrent: renderCurrent,
    start: start
  };
})(window);
