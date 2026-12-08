(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* reveal on scroll */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* scrubbed statement: words light up with scroll */
  var st = $('#statement');
  var words = st.textContent.trim().split(/\s+/);
  st.innerHTML = words.map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
  var spans = $$('span', st);

  /* counter */
  var cnt = $('#count'), counted = false;
  function runCount() {
    if (counted) return; counted = true;
    var to = +cnt.dataset.to, t0 = performance.now(), dur = reduce ? 1 : 1400;
    (function f(t) { var p = Math.min(1, (t - t0) / dur); cnt.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  cnt.textContent = '571';
  var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { cnt.textContent = '0'; runCount(); cio.disconnect(); } });
  }, { threshold: .6 }) : null;
  if (cio) cio.observe(cnt);

  /* scroll: progress bar, nav steps, parallax, statement */
  var prog = $('#progress'), links = $$('#steps a'), secs = $$('[data-sec]'), imgs = $$('.collage img'), ticking = false;
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
    var cur = -1;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * .45) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('on', i === cur); a.classList.toggle('seen', i < cur); });
    if (!reduce) imgs.forEach(function (im) { im.style.transform = 'translateY(' + (-scrollY * parseFloat(im.dataset.speed)) + 'px)'; });
    var r = st.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / (r.height + innerHeight * .3)));
    var n = reduce ? spans.length : Math.round(p * spans.length * 1.05);
    spans.forEach(function (s, i) { s.classList.toggle('on', i < n); });
    ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* references */
  var refs = [
    { k: 'Mulvey', kind: 'Theory', t: 'Laura Mulvey, "Visual Pleasure and Narrative Cinema"', y: '1975', p: 'Gives me the concept of the male gaze. I ask what happens when the image can look back.' },
    { k: 'Creed', kind: 'Theory', t: 'Barbara Creed, The Monstrous-Feminine', y: '1993', p: 'Shows how female bodies are made monstrous. I want to use monstrosity as a chosen outfit.' },
    { k: 'Boellstorff', kind: 'Theory · method', t: 'Tom Boellstorff, Coming of Age in Second Life', y: '2008', p: 'Treats virtual lives as real, and gives me a method: observing people through their avatars.' },
    { k: 'Comme des Garçons', kind: 'Practice', t: 'Comme des Garçons, Body Meets Dress, Dress Meets Body', y: '1997', p: 'Padding deforms the silhouette. Clothing can disrupt the gaze without hiding the body.' },
    { k: 'Harriet Davey', kind: 'Practice', t: 'Harriet Davey, 3D avatars', y: '', p: 'Turns character-creation tools into alien bodies that challenge male-dominated game aesthetics.' }
  ];
  var seg = $('#seg'), panel = $('#panel');
  function show(i) {
    var r = refs[i];
    $$('button', seg).forEach(function (b, j) { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', i === j); });
    panel.innerHTML = '<div><span class="kind">' + r.kind + '</span><h3>' + r.t + '</h3>' + (r.y ? '<p class="yr">' + r.y + '</p>' : '') + '</div><div><p class="why">Why it matters to my project</p><p>' + r.p + '</p></div>';
  }
  refs.forEach(function (r, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = '3.' + (i + 1) + '  ' + r.k;
    b.addEventListener('click', function () { show(i); }); seg.appendChild(b);
  });
  show(0);

  /* carousel */
  var rail = $('#rail');
  function step(d) { rail.scrollBy({ left: d * (rail.firstElementChild.offsetWidth + 18), behavior: reduce ? 'auto' : 'smooth' }); }
  $('#prev').addEventListener('click', function () { step(-1); });
  $('#next').addEventListener('click', function () { step(1); });

  /* screenwalk demo */
  var stage = $('#stage'), cv = $('#heat'), ctx = cv.getContext('2d'), pts = [], hint = $('#hint');
  function size() { var r = stage.getBoundingClientRect(); cv.width = r.width; cv.height = r.height; redraw(); }
  function dot(p) {
    var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 54);
    g.addColorStop(0, 'rgba(140,100,255,.34)'); g.addColorStop(.5, 'rgba(90,120,255,.14)'); g.addColorStop(1, 'rgba(90,120,255,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - 54, p.y - 54, 108, 108);
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); pts.forEach(dot); }
  var last = 0;
  stage.addEventListener('pointermove', function (e) {
    var now = performance.now(); if (now - last < 30) return; last = now;
    var r = stage.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (pts.length < 4000) { pts.push(p); dot(p); }
    hint.style.opacity = 0;
  });
  var texts = {
    1: '1 · Move over the timeline. Your cursor is the viewer’s eye, and everything you look at is recorded.',
    2: '2 · The heatmap shows where your gaze lingered. Notice which bodies and which parts you stayed on.',
    3: '3 · The last avatar turns and looks back. This is the moment the viewer sees their own gaze.'
  };
  function setStep(k) {
    stage.classList.remove('s1', 's2', 's3'); stage.classList.add('s' + k);
    $$('.steps3 button[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k == k); });
    $('#walkText').textContent = texts[k];
  }
  $$('.steps3 button[data-k]').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.dataset.k); }); });
  $('#reset').addEventListener('click', function () { pts = []; redraw(); hint.style.opacity = 1; setStep(1); });
  addEventListener('resize', size); size(); setStep(1);
})();
