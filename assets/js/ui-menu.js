/**
 * Custom menus.
 * Replaces the browser's built-in <select> look with:
 *  - a floating menu (default) that grows out of its trigger, and
 *  - a segmented switch for short option sets (select[data-pb-segmented]).
 * The real <select> stays in the page (hidden). The new controls read and write
 * it and fire a normal "change" event, so existing page code and saved data are
 * unchanged. Animations are turned off by CSS when "reduce motion" is set.
 */
(function (global) {
  'use strict';

  var openMenu = null; // { close: fn }
  var pending = false;

  function textOf(opt) { return (opt.textContent || '').trim(); }

  function fireChange(sel) {
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ---------- Floating menu ---------- */

  function buildFloating(sel) {
    var wrap = document.createElement('div');
    wrap.className = 'pb-menu' + (sel.classList.contains('pb-input-compact') ? ' pb-menu-compact' : '');
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'pb-menu-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    var al = sel.getAttribute('aria-label');
    if (al) trigger.setAttribute('aria-label', al);
    trigger.innerHTML = '<span class="pb-menu-label"></span><span class="material-symbols-outlined pb-menu-chevron" aria-hidden="true">expand_more</span>';
    wrap.appendChild(trigger);

    var labelEl = trigger.querySelector('.pb-menu-label');
    function syncLabel() {
      var o = sel.options[sel.selectedIndex];
      var t = o ? textOf(o) : '';
      if (labelEl.textContent !== t) labelEl.textContent = t;
      trigger.disabled = sel.disabled;
    }
    syncLabel();

    var panel = null;
    var items = [];
    var active = -1;
    var hilite = null;
    var typed = '';
    var typedTimer = null;

    function moveHilite(i) {
      active = i;
      items.forEach(function (it, n) { it.classList.toggle('is-active', n === i); });
      if (hilite && items[i]) {
        hilite.style.transform = 'translateY(' + items[i].offsetTop + 'px)';
        hilite.style.height = items[i].offsetHeight + 'px';
        hilite.classList.add('is-on');
        items[i].scrollIntoView({ block: 'nearest' });
      }
    }

    function position() {
      var r = trigger.getBoundingClientRect();
      var below = global.innerHeight - r.bottom;
      panel.style.minWidth = Math.max(r.width, 160) + 'px';
      panel.style.left = Math.min(r.left, global.innerWidth - panel.offsetWidth - 8) + 'px';
      var h = panel.offsetHeight;
      if (below < h + 12 && r.top > below) {
        panel.style.top = Math.max(8, r.top - h - 6) + 'px';
        panel.style.transformOrigin = 'bottom left';
      } else {
        panel.style.top = (r.bottom + 6) + 'px';
        panel.style.transformOrigin = 'top left';
      }
    }

    function choose(i) {
      var opt = sel.options[i];
      if (!opt || opt.disabled) return;
      var changed = sel.selectedIndex !== i;
      sel.selectedIndex = i;
      syncLabel();
      close(true);
      if (changed) fireChange(sel);
    }

    function onDocDown(e) {
      if (panel && !panel.contains(e.target) && !wrap.contains(e.target)) close(false);
    }
    function onKey(e) {
      if (!panel) return;
      var n = items.length;
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveHilite((active + 1) % n); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveHilite((active - 1 + n) % n); }
      else if (e.key === 'Home') { e.preventDefault(); moveHilite(0); }
      else if (e.key === 'End') { e.preventDefault(); moveHilite(n - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Tab') { close(false); }
      else if (e.key.length === 1) {
        typed += e.key.toLowerCase();
        clearTimeout(typedTimer);
        typedTimer = setTimeout(function () { typed = ''; }, 600);
        for (var k = 0; k < n; k++) {
          if (textOf(sel.options[k]).toLowerCase().indexOf(typed) === 0) { moveHilite(k); break; }
        }
      }
    }
    function onScrollResize(e) {
      if (panel && e && e.target && panel.contains(e.target)) return;
      close(false);
    }

    function open() {
      if (sel.disabled || panel) return;
      if (openMenu) openMenu.close(false);
      syncLabel();
      panel = document.createElement('div');
      panel.className = 'pb-menu-panel';
      panel.setAttribute('role', 'listbox');
      hilite = document.createElement('span');
      hilite.className = 'pb-menu-hilite';
      panel.appendChild(hilite);
      items = [];
      Array.prototype.forEach.call(sel.options, function (o, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pb-menu-item';
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', String(i === sel.selectedIndex));
        b.style.setProperty('--i', String(i));
        b.disabled = o.disabled;
        b.innerHTML = '<span class="material-symbols-outlined pb-menu-check" aria-hidden="true">check</span><span></span>';
        b.lastChild.textContent = textOf(o);
        b.addEventListener('mouseenter', function () { moveHilite(i); });
        b.addEventListener('click', function () { choose(i); });
        panel.appendChild(b);
        items.push(b);
      });
      document.body.appendChild(panel);
      position();
      trigger.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-open');
      void panel.offsetWidth; // let the browser register the closed state first
      panel.classList.add('is-open');
      moveHilite(Math.max(0, sel.selectedIndex));
      // first placement of the highlight should not slide in from the top
      hilite.classList.add('no-anim');
      void hilite.offsetWidth;
      hilite.classList.remove('no-anim');
      openMenu = { close: close };
      document.addEventListener('mousedown', onDocDown, true);
      document.addEventListener('keydown', onKey, true);
      global.addEventListener('resize', onScrollResize);
      global.addEventListener('scroll', onScrollResize, true);
    }

    function close(refocus) {
      if (!panel) return;
      var p = panel;
      panel = null;
      p.classList.remove('is-open');
      wrap.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 160);
      document.removeEventListener('mousedown', onDocDown, true);
      document.removeEventListener('keydown', onKey, true);
      global.removeEventListener('resize', onScrollResize);
      global.removeEventListener('scroll', onScrollResize, true);
      if (openMenu && openMenu.close === close) openMenu = null;
      if (refocus) trigger.focus();
    }

    trigger.addEventListener('click', function () { if (panel) close(true); else open(); });
    trigger.addEventListener('keydown', function (e) {
      if (!panel && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(); }
    });
    sel.addEventListener('change', syncLabel);
    wrap._sync = syncLabel;
    return wrap;
  }

  /* ---------- Segmented switch ---------- */

  function buildSegmented(sel) {
    var wrap = document.createElement('div');
    wrap.className = 'pb-seg' + (sel.classList.contains('pb-input-compact') ? ' pb-seg-compact' : '');
    wrap.setAttribute('role', 'radiogroup');
    var al = sel.getAttribute('aria-label');
    if (al) wrap.setAttribute('aria-label', al);
    var pill = document.createElement('span');
    pill.className = 'pb-seg-pill';
    wrap.appendChild(pill);
    var buttons = [];

    Array.prototype.forEach.call(sel.options, function (o, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pb-seg-btn';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-index', String(i));
      var tone = o.getAttribute('data-tone');
      b.innerHTML = (tone ? '<span class="pb-seg-dot" data-tone="' + tone + '"></span>' : '') + '<span></span>';
      b.lastChild.textContent = o.getAttribute('data-short') || textOf(o);
      b.title = textOf(o);
      b.addEventListener('click', function () {
        if (sel.selectedIndex === i) return;
        sel.selectedIndex = i;
        sync(true);
        fireChange(sel);
      });
      b.addEventListener('keydown', function (e) {
        var n = buttons.length, to = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = (i - 1 + n) % n;
        if (to < 0) return;
        e.preventDefault();
        buttons[to].focus();
        buttons[to].click();
      });
      wrap.appendChild(b);
      buttons.push(b);
    });

    function sync(animate) {
      buttons.forEach(function (b, i) {
        var on = i === sel.selectedIndex;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
        b.classList.toggle('is-on', on);
      });
      var cur = buttons[sel.selectedIndex];
      if (cur && cur.offsetWidth) {
        if (!animate) pill.classList.add('no-anim');
        pill.style.width = cur.offsetWidth + 'px';
        pill.style.transform = 'translateX(' + cur.offsetLeft + 'px)';
        if (!animate) { void pill.offsetWidth; pill.classList.remove('no-anim'); }
        pill.classList.add('is-ready');
      }
    }
    wrap._sync = function () { sync(false); };
    wrap._initSync = function () { sync(false); };
    sel.addEventListener('change', function () { sync(true); });
    sync(false);
    return wrap;
  }

  /* ---------- Enhancement pass ---------- */

  function enhance() {
    pending = false;
    Array.prototype.forEach.call(document.querySelectorAll('#view-root select:not([data-pb-enhanced]):not([data-native]), #app-sidebar select:not([data-pb-enhanced]):not([data-native])'), function (sel) {
      sel.setAttribute('data-pb-enhanced', '1');
      var wrap = sel.hasAttribute('data-pb-segmented') ? buildSegmented(sel) : buildFloating(sel);
      sel.classList.add('pb-native-hidden');
      sel.tabIndex = -1;
      sel.setAttribute('aria-hidden', 'true');
      sel.insertAdjacentElement('afterend', wrap);
      if (wrap._initSync) global.requestAnimationFrame(wrap._initSync);
    });
    // Keep labels in step if page code changed a value without a change event.
    Array.prototype.forEach.call(document.querySelectorAll('.pb-menu, .pb-seg'), function (w) {
      if (w._sync) w._sync();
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
    var shellNav = document.getElementById('app-shell-nav');
    if (shellNav) new MutationObserver(soon).observe(shellNav, { childList: true });
  });

  global.PlaybookMenu = { enhance: enhance };
})(window);
