/* fomo++ background: a calm deep-space drift, easy on the eyes.
   Three parallax layers of small stars drift slowly and twinkle softly; a faint shooting star now and then.
   Nothing rushes at the viewer and scrolling changes nothing. Reduced motion: a still field.
   Hidden tab: paused. Phones: fewer stars and a capped pixel ratio. */
(function () {
  var c = document.getElementById('space');
  if (!c || !c.getContext) return;
  var ctx = c.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  var COLORS = ['255,255,255', '255,255,255', '255,255,255', '214,218,255', '174,184,255', '155,140,250'];
  var LAYERS = [                                   // far, middle, near
    { n: phone ? 45 : 110, sp: .012, r: .45, a: .32 },
    { n: phone ? 45 : 100, sp: .024, r: .7,  a: .45 },
    { n: phone ? 18 : 42,  sp: .045, r: 1.05, a: .6 }
  ];
  var w, h, dpr, stars = [], raf = 0, shoot = null, wait = 600;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    w = c.clientWidth; h = c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function build() {
    stars = [];
    LAYERS.forEach(function (L, li) {
      for (var i = 0; i < L.n; i++) stars.push({
        x: Math.random() * w, y: Math.random() * h, li: li,
        r: L.r * rnd(.7, 1.3), a: L.a * rnd(.6, 1.15),
        col: COLORS[(Math.random() * COLORS.length) | 0],
        ph: Math.random() * 6.283, tw: rnd(.25, .8)      // twinkle phase and speed (slow)
      });
    });
  }
  function paint(t) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = s.a * (.7 + .3 * Math.sin(s.ph + t * .001 * s.tw));
      ctx.fillStyle = 'rgba(' + s.col + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
  }
  function drift() {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], v = LAYERS[s.li].sp * 10;
      s.x -= v * .55; s.y += v * .25;
      if (s.x < -3) s.x = w + 3;
      if (s.y > h + 3) s.y = -3;
    }
  }
  function meteor() {
    if (!shoot) {
      if (--wait <= 0) { shoot = { x: rnd(w * .35, w * 1.05), y: rnd(-20, h * .35), k: 0 }; wait = rnd(900, 1800); }
      return;
    }
    shoot.k++;
    var len = Math.min(shoot.k * 4, 110), hx = shoot.x - shoot.k * 4.2, hy = shoot.y + shoot.k * 1.7;
    var fade = shoot.k > 55 ? Math.max(0, 1 - (shoot.k - 55) / 25) : 1;
    var g = ctx.createLinearGradient(hx, hy, hx + len, hy - len * .4);
    g.addColorStop(0, 'rgba(226,230,255,' + (.42 * fade).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(174,184,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + len, hy - len * .4); ctx.stroke();
    if (shoot.k > 80) shoot = null;
  }
  function frame(t) { paint(t); drift(); meteor(); raf = requestAnimationFrame(frame); }

  size(); build();
  if (reduce) {
    paint(0);
    window.addEventListener('resize', function () { size(); build(); paint(0); });
    return;
  }
  window.addEventListener('resize', function () { size(); build(); });
  document.addEventListener('visibilitychange', function () {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();
