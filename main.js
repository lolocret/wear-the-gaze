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

  /* step 3: the last avatar's clothes deform where the visitor looked */
  var lastImg = $('.stage__row img:last-child'), warp = document.createElement('canvas'), wctx = warp.getContext('2d'), base = null, mask = null, anim = 0, spots = [];
  warp.id = 'warp'; stage.insertBefore(warp, cv);
  function gazeSpots() {
    var sr = stage.getBoundingClientRect(), ir = lastImg.getBoundingClientRect(), cell = 36, bins = {}, out = [];
    pts.forEach(function (p) {
      var key = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell);
      (bins[key] = bins[key] || { n: 0, x: 0, y: 0 }); bins[key].n++; bins[key].x += p.x; bins[key].y += p.y;
    });
    Object.keys(bins).forEach(function (k) { var b = bins[k]; out.push({ n: b.n, x: b.x / b.n, y: b.y / b.n }); });
    out.sort(function (a, b) { return b.n - a.n; });
    out = out.slice(0, 9);
    var max = out.length ? out[0].n : 1;
    return out.map(function (o) {
      return { x: (((o.x % ir.width) + ir.width) % ir.width) / ir.width, y: Math.min(1, Math.max(0, o.y / sr.height)), w: o.n / max };
    });
  }
  function prepWarp() {
    var ir = lastImg.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    var s = Math.min(1, 440 / ir.height), W = Math.max(2, Math.round(ir.width * s)), H = Math.max(2, Math.round(ir.height * s));
    warp.width = W; warp.height = H;
    warp.style.cssText = 'inset:auto;left:' + (ir.left - sr.left) + 'px;top:' + (ir.top - sr.top) + 'px;width:' + ir.width + 'px;height:' + ir.height + 'px';
    var b = document.createElement('canvas'); b.width = W; b.height = H; var bc = b.getContext('2d');
    var g = bc.createLinearGradient(0, 0, W * .35, H); g.addColorStop(0, '#f6c7e6'); g.addColorStop(1, '#cfe3f7');
    bc.fillStyle = g; bc.fillRect(0, 0, W, H);
    var pad = 10 * s, iw = lastImg.naturalWidth || W, ih = lastImg.naturalHeight || H, f = Math.min((W - 2 * pad) / iw, (H - 2 * pad) / ih);
    bc.drawImage(lastImg, (W - iw * f) / 2, (H - ih * f) / 2, iw * f, ih * f);
    base = bc.getImageData(0, 0, W, H);
    /* clothing mask: opaque pixels of the character that are not skin or hair (clothes, gloves, boots, straps) */
    var ic = document.createElement('canvas'); ic.width = W; ic.height = H; var icx = ic.getContext('2d');
    icx.drawImage(lastImg, (W - iw * f) / 2, (H - ih * f) / 2, iw * f, ih * f);
    var px = icx.getImageData(0, 0, W, H).data, top = H, bot = 0, i, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 40) { if (y < top) top = y; if (y > bot) bot = y; }
    var cut = top + 0.16 * (bot - top);
    mask = new Uint8Array(W * H);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = (y * W + x) * 4;
      if (px[i + 3] < 40 || y < cut) continue;
      var r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0, hue = 0;
      if (mx !== mn) { var d = mx - mn; hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hue *= 60; if (hue < 0) hue += 360; }
      var skin = hue >= 0 && hue <= 50 && s >= 0.12 && s <= 0.8 && v > 0.42;
      if (!skin) mask[y * W + x] = 1;
    }
  }
  function drawWarp(t, e) {
    var W = warp.width, H = warp.height, src = base.data, out = wctx.createImageData(W, H), dst = out.data, n = spots.length;
    var R = Math.max(W, H);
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
    wctx.putImageData(out, 0, 0);
  }
  function runWarp() {
    cancelAnimationFrame(anim);
    spots = gazeSpots();
    stage.classList.toggle('nowarp', spots.length < 3);
    if (spots.length < 3) { warp.style.opacity = 0; return; }
    if (!lastImg.complete || !lastImg.naturalWidth) { lastImg.addEventListener('load', runWarp, { once: true }); return; }
    prepWarp(); warp.style.opacity = '';
    var t0 = performance.now(), dur = reduce ? 0 : 2600;
    (function frame(now) {
      var t = (now - t0) / 1000, e = dur ? Math.min(1, (now - t0) / dur) : 1; e = e * e * (3 - 2 * e);
      drawWarp(t, e);
      if (e < 1 && stage.classList.contains('s3')) anim = requestAnimationFrame(frame);
      else if (stage.classList.contains('s3')) drawWarp(t, 1);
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
})();
