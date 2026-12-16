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

  /* step 3: the clothes of two avatars (Lara 1996, Quiet) deform where the visitor looked */
  var imgs = $$('.stage__row img'), warpers = [], anim = 0;
  function makeWarper(img, kind) {
    var c = document.createElement('canvas'); c.className = 'warp'; stage.insertBefore(c, cv);
    return { img: img, kind: kind, cv: c, ctx: c.getContext('2d'), base: null, mask: null, spots: [] };
  }
  warpers.push(makeWarper(imgs[0], 'lara'), makeWarper(imgs[imgs.length - 1], 'quiet'));
  function hsv(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx ? d / mx : 0, mx / 255];
  }
  function gazeSpots(w) {
    var sr = stage.getBoundingClientRect(), ir = w.img.getBoundingClientRect(), cell = 36, bins = {}, out = [], sel = [];
    var l = ir.left - sr.left, r = l + ir.width;
    pts.forEach(function (p) { if (p.x >= l && p.x < r) sel.push({ x: p.x - l, y: p.y }); });
    if (sel.length < 3) sel = pts.map(function (p) { return { x: (((p.x % ir.width) + ir.width) % ir.width), y: p.y }; });
    sel.forEach(function (p) {
      var key = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell);
      (bins[key] = bins[key] || { n: 0, x: 0, y: 0 }); bins[key].n++; bins[key].x += p.x; bins[key].y += p.y;
    });
    Object.keys(bins).forEach(function (k) { var q = bins[k]; out.push({ n: q.n, x: q.x / q.n, y: q.y / q.n }); });
    out.sort(function (a, b) { return b.n - a.n; });
    out = out.slice(0, 9);
    var max = out.length ? out[0].n : 1;
    return out.map(function (o) { return { x: Math.min(1, Math.max(0, o.x / ir.width)), y: Math.min(1, Math.max(0, o.y / sr.height)), w: o.n / max }; });
  }
  function prepWarp(w) {
    var img = w.img, ir = img.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    var s = Math.min(1, 440 / ir.height), W = Math.max(2, Math.round(ir.width * s)), H = Math.max(2, Math.round(ir.height * s));
    w.cv.width = W; w.cv.height = H;
    w.cv.style.cssText = 'inset:auto;left:' + (ir.left - sr.left) + 'px;top:' + (ir.top - sr.top) + 'px;width:' + ir.width + 'px;height:' + ir.height + 'px';
    var iw = img.naturalWidth || W, ih = img.naturalHeight || H, dx, dy, dw, dh;
    var b = document.createElement('canvas'); b.width = W; b.height = H; var bc = b.getContext('2d');
    if (w.kind === 'quiet') {
      var g = bc.createLinearGradient(0, 0, W * .35, H); g.addColorStop(0, '#f6c7e6'); g.addColorStop(1, '#cfe3f7');
      bc.fillStyle = g; bc.fillRect(0, 0, W, H);
      var pad = 10 * s, f = Math.min((W - 2 * pad) / iw, (H - 2 * pad) / ih);
      dw = iw * f; dh = ih * f; dx = (W - dw) / 2; dy = (H - dh) / 2;
    } else {
      var f2 = Math.max(W / iw, H / ih); dw = iw * f2; dh = ih * f2; dx = (W - dw) * 0.56; dy = (H - dh) * 0.5;
    }
    bc.drawImage(img, dx, dy, dw, dh);
    w.base = bc.getImageData(0, 0, W, H);
    var ic = document.createElement('canvas'); ic.width = W; ic.height = H; var icx = ic.getContext('2d');
    icx.drawImage(img, dx, dy, dw, dh);
    var px = icx.getImageData(0, 0, W, H).data, top = H, bot = 0, i, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 40) { if (y < top) top = y; if (y > bot) bot = y; }
    var cut = top + 0.16 * (bot - top), mask = new Uint8Array(W * H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = (y * W + x) * 4;
      if (px[i + 3] < 40) continue;
      var q = hsv(px[i], px[i + 1], px[i + 2]), hue = q[0], sat = q[1], val = q[2], on = false;
      if (w.kind === 'quiet') {
        var skin = hue <= 50 && sat >= 0.12 && sat <= 0.8 && val > 0.42;
        on = y >= cut && !skin;
      } else {
        var u = (x - dx) / dw, v = (y - dy) / dh;
        if (u > 0.39 && u < 0.66 && v > 0.27 && v < 0.93) {
          var tank = sat < 0.32 && val > 0.5, dark = val < 0.3, shorts = hue >= 28 && hue <= 55 && sat > 0.45 && val > 0.22 && val < 0.6, gold = hue >= 38 && hue <= 55 && sat > 0.7 && val > 0.5;
          on = tank || dark || shorts || gold;
        }
      }
      if (on) mask[y * W + x] = 1;
    }
    w.mask = mask;
  }
  function drawWarp(w, t, e) {
    var W = w.cv.width, H = w.cv.height, src = w.base.data, mask = w.mask, out = w.ctx.createImageData(W, H), dst = out.data, spots = w.spots, n = spots.length, R = Math.max(W, H);
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var sx = x, sy = y;
        for (var i = 0; i < n; i++) {
          var sp = spots[i], dx = x - sp.x * W, dy = y - sp.y * H, r = R * (0.12 + 0.12 * sp.w), d2 = dx * dx + dy * dy;
          if (d2 < r * r) {
            var d = Math.sqrt(d2) || 1, f = 1 - d2 / (r * r), k = (0.24 + 0.32 * sp.w) * e * f;
            sx -= dx * k; sy -= dy * k;
            var rip = Math.sin(d * 0.16 - t * 5) * 3 * f * e;
            sx += dx / d * rip; sy += dy / d * rip;
          }
        }
        sx = sx < 0 ? 0 : sx > W - 1 ? W - 1 : sx; sy = sy < 0 ? 0 : sy > H - 1 ? H - 1 : sy;
        if (!mask[y * W + x] || !mask[(sy | 0) * W + (sx | 0)]) { sx = x; sy = y; }
        var x0 = sx | 0, y0 = sy | 0, x1 = x0 + 1 < W ? x0 + 1 : x0, y1 = y0 + 1 < H ? y0 + 1 : y0, fx = sx - x0, fy = sy - y0, o = (y * W + x) * 4;
        for (var c = 0; c < 4; c++) {
          var a = src[(y0 * W + x0) * 4 + c], b2 = src[(y0 * W + x1) * 4 + c], c2 = src[(y1 * W + x0) * 4 + c], d3 = src[(y1 * W + x1) * 4 + c];
          dst[o + c] = (a * (1 - fx) + b2 * fx) * (1 - fy) + (c2 * (1 - fx) + d3 * fx) * fy;
        }
      }
    }
    w.ctx.putImageData(out, 0, 0);
  }
  function runWarp() {
    cancelAnimationFrame(anim);
    var ready = warpers.every(function (w) { return w.img.complete && w.img.naturalWidth; });
    if (!ready) { imgs[0].addEventListener('load', runWarp, { once: true }); imgs[imgs.length - 1].addEventListener('load', runWarp, { once: true }); return; }
    var any = false;
    warpers.forEach(function (w) { w.spots = pts.length >= 3 ? gazeSpots(w) : []; w.active = w.spots.length >= 3; if (w.active) { prepWarp(w); any = true; } w.cv.style.opacity = w.active ? '' : 0; });
    stage.classList.toggle('nowarp', !any);
    stage.classList.toggle('warp-lara', warpers[0].active);
    stage.classList.toggle('warp-quiet', warpers[1].active);
    if (!any) return;
    var t0 = performance.now(), dur = reduce ? 0 : 2600;
    (function frame(now) {
      var t = (now - t0) / 1000, e = dur ? Math.min(1, (now - t0) / dur) : 1; e = e * e * (3 - 2 * e);
      warpers.forEach(function (w) { if (w.active) drawWarp(w, t, e); });
      if (e < 1 && stage.classList.contains('s3')) anim = requestAnimationFrame(frame);
      else if (stage.classList.contains('s3')) warpers.forEach(function (w) { if (w.active) drawWarp(w, t, 1); });
    })(t0);
  }
  var texts = {
    1: 'Look at these bodies however you want.',
    2: 'This is where you looked.',
    3: 'Now the clothes deform under your gaze.'
  };
  function setStep(k) {
    stage.classList.remove('s1', 's2', 's3'); stage.classList.add('s' + k);
    $$('.steps button[data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k == k); b.classList.toggle('next', +b.dataset.k === k + 1); });
    $('#reset').classList.toggle('next', k === 3);
    $('#walk').textContent = texts[k];
    if (k === 3) { if (pts.length < 3) $('#walk').textContent = 'Move your cursor over the bodies first, then come back.'; runWarp(); } else { cancelAnimationFrame(anim); }
  }
  $$('.steps button[data-k]').forEach(function (b) { b.addEventListener('click', function () { setStep(+b.dataset.k); }); });
  $('#reset').addEventListener('click', function () { pts = []; redraw(); if (hint) hint.style.opacity = 1; setStep(1); });
  addEventListener('resize', size); size(); setStep(1);

  /* Comme des Garcons: auto-scrolling images + lightbox gallery */
  var car = $('.cdg-car'), cimgs = car ? $$('.cdg-car img') : [], ci = 0, lb = $('#lb'), lbi = lb && lb.querySelector('img'), gi = 0;
  function showCar(i) { cimgs.forEach(function (m, k) { m.classList.toggle('on', k === i); }); ci = i; }
  if (cimgs.length) { showCar(0); if (!reduce) setInterval(function () { showCar((ci + 1) % cimgs.length); }, 2600); }
  function lbShow(i) { gi = (i + cimgs.length) % cimgs.length; lbi.src = cimgs[gi].getAttribute('src'); lbi.alt = cimgs[gi].alt; }
  function lbOpen(i) { lbShow(i); lb.hidden = false; requestAnimationFrame(function () { lb.classList.add('on'); }); }
  function lbClose() { lb.hidden = true; lb.classList.remove('on'); }
  if (lb && cimgs.length) {
    car.addEventListener('click', function () { lbOpen(ci); });
    car.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(ci); } });
    $$('.lbtn').forEach(function (b) { b.addEventListener('click', function () { lbOpen(0); }); });
    lb.addEventListener('click', function (e) { if (e.target.closest('.lbp')) lbShow(gi - 1); else if (e.target.closest('.lbn')) lbShow(gi + 1); else lbClose(); });
    addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(gi - 1); else if (e.key === 'ArrowRight') lbShow(gi + 1); });
  }
})();
