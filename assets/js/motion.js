/*
 * Playbook motion. Adds classes and tweens text; never touches saved data.
 * See AGENTS.md section 17. Everything here is skipped when the user asks for reduced motion.
 */
(function (global) {
  'use strict';
  var doc = global.document;
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bootAt = Date.now();

  /* ---------- Loader ---------- */
  function hideLoader() {
    var el = doc.getElementById('pb-loader');
    if (!el) return;
    el.classList.add('is-done');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700);
  }
  function scheduleLoaderHide() {
    var minShow = 1250;
    function go() { setTimeout(hideLoader, Math.max(0, minShow - (Date.now() - bootAt))); }
    if (doc.readyState === 'complete') go(); else global.addEventListener('load', go);
  }

  /* ---------- Entrance and scroll reveal ---------- */
  var ENTER_SEL = 'details[data-group], .pb-hero, .pb-widget, .pb-col-card, .pb-card, .pb-fold, .pb-highlight-panel, .pb-day-line, .pb-days, .pb-nextline';
  var revealObserver = null;

  function getReveal() {
    if (revealObserver || !('IntersectionObserver' in global)) return revealObserver;
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          revealObserver.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    return revealObserver;
  }

  function enter() {
    var root = doc.getElementById('view-root');
    if (!root) return;
    var vh = global.innerHeight || 800;
    var order = 0;
    root.querySelectorAll(ENTER_SEL).forEach(function (el) {
      if (el.classList.contains('pb-in') || el.classList.contains('pb-reveal')) return;
      var isGroup = el.matches('details[data-group]');
      if (el.closest('[hidden]') || (el.parentElement && el.parentElement.closest('details:not([open])'))) return;
      // Skip containers that sit inside another animated block; the outer block carries the motion.
      if (!isGroup && el.parentElement && el.parentElement.closest('.pb-in, .pb-reveal')) return;
      var top = el.getBoundingClientRect().top;
      if (top > vh * 0.95 && getReveal()) {
        el.classList.add('pb-reveal');
        getReveal().observe(el);
      } else {
        el.style.setProperty('--i', String(Math.min(order, 9)));
        el.classList.add('pb-in');
        order += 1;
      }
    });
    remember();
    root.querySelectorAll(VALUE_SEL).forEach(function (el) { tweenFromZero(el); });
  }

  /* ---------- Number tween ---------- */
  var VALUE_SEL = '.pb-widget-value, #hero-pct, #hero-streak';
  var tweening = new WeakMap();
  var expected = new WeakMap();   // last text the tween itself wrote, so the observer can ignore it
  var lastText = new WeakMap();   // last text the page code set

  function put(el, text) { expected.set(el, text); el.textContent = text; }

  function remember() {
    var root = doc.getElementById('view-root');
    if (!root) return;
    root.querySelectorAll(VALUE_SEL).forEach(function (el) { if (!tweening.has(el)) lastText.set(el, el.textContent); });
  }

  function parts(text) {
    var m = /(\d+(?:\.\d+)?)/.exec(text);
    if (!m) return null;
    return { pre: text.slice(0, m.index), num: parseFloat(m[1]), dec: (m[1].split('.')[1] || '').length, post: text.slice(m.index + m[1].length) };
  }

  function tween(el, fromNum, finalText) {
    var p = parts(finalText);
    if (!p || reduce || fromNum === p.num) { return; }
    var prev = tweening.get(el);
    if (prev) global.cancelAnimationFrame(prev);
    var start = null, dur = 650;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var e = 1 - Math.pow(1 - t, 3);
      var v = fromNum + (p.num - fromNum) * e;
      put(el, p.pre + (t === 1 ? p.num.toFixed(p.dec) : v.toFixed(p.dec)) + p.post);
      if (t < 1) tweening.set(el, global.requestAnimationFrame(frame));
      else { tweening.delete(el); el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
    }
    tweening.set(el, global.requestAnimationFrame(frame));
  }

  function tweenFromZero(el) {
    if (el.getAttribute('data-counted') === '1') return;
    el.setAttribute('data-counted', '1');
    var p = parts(el.textContent);
    if (p && p.num > 0) tween(el, 0, el.textContent);
  }

  function watchValues() {
    var root = doc.getElementById('view-root');
    if (!root || !('MutationObserver' in global)) return;
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        var el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        if (!el || !el.classList || !el.matches(VALUE_SEL)) return;
        var newText = el.textContent;
        if (expected.get(el) === newText) return;
        var oldText = lastText.get(el);
        lastText.set(el, newText);
        if (oldText === undefined || oldText === newText) return;
        var a = parts(oldText), b = parts(newText);
        if (a && b && a.pre === b.pre && a.post === b.post && a.num !== b.num) {
          // Put the old number back for one frame, then count to the new one.
          put(el, oldText);
          tween(el, a.num, newText);
        }
      });
    }).observe(root, { childList: true, characterData: true, subtree: true });
    remember();
  }

  /* ---------- Scroll progress line ---------- */
  function scrollLine() {
    var bar = doc.createElement('div');
    bar.id = 'pb-scroll-line';
    bar.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(bar);
    var ticking = false;
    function update() {
      ticking = false;
      var h = doc.documentElement.scrollHeight - global.innerHeight;
      var p = h > 4 ? Math.min(1, Math.max(0, (global.scrollY || doc.documentElement.scrollTop) / h)) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
    }
    var settle = null;
    global.addEventListener('scroll', function () {
      // A fast jump can skip past a card without it ever intersecting; show anything already passed.
      clearTimeout(settle);
      settle = setTimeout(function () {
        doc.querySelectorAll('.pb-reveal:not(.is-visible)').forEach(function (el) {
          if (el.getBoundingClientRect().top < global.innerHeight) el.classList.add('is-visible');
        });
      }, 140);
    }, { passive: true });
    global.addEventListener('scroll', function () { if (!ticking) { ticking = true; global.requestAnimationFrame(update); } }, { passive: true });
    global.addEventListener('resize', update);
    global.addEventListener('hashchange', function () { setTimeout(update, 50); });
    update();
  }

  /* ---------- Sidebar sub-item stagger index ---------- */
  function indexSubs() {
    doc.querySelectorAll('#app-sidebar .pb-sub-list').forEach(function (list) {
      list.querySelectorAll('.pb-sub-link').forEach(function (a, i) { a.style.setProperty('--k', String(i)); });
    });
  }

  /* ---------- Save pulse ---------- */
  function savePulse() {
    var t = null;
    doc.addEventListener('playbook:saved', function () {
      var dot = doc.getElementById('save-indicator');
      if (!dot) return;
      dot.classList.remove('is-pulse'); void dot.offsetWidth; dot.classList.add('is-pulse');
      clearTimeout(t); t = setTimeout(function () { dot.classList.remove('is-pulse'); }, 900);
    });
  }

  /* ---------- Confetti when an area gets completed ---------- */
  var COLORS = ['#38bdf8', '#a78bfa', '#4ade80', '#f472b6', '#fbbf24'];
  function confetti(x, y) {
    if (reduce) return;
    var cv = doc.getElementById('pb-confetti');
    if (!cv) { cv = doc.createElement('canvas'); cv.id = 'pb-confetti'; cv.setAttribute('aria-hidden', 'true'); doc.body.appendChild(cv); }
    var dpr = global.devicePixelRatio || 1;
    cv.width = global.innerWidth * dpr; cv.height = global.innerHeight * dpr;
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var bits = [];
    for (var i = 0; i < 46; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, s = 4 + Math.random() * 7;
      bits.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 0 });
    }
    var frames = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      bits.forEach(function (b) {
        b.vy += 0.28; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life += 1;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - b.life / 90); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      });
      frames += 1;
      if (frames < 95) global.requestAnimationFrame(tick); else if (cv.parentNode) cv.parentNode.removeChild(cv);
    })();
  }

  function watchCompletion() {
    var side = doc.getElementById('app-sidebar');
    if (!side || !('MutationObserver' in global)) return;
    new MutationObserver(function (muts) {
      if (Date.now() - bootAt < 2500) return;
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.classList && n.classList.contains('pb-nav-mark')) {
            var r = n.getBoundingClientRect();
            confetti(r.left + r.width / 2, r.top + r.height / 2);
          }
        });
      });
    }).observe(side, { childList: true, subtree: true });
  }

  global.PlaybookMotion = { confetti: confetti };

  /* ---------- Boot ---------- */
  function boot() {
    scheduleLoaderHide();
    if (reduce) return;
    scrollLine();
    savePulse();
    indexSubs();
    watchValues();
    watchCompletion();
    var later = function () { setTimeout(enter, 40); };
    global.addEventListener('hashchange', later);
    global.addEventListener('playbook:tab', later);
    // First paint: wait until the router has rendered, then play the entrance (under the loader).
    setTimeout(enter, 80);
    setTimeout(indexSubs, 300);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
