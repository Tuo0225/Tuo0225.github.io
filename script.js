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
})();

/* AI 協作流程：建立 Skill、工單測試、工單驗收 */
(function () {
  'use strict';
  var board = document.getElementById('af-board');
  if (!board) return;

  var NS = 'http://www.w3.org/2000/svg';
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 1000px)');
  var top = board.querySelector('.af-top');
  var player = board.querySelector('.af-player');
  var caption = board.querySelector('.af-caption');
  var prevBtn = board.querySelector('[data-af-prev]');
  var nextBtn = board.querySelector('[data-af-next]');
  var playBtn = board.querySelector('[data-af-play]');
  var phaseBtns = Array.prototype.slice.call(board.querySelectorAll('[data-af-phase]'));
  var progress = document.createElement('div');
  progress.className = 'af-progress';
  progress.setAttribute('aria-hidden', 'true');
  var progressBar = document.createElement('span');
  progress.appendChild(progressBar);
  player.parentNode.insertBefore(progress, player);

  var panels = Array.prototype.slice.call(board.querySelectorAll('[data-panel]')).map(function (el, pi) {
    var svg = el.querySelector('.af-svg');
    var defs = document.createElementNS(NS, 'defs');
    var marker = document.createElementNS(NS, 'marker');
    marker.setAttribute('id', 'af-arrow-' + pi);
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto-start-reverse');
    var arrow = document.createElementNS(NS, 'path');
    arrow.setAttribute('d', 'M 1 1 L 9 5 L 1 9 Z');
    arrow.setAttribute('class', 'af-arrow');
    marker.appendChild(arrow);
    defs.appendChild(marker);
    svg.appendChild(defs);
    return {
      el: el, stage: el.querySelector('.af-stage'), svg: svg,
      lanes: el.querySelector('.af-lanes'),
      steps: Array.prototype.slice.call(el.querySelectorAll('.af-step')),
      bands: JSON.parse(el.dataset.bands),
      edges: {}, feedback: null, token: null, transcript: null
    };
  });

  var phase = 0, index = 0;
  var wantsPlay = true, visible = false, elapsed = 0, lastTime = 0, raf = 0;
  var DURATION = 3600, TRAVEL = 1250;

  function make(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(el, selector) {
    var t = el.querySelector(selector);
    return t ? t.textContent.trim() : '';
  }
  function isStatic() { return motion.matches; }

  function polyline(points) {
    var pts = points.filter(function (p, i) {
      return i === 0 || Math.abs(p[0] - points[i - 1][0]) > .1 || Math.abs(p[1] - points[i - 1][1]) > .1;
    });
    if (pts.length < 3) return 'M ' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L ');
    var d = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1];
      var d1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var r = Math.min(8, d1 / 2, d2 / 2);
      var p1 = [b[0] + (a[0] - b[0]) * r / d1, b[1] + (a[1] - b[1]) * r / d1];
      var p2 = [b[0] + (c[0] - b[0]) * r / d2, b[1] + (c[1] - b[1]) * r / d2];
      d += ' L ' + p1[0] + ' ' + p1[1] + ' Q ' + b[0] + ' ' + b[1] + ' ' + p2[0] + ' ' + p2[1];
    }
    var end = pts[pts.length - 1];
    return d + ' L ' + end[0] + ' ' + end[1];
  }

  function layout(pi) {
    var p = panels[pi];
    if (p.el.hidden) return;
    var width = p.stage.clientWidth;
    if (!width) return;
    var isDesk = desktop.matches;
    var skill = p.el.dataset.panel === 'skill';
    p.lanes.textContent = '';
    Array.prototype.slice.call(p.svg.children).forEach(function (c) {
      if (c.tagName.toLowerCase() !== 'defs') p.svg.removeChild(c);
    });
    p.edges = {};
    p.feedback = null;
    p.steps.forEach(function (s) { s.removeAttribute('style'); });

    var labelW = skill ? 0 : (width < 1050 ? 104 : 124);
    var side = 18, gapX = 28, bandGap = 32;
    var bandInfo = [];

    if (isDesk) {
      var total = 0;
      p.bands.forEach(function (band, bi) {
        var nodes = p.steps.filter(function (s) { return Number(s.dataset.band) === bi; });
        var avail = width - labelW - side * 2;
        var colW = (avail - gapX * (band.count - 1)) / band.count;
        // 通過分支只有兩個節點，寬度維持與其他分支節點一致
        nodes.forEach(function (s) {
          s.style.width = colW + 'px';
          s.style.left = (labelW + side + Number(s.dataset.col) * (colW + gapX)) + 'px';
          s.style.top = '0px';
        });
        var maxH = 0;
        nodes.forEach(function (s) { maxH = Math.max(maxH, s.offsetHeight); });
        var nodeH = Math.ceil(maxH);
        var laneH = nodeH + (skill ? 12 : 8);
        bandInfo[bi] = { top: total, laneH: laneH, height: laneH * band.lanes.length, nodeH: nodeH };
        band.lanes.forEach(function (lane, li) {
          var div = document.createElement('div');
          div.className = 'af-lane' + (skill ? ' af-lane-skill' : '');
          div.style.top = (total + li * laneH + 1) + 'px';
          div.style.height = (laneH - 2) + 'px';
          div.dataset.band = bi;
          div.dataset.lane = li;
          var span = document.createElement('span');
          span.textContent = skill ? '' : lane[1];
          div.appendChild(span);
          p.lanes.appendChild(div);
        });
        nodes.forEach(function (s) {
          s.style.top = (total + Number(s.dataset.lane) * laneH + (skill ? 6 : 4)) + 'px';
          s.style.height = nodeH + 'px';
        });
        total += bandInfo[bi].height;
        if (bi < p.bands.length - 1) total += bandGap;
      });
      if (skill) total += 48;
      p.stage.style.height = total + 'px';
    } else {
      p.stage.style.height = '';
    }

    var sr = p.stage.getBoundingClientRect();
    var rects = p.steps.map(function (s) {
      var r = s.getBoundingClientRect();
      return { l: r.left - sr.left, r: r.right - sr.left, t: r.top - sr.top, b: r.bottom - sr.top,
        x: (r.left + r.right) / 2 - sr.left, y: (r.top + r.bottom) / 2 - sr.top };
    });

    function addEdge(points, feedback) {
      var path = make('path', {
        d: polyline(points),
        'class': 'af-edge' + (feedback ? ' is-feedback' : ''),
        'marker-end': 'url(#af-arrow-' + pi + ')'
      }, p.svg);
      return path;
    }

    p.steps.forEach(function (s, i) {
      var from = Number(s.dataset.prev);
      if (from < 0) return;
      var a = rects[from], b = rects[i], source = p.steps[from];
      var points;
      if (!isDesk) {
        var rail = Math.max(4, b.l / 2);
        points = [[a.l, a.y], [rail, a.y], [rail, b.y], [b.l - 2, b.y]];
      } else if (s.dataset.band === source.dataset.band) {
        var mid = (a.r + b.l) / 2;
        points = [[a.r, a.y], [mid, a.y], [mid, b.y], [b.l - 2, b.y]];
      } else {
        var offset = s.dataset.lane === 'pass' ? 7 : 0;
        var gy = bandInfo[0].height + bandGap / 2 + (s.dataset.lane === 'pass' ? 5 : -5);
        var right = width - 5 - offset / 2;
        var left = labelW + 5 - offset / 2;
        points = [[a.r, a.y], [right, a.y], [right, gy], [left, gy], [left, b.y], [b.l - 2, b.y]];
      }
      p.edges[i] = addEdge(points, false);
    });

    if (isDesk && skill) {
      var last = rects[p.steps.length - 1], target = rects[2];
      var fy = Math.max(last.b, target.b) + 28;
      p.feedback = addEdge([[last.x, last.b], [last.x, fy], [target.x, fy], [target.x, target.b + 2]], true);
      var label = make('text', { x: (last.x + target.x) / 2, y: fy + 4, 'class': 'af-svg-label' }, p.svg);
      label.textContent = '新的修正回寫到 Skill';
    }

    p.token = make('g', { 'class': 'af-token-group', visibility: 'hidden' }, p.svg);
    make('circle', { r: 9, 'class': 'af-token-halo' }, p.token);
    make('circle', { r: 4.5, 'class': 'af-token' }, p.token);
  }

  function activePath() {
    var p = panels[phase];
    if (p.el.dataset.panel === 'skill' && index === 4 && p.feedback) {
      // 最後一步先抵達回饋節點，再沿虛線回到 Skill
      if (elapsed > TRAVEL) return p.feedback;
    }
    return p.edges[index] || null;
  }

  function drawToken() {
    var p = panels[phase];
    if (!p.token) return;
    var path = activePath();
    if (isStatic() || !path) { p.token.setAttribute('visibility', 'hidden'); return; }
    var t = elapsed;
    if (p.el.dataset.panel === 'skill' && index === 4 && path === p.feedback) t = elapsed - TRAVEL;
    var f = Math.min(1, Math.max(0, t / TRAVEL));
    var ease = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    var len = path.getTotalLength();
    var pt = path.getPointAtLength(len * ease);
    p.token.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
    p.token.setAttribute('visibility', f < 1 ? 'visible' : 'hidden');
  }

  function render() {
    if (isStatic()) return;
    panels.forEach(function (p, pi) {
      p.el.hidden = pi !== phase;
      phaseBtns[pi].setAttribute('aria-pressed', String(pi === phase));
    });
    layout(phase);
    var p = panels[phase], s = p.steps[index];
    p.steps.forEach(function (step, i) {
      step.classList.toggle('is-active', i === index);
      if (i === index) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current');
    });
    Array.prototype.forEach.call(p.lanes.children, function (lane) {
      lane.classList.toggle('is-active', lane.dataset.band === s.dataset.band && lane.dataset.lane === s.dataset.lane);
    });
    Object.keys(p.edges).forEach(function (k) { p.edges[k].classList.toggle('is-active', Number(k) === index); });
    if (p.feedback) p.feedback.classList.toggle('is-active', index === 4);
    var rules = p.el.querySelector('.af-rules');
    if (rules) rules.classList.toggle('is-active', index === 2 || index === 3 || index === 4);

    caption.textContent = '';
    var title = document.createElement('strong');
    var branch = text(s, '.af-branch-label');
    title.textContent = (index + 1) + ' / ' + p.steps.length + '　' + (branch ? branch + '｜' : '') +
      text(s, '.af-actor') + '｜' + text(s, '.af-title');
    var detail = document.createElement('span');
    detail.className = 'af-cap-text';
    detail.textContent = text(s, '.af-detail');
    caption.appendChild(title);
    caption.appendChild(detail);
    prevBtn.disabled = phase === 0 && index === 0;
    nextBtn.disabled = phase === panels.length - 1 && index === p.steps.length - 1;
    updateControls();
    drawToken();
  }

  function running() {
    return wantsPlay && visible && !isStatic() && !document.hidden;
  }
  function updateControls() {
    var end = phase === panels.length - 1 && index === panels[phase].steps.length - 1;
    var label = wantsPlay ? '暫停' : '播放';
    playBtn.textContent = label;
    playBtn.setAttribute('aria-label', wantsPlay ? '暫停流程動畫' : (end ? '播放流程動畫' : '播放流程動畫'));
    board.classList.toggle('is-running', running());
    progressBar.style.transform = 'scaleX(' + Math.min(1, (index + (isStatic() ? 0 : elapsed / DURATION)) / panels[phase].steps.length) + ')';
  }

  function go(pi, i) {
    phase = pi;
    index = i;
    elapsed = 0;
    render();
    sync();
  }
  function next() {
    if (index < panels[phase].steps.length - 1) go(phase, index + 1);
    else if (phase < panels.length - 1) go(phase + 1, 0);
    else go(0, 0);
  }
  function tick(now) {
    raf = 0;
    if (!running()) { updateControls(); return; }
    if (lastTime) elapsed += Math.min(100, now - lastTime);
    lastTime = now;
    if (elapsed >= DURATION) { next(); return; }
    drawToken();
    progressBar.style.transform = 'scaleX(' + Math.min(1, (index + elapsed / DURATION) / panels[phase].steps.length) + ')';
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
    updateControls();
    if (running()) raf = requestAnimationFrame(tick);
  }

  function clearTranscripts() {
    panels.forEach(function (p) {
      if (p.transcript) { p.transcript.remove(); p.transcript = null; }
    });
  }

  function setMode() {
    clearTranscripts();
    board.classList.add('af-enhanced');
    if (isStatic()) {
      board.classList.remove('af-interactive');
      top.hidden = true;
      player.hidden = true;
      progress.hidden = true;
      panels.forEach(function (p, pi) {
        p.el.hidden = false;
        p.steps.forEach(function (s) { s.classList.remove('is-active'); s.removeAttribute('aria-current'); });
        layout(pi);
        if (desktop.matches) {
          var ol = document.createElement('ol');
          ol.className = 'af-transcript';
          ol.setAttribute('aria-label', text(p.el, 'h3') + '完整說明');
          p.steps.forEach(function (s) {
            var li = document.createElement('li');
            var b = document.createElement('b');
            b.textContent = text(s, '.af-actor') + '｜' + text(s, '.af-title') + '：';
            li.appendChild(b);
            li.appendChild(document.createTextNode(text(s, '.af-detail')));
            ol.appendChild(li);
            s.querySelector('.af-detail').style.display = '';
          });
          p.stage.parentNode.insertBefore(ol, p.stage.nextSibling);
          p.transcript = ol;
        }
      });
      sync();
    } else {
      board.classList.add('af-interactive');
      top.hidden = false;
      player.hidden = false;
      progress.hidden = false;
      render();
      sync();
    }
  }

  phaseBtns.forEach(function (b) {
    b.addEventListener('click', function () { go(Number(b.dataset.afPhase), 0); });
  });
  prevBtn.addEventListener('click', function () {
    wantsPlay = false;
    if (index > 0) go(phase, index - 1);
    else if (phase > 0) go(phase - 1, panels[phase - 1].steps.length - 1);
  });
  nextBtn.addEventListener('click', function () {
    wantsPlay = false;
    if (phase === panels.length - 1 && index === panels[phase].steps.length - 1) return;
    next();
  });
  playBtn.addEventListener('click', function () {
    wantsPlay = !wantsPlay;
    sync();
  });
  panels.forEach(function (p, pi) {
    p.steps.forEach(function (s, i) {
      s.addEventListener('click', function () {
        if (isStatic()) return;
        wantsPlay = false;
        go(pi, i);
      });
    });
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.15 });
    observer.observe(board);
  }
  document.addEventListener('visibilitychange', sync);

  function listen(m, fn) {
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  }
  listen(motion, setMode);
  listen(desktop, setMode);

  var resizeQueued = false, lastWidth = board.clientWidth;
  function relayout() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () {
      resizeQueued = false;
      setMode();
    });
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      var w = board.clientWidth;
      if (Math.abs(w - lastWidth) > .5) { lastWidth = w; relayout(); }
    }).observe(board);
  } else {
    window.addEventListener('resize', relayout);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  setMode();
})();
