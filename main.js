(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* loader */
  var loader = $('#loader'), count = $('#count'), bar = $('#bar');
  var n = 0, t = setInterval(function () {
    n += Math.ceil(Math.random() * 9);
    if (n >= 100) { n = 100; clearInterval(t); setTimeout(function () { loader.classList.add('done'); }, 150); }
    count.textContent = String(n).padStart(3, '0'); bar.style.width = n + '%';
  }, reduce ? 5 : 45);
  setTimeout(function () { loader.classList.add('done'); }, 4000);

  /* cursor */
  var cur = $('#cursor'), curLabel = $('#cursorLabel');
  if (fine) {
    document.body.classList.add('hascursor');
    addEventListener('pointermove', function (e) { cur.style.transform = 'translate(' + (e.clientX) + 'px,' + (e.clientY) + 'px) translate(-50%,-50%)'; });
    $$('[data-cursor]').forEach(function (el) {
      el.addEventListener('pointerenter', function () { cur.classList.add('big'); curLabel.textContent = el.getAttribute('data-cursor'); });
      el.addEventListener('pointerleave', function () { cur.classList.remove('big'); curLabel.textContent = ''; });
    });
  }

  /* eyes follow the pointer */
  var eyes = $$('.eye').map(function (svg) { return { svg: svg, iris: $('.iris', svg), pupil: $('.pupil', svg) }; });
  function look(x, y) {
    eyes.forEach(function (o) {
      var r = o.svg.getBoundingClientRect(); if (!r.width) return;
      var dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, m = Math.min(20, d / 10);
      var ox = dx / d * m, oy = dy / d * m * .6;
      o.iris.setAttribute('cx', 100 + ox); o.iris.setAttribute('cy', 60 + oy);
      o.pupil.setAttribute('cx', 100 + ox * 1.15); o.pupil.setAttribute('cy', 60 + oy * 1.15);
    });
  }
  if (!reduce) addEventListener('pointermove', function (e) { look(e.clientX, e.clientY); });

  /* reveal */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* cards: tap to open on touch */
  $$('.card').forEach(function (c) { c.setAttribute('tabindex', '0'); c.addEventListener('click', function () { c.classList.toggle('open'); }); });

  /* red thread */
  var svg = $('#thread'), main = $('.main'), secs = $$('[data-sec]');
  var base, live, dots = [], len = 0;
  function build() {
    var H = main.scrollHeight, W = main.clientWidth, small = W < 700;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('height', H);
    var xs = small ? [22, 34] : [34, 52], pts = [];
    secs.forEach(function (s, i) { pts.push({ x: xs[i % 2], y: s.offsetTop + 118 }); });
    var d = 'M ' + xs[0] + ' 0 L ' + xs[0] + ' ' + (pts[0].y - 60);
    var prev = { x: xs[0], y: pts[0].y - 60 };
    pts.forEach(function (p) {
      var my = (prev.y + p.y) / 2;
      d += ' C ' + prev.x + ' ' + my + ', ' + p.x + ' ' + my + ', ' + p.x + ' ' + p.y; prev = p;
    });
    d += ' L ' + prev.x + ' ' + (H - 40);
    svg.innerHTML = '<path class="base" d="' + d + '"/><path class="live" d="' + d + '"/>';
    base = $('.base', svg); live = $('.live', svg); len = live.getTotalLength();
    live.style.strokeDasharray = len; live.style.strokeDashoffset = len;
    dots = pts.map(function (p, i) {
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 7); svg.appendChild(c); return { el: c, y: p.y };
    });
    update();
  }
  var stepLinks = $$('.steps a');
  function update() {
    if (!live) return;
    var y = scrollY + innerHeight * .55, H = main.scrollHeight;
    var frac = Math.max(0, Math.min(1, y / H));
    // map scroll to path length by y of the thread: approximate with fraction
    live.style.strokeDashoffset = len * (1 - frac);
    var cur = -1;
    dots.forEach(function (d, i) { var on = y >= d.y; d.el.classList.toggle('on', on); if (on) cur = i; });
    stepLinks.forEach(function (a, i) { a.classList.toggle('on', i === cur); a.classList.toggle('seen', i < cur); });
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', function () { build(); });
  addEventListener('load', build);
  build();
  if ('ResizeObserver' in window) new ResizeObserver(build).observe(main);

  /* screenwalk demo */
  var stage = $('#stage'), cv = $('#heat'), ctx = cv.getContext('2d'), pts = [];
  function size() { var r = stage.getBoundingClientRect(); cv.width = r.width; cv.height = r.height; redraw(); }
  function dot(p) {
    var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 46);
    g.addColorStop(0, 'rgba(108,63,242,.30)'); g.addColorStop(.5, 'rgba(176,150,255,.14)'); g.addColorStop(1, 'rgba(176,150,255,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - 46, p.y - 46, 92, 92);
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); pts.forEach(dot); }
  var last = 0;
  stage.addEventListener('pointermove', function (e) {
    var now = performance.now(); if (now - last < 30) return; last = now;
    var r = stage.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (pts.length < 4000) { pts.push(p); dot(p); }
    $('#hint').style.opacity = 0;
  });
  var texts = {
    1: '1 · Move over the timeline. Your cursor is the viewer’s eye, and everything you look at is recorded.',
    2: '2 · The heatmap shows where your gaze lingered. Notice which bodies and which parts you stayed on.',
    3: '3 · The last avatar turns and looks back. This is the moment the viewer sees their own gaze.'
  };
  function setStep(k) {
    stage.classList.remove('s1', 's2', 's3'); stage.classList.add('s' + k);
    $$('.walk__tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') == k); });
    $('#walkText').textContent = texts[k];
  }
  $$('.walk__tabs button').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.getAttribute('data-k')); }); });
  $('#reset').addEventListener('click', function () { pts = []; redraw(); $('#hint').style.opacity = 1; setStep(1); });
  addEventListener('resize', size); size(); setStep(1);
})();
