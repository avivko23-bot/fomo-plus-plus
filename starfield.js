/* Fomo++ starfield: stars fly toward the viewer through deep space, behind the whole page.
   One fixed <canvas id="space">. White, fomo blue and purple stars; the fast ones leave streaks.
   Reduced motion: a still field. Hidden tab: stops drawing. Phones: fewer stars, capped pixel ratio. */
(function () {
  var c = document.getElementById('space');
  if (!c || !c.getContext) return;
  var ctx = c.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  var COLORS = ['255,255,255', '255,255,255', '255,255,255', '174,184,255', '84,104,242', '155,140,250'];
  var N = phone ? 260 : 620, DEPTH = 1000, SPEED = phone ? 1.6 : 2.2;
  var w, h, cx, cy, dpr, stars = [], boost = 0, raf = 0, lastY = window.scrollY;

  function star(fresh) {
    return {
      x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2,
      z: fresh ? Math.random() * DEPTH : DEPTH,
      pz: 0, col: COLORS[(Math.random() * COLORS.length) | 0], s: .6 + Math.random() * .9
    };
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    w = c.clientWidth; h = c.clientHeight; cx = w / 2; cy = h * .42;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function project(s, z) {
    var k = 128 / z * Math.max(w, h) / 4;
    return [cx + s.x * k, cy + s.y * k];
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    var v = SPEED + boost; boost *= .92;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.pz = s.z; s.z -= v;
      if (s.z < 1) { stars[i] = star(false); continue; }
      var p = project(s, s.z), q = project(s, s.pz);
      if (p[0] < -50 || p[0] > w + 50 || p[1] < -50 || p[1] > h + 50) { stars[i] = star(false); continue; }
      var near = 1 - s.z / DEPTH, a = Math.min(1, near * 1.4), r = Math.max(.35, near * 2.2 * s.s);
      ctx.strokeStyle = 'rgba(' + s.col + ',' + a + ')';
      ctx.lineWidth = r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }
  function drawStill() {
    ctx.clearRect(0, 0, w, h);
    stars.forEach(function (s) {
      var p = project(s, s.z), near = 1 - s.z / DEPTH;
      ctx.fillStyle = 'rgba(' + s.col + ',' + Math.min(1, near * 1.4) + ')';
      ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(.4, near * 1.6 * s.s), 0, 6.283); ctx.fill();
    });
  }

  size();
  for (var i = 0; i < N; i++) stars.push(star(true));
  if (still) { drawStill(); window.addEventListener('resize', function () { size(); drawStill(); }); return; }

  window.addEventListener('resize', size);
  // scrolling gives the ship a little thrust
  window.addEventListener('scroll', function () {
    var y = window.scrollY; boost = Math.min(boost + Math.abs(y - lastY) * .04, 14); lastY = y;
  }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();
