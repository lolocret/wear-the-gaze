/* Main page only: staggered cards, reading progress, current section in the bar. */
(function () {
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var nav = document.querySelector('.nav'), bar = nav.querySelector('.bar');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    all('.refs,.grid,.cards,.nsteps').forEach(function (box) {
      box.classList.add('stag');
      var columns = !box.classList.contains('refs');
      Array.prototype.forEach.call(box.children, function (el, i) { el.style.setProperty('--i', columns ? i % 4 : 0); io.observe(el); });
    });
  }
  var links = all('.nav a[href^="#"]').slice(1);
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    var cur = null;
    links.forEach(function (a) { var t = document.querySelector(a.getAttribute('href')); if (t && t.getBoundingClientRect().top < innerHeight * .4) cur = a; });
    links.forEach(function (a) { a.classList.toggle('cur', a === cur); });
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
})();
