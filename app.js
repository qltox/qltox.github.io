/* QL.Tox · 全站公共脚本
   只做三件事：顶栏折叠、滚动入场、导航高亮。
   首页不再有迁徙动画与柱状图，那两张图在图鉴与研究内页。 */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReduced() { return !!(reduceQuery && reduceQuery.matches); }

  /* ---------- 顶栏折叠（≤720px） ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var header = document.querySelector('header');
  if (menuBtn && header) {
    menuBtn.addEventListener('click', function () {
      var open = header.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? '收起' : '菜单';
    });
    document.addEventListener('click', function (e) {
      if (!header.classList.contains('open')) return;
      if (header.contains(e.target)) return;
      header.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.textContent = '菜单';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !header.classList.contains('open')) return;
      header.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.textContent = '菜单';
      menuBtn.focus();
    });
  }

  /* ---------- 夜栖地判定切换（研究内页） ---------- */
  var demo = document.getElementById('method-demo');
  if (demo) {
    var scope = demo.closest('figure') || demo.parentNode;
    var tabs = Array.prototype.slice.call(scope.querySelectorAll('[data-method]'));
    var views = Array.prototype.slice.call(demo.querySelectorAll('.method-view'));
    function activate(name) {
      tabs.forEach(function (b) {
        var on = b.getAttribute('data-method') === name;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      views.forEach(function (v) {
        var on = v.getAttribute('data-view') === name;
        v.classList.toggle('active', on);
        if (on) {
          v.classList.remove('replay');
          void v.getBoundingClientRect().width;
          v.classList.add('replay');
        }
      });
    }
    tabs.forEach(function (b) {
      b.addEventListener('click', function () { activate(b.getAttribute('data-method')); });
    });
    activate('single');
  }

  /* ---------- 滚动入场 ---------- */
  var revealables = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (revealables.length) {
    if (prefersReduced() || !('IntersectionObserver' in window)) {
      revealables.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          io.unobserve(e.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealables.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- 导航高亮（只对同页锚点生效） ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('nav a[href^="#"]'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if (links.length && secs.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { so.observe(s); });
  }
})();
