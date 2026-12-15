(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* nav follows the section underneath: white on white, black on black */
  var nav = $('.nav');
  function navTheme() {
    var el = document.elementFromPoint(innerWidth / 2, 70), s = el && el.closest('section,footer');
    nav.classList.toggle('dk', !!(s && (s.classList.contains('dark') || s.tagName === 'FOOTER')));
  }
  addEventListener('scroll', navTheme, { passive: true }); navTheme();

  /* statement: words light up with scroll */
  var st = $('#statement');
  st.innerHTML = st.textContent.trim().split(/\s+/).map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
  var spans = $$('span', st), ticking = false;
  function onScroll() {
    var r = st.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / (r.height + innerHeight * .3)));
    var n = reduce ? spans.length : Math.round(p * spans.length * 1.05);
    spans.forEach(function (s, i) { s.classList.toggle('on', i < n); });
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* counter */
  var cnt = $('#count');
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; cio.disconnect();
        var to = +cnt.dataset.to, t0 = performance.now();
        (function f(t) { var p = Math.min(1, (t - t0) / 1400); cnt.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
      });
    }, { threshold: .6 });
    cio.observe(cnt);
  }

  /* carousel */
  var rail = $('#rail');
  function step(d) { rail.scrollBy({ left: d * (rail.firstElementChild.offsetWidth + 14), behavior: reduce ? 'auto' : 'smooth' }); }
  $('#prev').addEventListener('click', function () { step(-1); });
  $('#next').addEventListener('click', function () { step(1); });

  /* screenwalk demo */
  var stage = $('#stage'), cv = $('#heat'), ctx = cv.getContext('2d'), pts = [], hint = $('#hint');
  function size() { var r = stage.getBoundingClientRect(); cv.width = r.width; cv.height = r.height; redraw(); }
  function dot(p) {
    var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 54);
    g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - 54, p.y - 54, 108, 108);
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); pts.forEach(dot); }
  var last = 0;
  stage.addEventListener('pointermove', function (e) {
    var now = performance.now(); if (now - last < 30) return; last = now;
    var r = stage.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (pts.length < 4000) { pts.push(p); dot(p); }
    if (hint) hint.style.opacity = 0;
  });
  var texts = {
    1: 'Look at these bodies however you want.',
    2: 'This is where you looked.',
    3: 'Now the bodies wear your gaze.'
  };
  function setStep(k) {
    stage.classList.remove('s1', 's2', 's3'); stage.classList.add('s' + k);
    $$('.steps button[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k == k); b.classList.toggle('next', +b.dataset.k === k + 1); });
    $('#reset').classList.toggle('next', k === 3);
    $('#walk').textContent = texts[k];
  }
  $$('.steps button[data-k]').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.dataset.k); }); });
  $('#reset').addEventListener('click', function () { pts = []; redraw(); if (hint) hint.style.opacity = 1; setStep(1); });
  addEventListener('resize', size); size(); setStep(1);
})();
