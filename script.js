(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* 主題：有選擇就記住，沒有就跟隨系統 */
  var themeBtn = $('.theme-btn');
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? '切換為淺色模式' : '切換為深色模式');
    $('meta[name="theme-color"]').content = t === 'dark' ? '#0f1f19' : '#f7f3ea';
  }
  function savedTheme() {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  }
  var chosen = !!savedTheme();
  setTheme(root.getAttribute('data-theme'));
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    chosen = true;
    setTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  systemDark.addEventListener('change', function (e) {
    if (!chosen) setTheme(e.matches ? 'dark' : 'light');
  });

  /* 手機選單 */
  var nav = $('#nav'), menuBtn = $('.menu-btn');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.top')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* 標示目前所在區塊 */
  var links = all('#nav a');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); });
  var queued = false;
  function markActive() {
    queued = false;
    var line = window.innerHeight * 0.35, current = -1;
    sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) current = i; });
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) current = links.length - 1;
    links.forEach(function (a, i) {
      if (i === current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(markActive); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  markActive();

  /* 捲動出現 */
  if ('IntersectionObserver' in window) {
    root.classList.add('reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    all('.rv').forEach(function (el) { io.observe(el); });
  }

  /* 放大截圖；不支援 dialog 時直接開啟圖片連結 */
  var viewer = $('.viewer');
  if (viewer && viewer.showModal) {
    var img = viewer.querySelector('img'), cap = viewer.querySelector('.viewer-cap');
    all('.shot, .shot-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        var thumb = a.querySelector('img');
        var title = a.closest('article').querySelector('h3').textContent;
        img.src = a.getAttribute('href');
        img.alt = thumb ? thumb.alt : a.dataset.alt;
        var badge = a.querySelector('.badge');
        cap.textContent = title + (thumb ? '' : '：' + a.textContent) + (badge ? '（統計報表，' + badge.textContent + '）' : '');
        viewer.showModal();
        viewer.querySelector('.viewer-scroll').scrollTo(0, 0);
      });
    });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
  }
})();
