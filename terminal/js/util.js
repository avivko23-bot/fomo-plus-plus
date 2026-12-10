/* Fomo+ terminal · utilities: seeded randomness, number formatting, escaping, svg charts, avatars, logos. */
(function () {
  'use strict';
  const U = {};
  window.U = U;

  // ---- seeded randomness (mulberry32) and string hashing, so generated data is stable between reloads ----
  U.hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  U.rng = (seed) => { let a = typeof seed === 'number' ? seed : U.hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  U.pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  U.range = (r, a, b) => a + r() * (b - a);
  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- escaping ----
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  U.e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  // ---- number formatting: $303.7k, $1.49m, $4.87b ----
  U.compact = (n, d) => {
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(d == null ? 2 : d) + 'b';
    if (a >= 1e6) return (n / 1e6).toFixed(d == null ? (a >= 1e8 ? 1 : 2) : d).replace(/\.0+$/, '') + 'm';
    if (a >= 1e3) return (n / 1e3).toFixed(d == null ? 1 : d) + 'k';
    return a >= 100 ? Math.round(n).toString() : (Math.round(n * 10) / 10).toString();
  };
  U.usd = (n, opt) => {
    opt = opt || {};
    if (n == null || isNaN(n)) return '—';
    const sign = opt.sign ? (n > 0 ? '+' : n < 0 ? '-' : '') : (n < 0 ? '-' : '');
    const a = Math.abs(n);
    let body;
    if (a >= 1000) body = U.compact(a, opt.d);
    else if (a >= 100 || opt.int) body = Math.round(a).toString();
    else body = a.toFixed(a >= 10 ? 1 : 2).replace(/\.0$/, '');
    if (opt.cents && a < 1000) body = a.toFixed(2);
    return sign + '$' + body;
  };
  U.price = (p) => {
    if (p == null || isNaN(p)) return '—';
    if (p >= 1000) return '$' + p.toLocaleString('en-US', { maximumFractionDigits: p >= 10000 ? 0 : 1 });
    if (p >= 1) return '$' + p.toFixed(p >= 100 ? 2 : p >= 10 ? 3 : 4);
    if (p === 0) return '$0';
    const z = Math.max(0, -Math.floor(Math.log10(p)) - 1);
    return '$' + p.toFixed(Math.min(z + 3, 12));
  };
  U.pct = (n, opt) => {
    if (n == null || isNaN(n)) return '—';
    const a = Math.abs(n);
    const body = a >= 100 ? Math.round(a).toString() : a.toFixed(1);
    return (n > 0 ? '+' : n < 0 ? (opt && opt.minus ? '−' : '-') : '') + body + '%';
  };
  U.roi = (n) => (n == null ? '' : (n > 0 ? '+' : n < 0 ? '−' : '') + Math.round(Math.abs(n)) + '%');
  U.cls = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : '');
  U.int = (n) => (n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-US'));
  U.count = (n) => (n == null || isNaN(n) ? '—' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n)));
  U.ago = (t) => {
    const s = Math.max(1, Math.round((Date.now() - t) / 1000));
    if (s < 60) return s + 's';
    const m = Math.round(s / 60); if (m < 60) return m + 'm';
    const h = Math.round(m / 60); if (h < 24) return h + 'h';
    const d = Math.round(h / 24); if (d < 30) return d + 'd';
    return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase();
  };
  U.hold = (mins) => (mins == null || isNaN(mins) ? '—' : mins >= 1440 ? (mins / 1440).toFixed(1).replace(/\.0$/, '') + ' d' : mins < 1 ? Math.round(mins * 60) + ' s' : mins < 60 ? Math.round(mins) + ' min' : (mins / 60).toFixed(mins < 600 ? 1 : 0).replace(/\.0$/, '') + ' h');
  U.short = (a) => (a && a.length > 12 ? a.slice(0, a.startsWith('0x') ? 6 : 4) + '…' + a.slice(-4) : a);
  U.day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase();

  // ---- local storage ----
  U.load = (k, d) => { try { const v = localStorage.getItem('fp.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  U.save = (k, v) => { try { localStorage.setItem('fp.' + k, JSON.stringify(v)); } catch (_) {} };

  // ---- svg ----
  let uid = 0; U.uid = (p) => (p || 'u') + (++uid).toString(36);
  // points scaled into a w×h box (with top/bottom padding)
  U.scale = (vals, w, h, pad) => {
    pad = pad == null ? 4 : pad;
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    return vals.map((v, i) => [vals.length === 1 ? w : (i / (vals.length - 1)) * w, pad + (1 - (v - min) / span) * (h - pad * 2)]);
  };
  U.line = (pts) => pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  U.smooth = (pts) => { // catmull-rom → bezier, for soft curves
    if (pts.length < 3) return 'M' + pts.map((p) => p.join(',')).join('L');
    let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  };
  U.spark = (vals, opt) => {
    opt = opt || {};
    const w = opt.w || 120, h = opt.h || 44;
    if (!vals || vals.length < 2) return '';
    const up = opt.color ? null : vals[vals.length - 1] >= vals[0];
    const c = opt.color || (up ? '#5EE49A' : '#FB7D7D');
    const pts = U.scale(vals, w, h, opt.pad);
    const l = U.line(pts);
    return '<svg class="' + (opt.cls || 'tok-spark') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      (opt.fill === false ? '' : '<polygon points="0,' + h + ' ' + l + ' ' + w + ',' + h + '" fill="' + c + '" opacity=".16"/>') +
      '<polyline points="' + l + '" fill="none" stroke="' + c + '" stroke-width="' + (opt.sw || 2) + '" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  };
  U.area = (vals, opt) => { // gradient area chart with smooth line and a glowing end dot
    opt = opt || {};
    const w = opt.w || 600, h = opt.h || 150, id = U.uid('ag'), c = opt.color || '#5EE49A';
    const pts = U.scale(vals, w, h, opt.pad == null ? 10 : opt.pad);
    const d = opt.step ? 'M' + pts.map((p) => p.join(',')).join('L') : U.smooth(pts);
    const last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity="' + (opt.op || .3) + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + d + 'L' + w + ',' + h + 'L0,' + h + 'Z" fill="url(#' + id + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (opt.sw || 2) + '" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"' + (opt.dash ? ' stroke-dasharray="2 5"' : '') + '/>' +
      (opt.dot ? '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="4" fill="' + c + '" vector-effect="non-scaling-stroke"><animate attributeName="opacity" values="1;.4;1" dur="2s" repeatCount="indefinite"/></circle>' : '') + '</svg>' +
      (opt.hdot ? '<i class="cdot" style="left:' + (last[0] / w * 100).toFixed(2) + '%;top:' + (last[1] / h * 100).toFixed(2) + '%;--dc:' + c + '"></i>' : '');
  };
  U.gauge = (v, size) => (v == null ? '<span class="fade">—</span>' : U.gauge0(v, size));
  U.gauge0 = (v, size) => {
    const id = U.uid('gg'), w = size || 62, hh = Math.round(w * .6);
    return '<span class="gauge' + (v >= 60 ? ' glow' : '') + '" style="width:' + w + 'px;height:' + hh + 'px"><svg viewBox="0 0 64 38"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="6" y1="0" x2="58" y2="0"><stop offset="0" stop-color="#5A58E8"/><stop offset="1" stop-color="#C4C2FF"/></linearGradient></defs>' +
      '<path d="M6 33 A26 26 0 0 1 58 33" fill="none" stroke="rgba(150,160,255,.14)" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M6 33 A26 26 0 0 1 58 33" fill="none" stroke="url(#' + id + ')" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="' + v + ' 100"/></svg><b class="num" style="font-size:' + Math.round(w * .3) + 'px">' + v + '</b></span>';
  };
  // random-walk series with a target drift, for trader curves
  U.walk = (seed, n, drift, vol, shape) => {
    const r = U.rng(seed); const out = []; let v = 0;
    for (let i = 0; i < n; i++) {
      let step = (r() - .45) * vol + drift / n;
      if (shape === 'jump' && r() < .06) step += drift * U.range(r, .15, .45);
      if (shape === 'flat' && r() < .5) step = 0;
      v += step; out.push(v);
    }
    const end = out[n - 1] || 1, k = end ? drift / end : 1; // land on the drift exactly
    return out.map((x, i) => (shape ? x : x * .6 + (drift * i / (n - 1)) * .4) * (shape ? k : 1));
  };

  // ---- avatars: the Fomo+ eyes mark on a gradient tile, seeded per handle ----
  const EYES = 'M35.873 38.374L16.207 38.374A25.824 20.578 -55.904 0 1 52.974 34.463A25.824 20.578 -55.904 1 1 47.026 65.537A25.824 20.578 -55.904 0 1 11.776 61.691L29.227 61.691ZM49.836 38.374L71.339 38.374L64.693 61.691L45.405 61.691A25.824 20.578 -55.904 0 1 49.836 38.374Z';
  U.EYES = EYES;
  const PAL = [ // [bg0, bg1, mark]
    ['#5457f5', '#2b2db8', '#ffffff'], ['#060510', '#1a1f4d', '#7f9bff'], ['#eef1ff', '#c7d0ff', '#4245e0'], ['#0b2620', '#145243', '#9ff5d1'],
    ['#10140a', '#2a3510', '#d4ff5b'], ['#14161d', '#2c303d', '#ffffff'], ['#c7d0ff', '#8f9bff', '#0b0d13'], ['#2a0f3a', '#6b2a8f', '#f0b8ff'],
    ['#ff9a3c', '#ffcf6b', '#1b1205'], ['#071a2b', '#0f4a5c', '#7ef0e0'], ['#0a4bff', '#00b3ff', '#ffffff'], ['#1d1405', '#4d3307', '#ffcf6b'],
    ['#2b1650', '#5457f5', '#ffd6a5'], ['#170a2e', '#47208a', '#c4a8ff'], ['#3a0f1e', '#8f2a4d', '#ffc4d6'], ['#0a2a14', '#1f6b3a', '#b8ffcf']
  ];
  U.PAL = PAL;
  U.avatarSvg = (seed) => {
    const r = U.rng('av' + seed), p = PAL[Math.floor(r() * PAL.length)], id = U.uid('pf'), rot = Math.round((r() - .5) * 24), ang = Math.floor(r() * 4) * 45;
    const glow = r() < .6 ? '<circle cx="' + (r() < .5 ? 20 : 80) + '" cy="' + (r() < .5 ? 20 : 80) + '" r="52" fill="' + p[2] + '" opacity=".14"/>' : '';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" gradientTransform="rotate(' + ang + ' .5 .5)"><stop offset="0" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient></defs>' +
      '<rect width="100" height="100" fill="url(#' + id + ')"/>' + glow + '<g transform="rotate(' + rot + ' 50 50) translate(50 50) scale(.86) translate(-41.5 -50)"><path d="' + EYES + '" fill="' + p[2] + '" fill-rule="evenodd"/></g></svg>';
  };
  // rendered 3D avatars (tools/3d/avatars.js) for named traders; the eyes mark stays for bare wallets
  U.AVBG = [["#7c6cf0","#241a5c"],["#ffb347","#7a3b12"],["#5fb0d8","#123a5c"],["#93c94a","#2f4a14"],["#e8799a","#5c1734"],["#6d6f80","#16171f"],["#e49a5a","#6b3a17"],["#4fc7a3","#0e4a3c"],["#4b86d8","#132e66"],["#b98a5c","#3d2a17"],["#d9d2b8","#5c4f3a"],["#e85d4a","#5c1a12"],["#8fd5c6","#26525a"],["#e8b4a8","#4a2f3f"],["#4b4b66","#111120"],["#6fcf8e","#1d5a3c"],["#7c6cf0","#241a5c"],["#ffb347","#7a3b12"],["#5fb0d8","#123a5c"],["#93c94a","#2f4a14"],["#e8799a","#5c1734"],["#6d6f80","#16171f"],["#e49a5a","#6b3a17"],["#4fc7a3","#0e4a3c"],["#4b86d8","#132e66"],["#b98a5c","#3d2a17"],["#d9d2b8","#5c4f3a"],["#e85d4a","#5c1a12"],["#8fd5c6","#26525a"],["#e8b4a8","#4a2f3f"],["#4b4b66","#111120"],["#6fcf8e","#1d5a3c"],["#7c6cf0","#241a5c"],["#ffb347","#7a3b12"],["#5fb0d8","#123a5c"],["#93c94a","#2f4a14"],["#e8799a","#5c1734"],["#6d6f80","#16171f"],["#e49a5a","#6b3a17"],["#4fc7a3","#0e4a3c"],["#4b86d8","#132e66"],["#b98a5c","#3d2a17"],["#d9d2b8","#5c4f3a"],["#e85d4a","#5c1a12"],["#8fd5c6","#26525a"],["#e8b4a8","#4a2f3f"],["#4b4b66","#111120"],["#6fcf8e","#1d5a3c"]];
  U.avIdx = (seed) => U.hash('r' + seed) % U.AVBG.length;
  U.avColor = (seed) => { if (U.isWallet(seed)) return PAL[Math.floor(U.rng('av' + seed)() * PAL.length)]; const b = U.AVBG[U.avIdx(seed)]; return [b[0], b[1], '#fff']; };
  U.isWallet = (seed) => /^(hl\/)?0x[0-9a-f]{6,}|^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(seed));
  // the deterministic infinity pfp from the public fomo.family leaderboard, drawn from its saved parameters:
  // [bg x1,y1,x2,y2 (%), bg colours ×2, stroke gradient ×2, glow [cx,cy,colour]|0, strokes [c] | [left,right] ('g' = gradient), width, rotation]
  const INF = 'M0 0C-14.3-36-70.3-36-76 0C-81.7 36-25.7 36 0 0C25.7-36 81.7-36 76 0C70.3 36 14.3 36 0 0';
  U.pfpSvg = (p) => {
    const id = U.uid('pf'), col = (c) => (c === 'g' ? 'url(#' + id + 'g)' : c), st = p[9], w = p[10];
    const path = (c, clip) => '<path d="' + INF + '" fill="none" stroke="' + col(c) + '" stroke-width="' + w + '"' + (clip ? ' clip-path="url(#' + id + clip + ')"' : '') + '/>';
    return '<svg class="pfp" viewBox="-120 -120 240 240" aria-hidden="true"><defs><linearGradient id="' + id + 'b" x1="' + p[0] + '%" y1="' + p[1] + '%" x2="' + p[2] + '%" y2="' + p[3] + '%"><stop offset="0" stop-color="' + p[4] + '"/><stop offset="1" stop-color="' + p[5] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" x1="-95" y1="0" x2="95" y2="0"><stop offset="0" stop-color="' + p[6] + '"/><stop offset="1" stop-color="' + p[7] + '"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><rect x="-120" y="-120" width="240" height="240" rx="52"/></clipPath><clipPath id="' + id + 'l"><rect x="-130" y="-130" width="130" height="260"/></clipPath><clipPath id="' + id + 'r"><rect x="0" y="-130" width="130" height="260"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + 'c)"><rect x="-120" y="-120" width="240" height="240" fill="url(#' + id + 'b)"/>' + (p[8] ? '<circle cx="' + p[8][0] + '" cy="' + p[8][1] + '" r="120" fill="' + p[8][2] + '" opacity=".16"/>' : '') + '</g>' +
      '<g transform="rotate(' + p[11] + ')">' + (st.length === 2 ? path(st[0], 'l') + path(st[1], 'r') : path(st[0])) + '</g></svg>';
  };
  U.av = (seed, size, round) => {
    const st = size ? 'width:' + size + 'px;height:' + size + 'px' + (round ? ';border-radius:50%' : '') : '';
    const pf = window.D && D.PF && D.PF[seed];
    if (pf && pf.pfp) { // a trader from the leaderboard snapshot: their pfp art, with their uploaded picture on top when it loads
      const src = D.avUrl(pf), alt = D.avAlt && D.avAlt(pf);
      return '<span class="av av-p"' + (st ? ' style="' + st + '"' : '') + '>' + U.pfpSvg(pf.pfp) + (src ? '<img src="' + U.e(src) + '"' + (alt ? ' data-alt="' + U.e(alt) + '"' : '') + ' alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="U.imgErr(this)">' : '') + '</span>';
    }
    if (U.isWallet(seed)) return '<span class="av"' + (st ? ' style="' + st + '"' : '') + '>' + U.avatarSvg(seed) + '</span>';
    const i = U.avIdx(seed), b = U.AVBG[i];
    return '<span class="av av-r" style="' + st + (st ? ';' : '') + 'background:radial-gradient(120% 100% at 50% 0%,' + b[0] + ',' + b[1] + ')"><img src="/terminal/av/' + i + '.webp" alt="" loading="lazy" decoding="async"></span>';
  };

  // ---- chains ----
  U.CHAINS = {
    solana: { n: 'solana', c: '#9945ff', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><defs><linearGradient id="lgsol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs><path fill="url(#lgsol)" d="M7 4.5h14l-3.5 3.5h-14zM3.5 10.25h14l3.5 3.5H7zM7 16h14l-3.5 3.5h-14z"/></svg>' },
    ethereum: { n: 'ethereum', c: '#8c93c9', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><path fill="#8c93c9" d="M12 2.5 5.8 12.3 12 16z"/><path fill="#c9cdf5" d="M12 2.5v13.5l6.2-3.7z"/><path fill="#8c93c9" d="M12 17.2 5.8 13.5 12 21.5z"/><path fill="#c9cdf5" d="M12 17.2v4.3l6.2-8z"/></svg>' },
    bsc: { n: 'bnb chain', c: '#f0b90b', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><path fill="#f0b90b" d="M12 3.5l4.2 4.2-1.4 1.4L12 6.3 9.2 9.1 7.8 7.7zM12 20.5l-4.2-4.2 1.4-1.4 2.8 2.8 2.8-2.8 1.4 1.4zM12 9.6l2.4 2.4-2.4 2.4L9.6 12zM4.6 12 6 10.6 7.4 12 6 13.4zM16.6 12l1.4-1.4 1.4 1.4-1.4 1.4z"/></svg>' },
    base: { n: 'base', c: '#3b7bff', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#0052ff"/><path fill="#fff" d="M12 17.4a5.4 5.4 0 1 0-5.37-5.98h7.1v1.16h-7.1A5.4 5.4 0 0 0 12 17.4z"/></svg>' },
    robinhood: { n: 'robinhood', c: '#ccff00', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#ccff00"/><path fill="#0b0d13" d="M16.9 5.4c-4 .3-7.5 3.4-8.7 8.1l-1.1 4.6 1.5-1.1c.9-3.1 2.8-5.9 5.6-7.7-2.1 2-3.6 4.7-4.3 7.7 4.4-1.1 7.2-5 7-11.6z"/></svg>' },
    hyperliquid: { n: 'hyperliquid', c: '#50d2c1', svg: (s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#0f2a27"/><path fill="#50d2c1" d="M5 13.2c1.6-3.6 3.6-3.6 5.2-1.4 1.4 1.9 2.5 2 3.6.1 1.2-2 2.9-3.2 5.2-.9-.6 3.2-3 4.4-4.9 2.4-1.3-1.4-2.3-1.6-3.6.1-1.9 2.4-4.4 2.3-5.5-.3z"/></svg>' }
  };
  U.chain = (id) => U.CHAINS[id] || { n: id, c: '#50d2c1', svg: (s) => '<i style="display:block;width:' + Math.round(s * .55) + 'px;height:' + Math.round(s * .55) + 'px;border-radius:50%;background:#50d2c1"></i>' };

  // ---- venues ----
  U.VENUES = {
    fomo: { n: 'fomo', svg: '<img src="/logo/mark.svg" alt="">' },
    pumpfun: { n: 'pump.fun', svg: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#0f1a12"/><g transform="rotate(-45 12 12)"><rect x="4" y="8.4" width="16" height="7.2" rx="3.6" fill="#fff"/><path d="M12 8.4h4.4a3.6 3.6 0 0 1 0 7.2H12z" fill="#53d38c"/><rect x="4" y="8.4" width="16" height="7.2" rx="3.6" fill="none" stroke="#0f1a12" stroke-width="1"/></g></svg>' },
    hyperliquid: { n: 'hyperliquid', svg: '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#0f2a27"/><path fill="#97fce4" d="M4 13c1.8-4.3 4.2-4.3 6-1.7 1.6 2.2 2.8 2.3 4.1.1 1.4-2.3 3.4-3.8 6-1.1-.7 3.7-3.5 5.1-5.7 2.8-1.5-1.6-2.6-1.9-4.1.1C8.1 16 5.3 15.9 4 13z"/></svg>' }
  };
  U.vi = (v, size) => '<span class="vi" title="on ' + (U.VENUES[v] || {}).n + '"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' + (U.VENUES[v] || U.VENUES.fomo).svg + '</span>';
  U.marks = (venues, size) => venues.map((v) => U.vi(v, size)).join('');

  // ---- token logos: image with a coloured-letter fallback and a chain badge ----
  U.tokColor = (addr) => { const h = U.hash(addr) % 360; return 'hsl(' + h + ' 48% 42%)'; };
  U.tl = (t, size, noChain) => {
    size = size || 28;
    const letter = U.e(((t.sym || '?').replace(/[^a-z0-9]/gi, '')[0] || '?').toUpperCase());
    const FL = { solana: 'solana', ethereum: 'eth', bsc: 'bnb', base: 'base', robinhood: 'robinhood', elysium: 'elysium' }, q = t.addr && FL[t.chain] ? '?chain=' + FL[t.chain] + '&address=' + encodeURIComponent(t.addr) : '', lg = t.logo || (q ? 'https://fomo.family/api/token/logo' + q : '');
    const alts = [t.logo && q ? 'https://fomo.family/api/token/logo' + q : '', q ? '/fomo-logo' + q : ''].filter(Boolean).join(' ');
    const img = lg ? '<img src="' + U.e(lg) + '"' + (alts ? ' data-alt="' + U.e(alts) + '"' : '') + ' alt="" loading="lazy" referrerpolicy="no-referrer" onerror="U.imgErr(this)">' : '';
    const cs = Math.max(11, Math.round(size * .42));
    return '<span class="tl" style="width:' + size + 'px;height:' + size + 'px"><span class="tl-i" style="background:' + U.tokColor(t.addr || t.sym) + ';font-size:' + Math.round(size * .42) + 'px">' + letter + img + '</span>' +
      (noChain ? '' : '<span class="tl-c">' + U.chain(t.chain).svg(cs) + '</span>') + '</span>';
  };

  // a picture that fails tries the next source in data-alt (space separated), then gives way to the drawn fallback under it
  U.imgErr = (el) => { const a = (el.dataset.alt || '').split(' ').filter(Boolean); if (!a.length) return el.remove(); el.dataset.alt = a.slice(1).join(' '); el.src = a[0]; };
  U.starSvg = (s) => '<svg width="' + (s || 12) + '" height="' + (s || 12) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';
  U.zapSvg = '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><path d="M9 1 3 9h4l-1 6 7-9H9z"/></svg>';
  U.chev = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>';
  U.arrowR = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 5 5-5 5"/></svg>';
  U.copyIc = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="5" width="9" height="9" rx="2"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>';
  U.xIc = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.3l4.4 5.9zM16.7 19.2h1.7L7.4 4.7H5.6z"/></svg>';
  U.closeIc = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>';
})();
