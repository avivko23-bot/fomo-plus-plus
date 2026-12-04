/* Emerald Noir · motion.js: the site's motion layer as one framework-free script (from site/assets/js/app.js).
   Load it with `defer` at the end of <body>. It pairs with emerald-noir.css and with the inline head script in head-snippet.html.
   What it does:
     .reveal                 rises into place when it scrolls into view (stagger with style="--d:.06s")
     [data-count="250"]      counts up from 0 (data-pre="$", data-suf="K", data-dec="1")
     svg[data-chart]         draws a deterministic candle chart (art, not data) and animates it in (data-seed, data-n, data-drift, data-h, data-color)
     [data-tilt]             tilts toward the pointer (desktop only)
     video[data-lazy-video]  loads its <source data-src> only when on screen, never on reduced motion or save-data
     infinite animations     pause while off screen (.anim-off)
   Reduced motion: everything shows at once and nothing moves. */
(function () {
  window.OM_APP = true; // the head script un-hides reveals if this never arrives
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;

  /* ---------- candle charts: seeded, so the same chart draws every time ---------- */
  function rng(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function chart(svg) {
    var seed = +svg.dataset.seed || 7, n = +svg.dataset.n || 60, drift = +(svg.dataset.drift || .42), color = svg.dataset.color || 'var(--signal)';
    var W = 1000, H = +svg.dataset.h || 560, r = rng(seed), p = 50, cs = [];
    for (var i = 0; i < n; i++) { var o = p, c = p + (r() - drift) * 9, h = Math.max(o, c) + r() * 4, l = Math.min(o, c) - r() * 4; cs.push({ o: o, c: c, h: h, l: l }); p = c; }
    var hi = Math.max.apply(null, cs.map(function (x) { return x.h; })), lo = Math.min.apply(null, cs.map(function (x) { return x.l; }));
    var pad = H * .08, y = function (v) { return H - pad - (v - lo) / (hi - lo) * (H - pad * 2); }, bw = W / n, out = '', pts = [];
    for (var g = 0; g < 6; g++) { var gy = pad + g * (H - pad * 2) / 5; out += '<line x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '" stroke="#fff" stroke-opacity=".05"/>'; }
    cs.forEach(function (x, i) {
      var cx = i * bw + bw / 2, up = x.c >= x.o, col = up ? color : '#4E6158';
      out += '<line class="w" style="--i:' + i + '" x1="' + cx + '" x2="' + cx + '" y1="' + y(x.h) + '" y2="' + y(x.l) + '" stroke="' + col + '" stroke-opacity=".75"/>';
      out += '<rect class="c" style="--i:' + i + '" x="' + (cx - bw * .32) + '" y="' + y(Math.max(x.o, x.c)) + '" width="' + bw * .64 + '" height="' + Math.max(2, Math.abs(y(x.o) - y(x.c))) + '" rx="1.5" fill="' + col + '" fill-opacity=".8"/>';
      pts.push(cx.toFixed(1) + ',' + y(x.c).toFixed(1));
    });
    if (svg.dataset.line !== 'off') out += '<path class="line" d="M' + pts.join(' L') + '" fill="none" stroke="' + color + '" stroke-opacity=".55" stroke-width="2"/>';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = out;
    var path = svg.querySelector('path.line'); if (path) svg.style.setProperty('--len', Math.ceil(path.getTotalLength ? path.getTotalLength() : 2000));
    svg.classList.add('draw');
  }

  /* ---------- count-up: an ease-out cubic over 1.4 s ---------- */
  function countUp(el) {
    var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    var fmt = function (v) { return pre + Number(v.toFixed(dec)).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; };
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = null, dur = 1400;
    function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }

  /* ---------- reveals, counters, charts, and pausing what's off screen ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        if (e.target.dataset.count) countUp(e.target);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    $$('.reveal, [data-count]').forEach(function (el) { io.observe(el); });
    // charts are drawn just before they scroll into view, then the reveal observer plays their draw-in
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; co.unobserve(e.target); chart(e.target); io.observe(e.target); });
    }, { rootMargin: '400px 0px' });
    $$('svg[data-chart]').forEach(function (el) { co.observe(el); });
    // infinite animations (spinning borders, pulses, floating renders, the orbit) run only while on screen
    var ao = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('anim-off', !e.isIntersecting); }); });
    $$('.r3d.float, .orbit, .spin-card, .glow-pill, .sheen-text, .live-dot, .status i, .topbar .dot').forEach(function (el) { ao.observe(el); });
  } else {
    $$('svg[data-chart]').forEach(chart);
    $$('.reveal, svg.draw').forEach(function (el) { el.classList.add('in'); });
    $$('[data-count]').forEach(countUp);
  }

  /* ---------- 3D: lazy loop videos and pointer tilt ---------- */
  $$('video[data-lazy-video]').forEach(function (v) {
    if (reduce || saveData) { v.removeAttribute('autoplay'); return; } // the poster still shows the render
    var go = function () { $$('source[data-src]', v).forEach(function (s) { s.src = s.dataset.src; }); v.load(); var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); };
    // after the page settles: requestIdleCallback takes an options object (a bare number throws in Chrome and Firefox)
    var later = function (f) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 400); };
    if ('IntersectionObserver' in window) { var vo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { vo.disconnect(); later(go); } }); vo.observe(v); } else go();
  });
  if (!reduce && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('[data-tilt]').forEach(function (el) {
      var raf = 0;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { el.style.transform = 'perspective(1100px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) translateZ(0)'; });
      });
      el.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); el.style.transform = ''; });
    });
  }

  /* ---------- sticky phone CTA: shows once the hero has scrolled away ---------- */
  var sticky = document.querySelector('.sticky-cta'), hero = document.querySelector('[data-hero]');
  if (sticky && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { sticky.classList.toggle('show', !es[0].isIntersecting); }).observe(hero);
  }

  /* ---------- toast ---------- */
  var toastEl;
  window.toast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(window.toast.t); window.toast.t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  };
})();
