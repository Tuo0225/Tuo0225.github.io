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

  /* 截圖輪播：捲動吸附 + 按鈕、圓點、鍵盤、觸控滑動 */
  all('[data-carousel]').forEach(function (car) {
    var track = car.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(track.children);
    var dotsBox = car.querySelector('.carousel-dots');
    var prev = car.querySelector('[data-dir="-1"]'), next = car.querySelector('[data-dir="1"]');
    var status = car.querySelector('.carousel-status');
    var caption = document.createElement('p');
    caption.className = 'carousel-caption';
    car.querySelector('.carousel-bar').appendChild(caption);
    var index = 0;
    var dots = slides.map(function (sl, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'carousel-dot';
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 張，共 ' + slides.length + ' 張');
      b.addEventListener('click', function () { go(i); });
      dotsBox.appendChild(b);
      return b;
    });
    function update(i) {
      index = i;
      dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
      status.textContent = (i + 1) + ' / ' + slides.length;
      var cap = slides[i].querySelector('.carousel-cap');
      caption.textContent = cap ? cap.textContent : '';
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      update(i);
    }
    prev.addEventListener('click', function () { go(index - 1); });
    next.addEventListener('click', function () { go(index + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
    });
    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var w = track.clientWidth || 1;
        var i = Math.round(track.scrollLeft / w);
        if (i !== index && i >= 0 && i < slides.length) update(i);
      });
    }, { passive: true });
    update(0);
  });

  /* 頭貼：預設隱藏，按下才載入並展開 */
  var portrait = $('[data-portrait]');
  if (portrait) {
    var pBtn = portrait.querySelector('.portrait-btn');
    var pLabel = portrait.querySelector('.portrait-label');
    var pImg = portrait.querySelector('img');
    var pFrame = portrait.querySelector('.portrait-frame');
    pFrame.setAttribute('aria-hidden', 'true');
    pBtn.addEventListener('click', function () {
      var open = !portrait.classList.contains('open');
      if (open && !pImg.getAttribute('src')) pImg.src = pImg.getAttribute('data-src');
      portrait.classList.toggle('open', open);
      pBtn.setAttribute('aria-expanded', String(open));
      pFrame.setAttribute('aria-hidden', String(!open));
      pLabel.textContent = open ? '隱藏照片' : '查看照片';
    });
  }
})();
