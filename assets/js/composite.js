/**
 * Composite pages.
 * A composite page hosts several existing page modules inside one route, either as
 * tabs (one visible at a time) or stacked (all visible). The original page modules are
 * not changed: this file captures them from the router and mounts them into panels.
 * Old routes keep working as aliases that open the matching tab.
 */
(function (global) {
  'use strict';

  var Router = global.PlaybookRouter;
  var UI = global.PlaybookUI;

  function define(cfg) {
    var parts = cfg.parts.map(function (p) {
      var original = Router.get(p.route);
      if (!original) throw new Error('Composite "' + cfg.id + '": missing page "' + p.route + '"');
      return { route: p.route, hash: p.hash || p.route, label: p.label, hint: p.hint || '', def: original };
    });

    var activeIdx = 0;
    var mounted = []; // [{part, el}]

    function renderPart(part, state) {
      UI.setEmbed(true);
      try {
        return part.def.render(state);
      } finally {
        UI.setEmbed(false);
      }
    }

    function mountPart(part, el, state) {
      if (typeof part.def.mount !== 'function') return;
      UI.setEmbed(true);
      try {
        part.def.mount(el, state);
      } finally {
        UI.setEmbed(false);
      }
    }

    function unmountAll() {
      mounted.forEach(function (m) {
        if (typeof m.part.def.unmount === 'function') {
          try { m.part.def.unmount(); } catch (e) { /* ignore cleanup errors */ }
        }
      });
      mounted = [];
    }

    function render(state) {
      var head = UI.pageHeader({ eyebrow: cfg.eyebrow, title: cfg.title, subtitle: cfg.subtitle, actionsHtml: typeof cfg.actions === 'function' ? cfg.actions(state) : '' });
      if (cfg.layout === 'stack') {
        // bare: no section labels and tighter spacing (used by Today).
        return head + '<div class="pb-stack' + (cfg.bare ? ' pb-stack-bare' : '') + '">' + parts.map(function (p, i) {
          return '<section class="pb-stack-part" aria-label="' + UI.escapeHtml(p.label) + '">' +
            (cfg.bare ? '' : '<h2 class="pb-stack-label">' + UI.escapeHtml(p.label) + '</h2>') +
            '<div class="pb-embed" data-comp-part="' + i + '"></div></section>';
        }).join('') + '</div>';
      }
      var tabs = parts.map(function (p, i) {
        return '<button type="button" role="tab" class="pb-tab" id="comp-tab-' + i + '" data-comp-tab="' + i + '" data-comp-route="' + UI.escapeHtml(p.route) + '"' +
          ' aria-selected="' + (i === activeIdx ? 'true' : 'false') + '">' + UI.escapeHtml(p.label) +
          (p.hint ? '<span class="pb-tab-hint">' + UI.escapeHtml(p.hint) + '</span>' : '') + '</button>';
      }).join('');
      return head +
        '<div class="pb-tabs" role="tablist" aria-label="' + UI.escapeHtml(cfg.title) + '">' + tabs + '</div>' +
        '<div id="comp-panel" role="tabpanel" class="pb-embed pb-tab-panel"></div>';
    }

    function showTab(root, idx, state) {
      unmountAll();
      activeIdx = idx;
      var panel = root.querySelector('#comp-panel');
      var part = parts[idx];
      panel.setAttribute('aria-labelledby', 'comp-tab-' + idx);
      panel.innerHTML = renderPart(part, state);
      mounted.push({ part: part, el: panel });
      mountPart(part, panel, state);
      Array.prototype.forEach.call(root.querySelectorAll('[data-comp-tab]'), function (b) {
        b.setAttribute('aria-selected', String(Number(b.getAttribute('data-comp-tab')) === idx));
      });
      // Keep the address bar pointing at the tab so refresh and sharing land on it.
      try { global.history.replaceState(null, '', '#/' + part.hash); } catch (e) { /* ignore */ }
      try { global.dispatchEvent(new Event('playbook:tab')); } catch (e) { /* ignore */ }
    }

    var tabHandler = null;
    var tabRoot = null;

    function mount(root, state) {
      if (cfg.layout === 'stack') {
        parts.forEach(function (p, i) {
          var el = root.querySelector('[data-comp-part="' + i + '"]');
          el.innerHTML = renderPart(p, state);
          mounted.push({ part: p, el: el });
          mountPart(p, el, state);
        });
        return;
      }
      tabRoot = root;
      tabHandler = function (e) {
        var btn = e.target.closest && e.target.closest('[data-comp-tab]');
        if (!btn || !root.contains(btn)) return;
        var idx = Number(btn.getAttribute('data-comp-tab'));
        if (idx === activeIdx) return;
        showTab(root, idx, global.PlaybookStore.loadState());
      };
      root.addEventListener('click', tabHandler);
      showTab(root, activeIdx, state);
    }

    function unmount() {
      unmountAll();
      if (tabRoot && tabHandler) tabRoot.removeEventListener('click', tabHandler);
      tabRoot = null;
      tabHandler = null;
    }

    // Register the composite and every old route as an alias that opens its tab.
    function wrapper(initial) {
      return {
        title: cfg.title,
        nav: cfg.id,
        render: function (state) {
          if (typeof initial === 'number') activeIdx = initial;
          return render(state);
        },
        mount: mount,
        unmount: unmount
      };
    }

    Router.register(cfg.id, wrapper(0));
    parts.forEach(function (p, i) {
      if (p.route !== cfg.id) Router.register(p.route, wrapper(i));
      if (p.hash && p.hash !== p.route && p.hash !== cfg.id) Router.register(p.hash, wrapper(i));
    });
  }

  global.PlaybookComposite = { define: define };
})(window);
