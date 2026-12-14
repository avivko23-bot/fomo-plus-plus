/* Fomo+ terminal · pages. Each page: { title, nav, render(params) → html, mount?(root, params), on?: { tokens, perps, activity } } */
(function () {
  'use strict';
  const e = U.e, P = {};
  window.P = P;
  const CHAIN_OPTS = [['all', 'all chains'], ['solana', 'solana'], ['ethereum', 'ethereum'], ['bsc', 'bnb chain'], ['base', 'base'], ['robinhood', 'robinhood']];
  const S = { // page state kept between visits
    tr: { tab: 'tracked', venue: 'all', chain: 'all', sort: 'board', p: '30', view: U.load('trView', 'table'), q: '', n: 50, dir: -1 },
    co: { w: 'h1', chain: 'all', minT: '', mcMin: '', mcMax: '', view: U.load('coView', 'table'), sort: 'order', dir: -1, n: 60 },
    ib: { f: 'all' }, tk: { tvl: 'all', fee: '30' }, td: { p: '30' }
  };

  // ------------------------------------------------------------------ small pieces
  const sec = (title, sub, more, body, id, extra) => '<section class="sec"' + (id ? ' id="' + id + '"' : '') + '><div class="sec-h"><div class="sec-t"><h2>' + title + '</h2>' + (sub ? '<span class="dim">' + sub + '</span>' : '') + '</div><div class="row">' + (extra || '') + (more ? '<a class="seeall" href="' + more + '" data-link>see all</a>' : '') + '</div></div>' + body + '</section>';
  const age = (t) => (t ? U.ago(t) : '');
  const perpLogo = (p, s) => '<span class="tl" style="width:' + s + 'px;height:' + s + 'px"><span class="tl-i" style="background:#0f2a27;font-size:' + Math.round(s * .4) + 'px">' + e(p.sym[0]) + '<img src="' + D.perpLogo(p.sym) + '" alt="" loading="lazy" onerror="this.remove()"></span></span>';
  const who = (t, s) => '<a class="who" href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '">' + U.av(t.id, s || 32) + '<div style="min-width:0"><b class="ell" style="display:block">' + e(UI.tName(t)) + '</b><span class="sub">' + U.marks(t.venues, 13) + '</span></div></a>';
  const coin = (c, s) => '<a class="who" href="' + UI.cHref(c) + '" data-link data-hc="c:' + e(c.id) + '">' + U.tl(c, s || 30) + '<div style="min-width:0"><b class="ell" style="display:block;max-width:150px">' + e(c.sym) + '</b><span class="sub">' + e(c.name).slice(0, 22) + (c.created ? ' · ' + age(c.created) : '') + '</span></div></a>';
  const actsC = (c) => '<div class="acts"><button type="button" class="zap" data-h="buy" data-v="' + e(c.id) + '" title="quick buy" aria-label="quick buy ' + e(c.sym) + '">' + U.zapSvg + '</button><button type="button" class="btn sm" data-h="buy" data-v="' + e(c.id) + '">buy</button></div>';
  P.empty = (t, s) => '<div class="empty"><b>' + t + '</b>' + (s || '') + '</div>';

  function traderTile(t, p, label, line) {
    p = 30;
    const c = U.avColor(t.id), pn = t.pnl[30], roi = t.roi[30];
    const sub = line === 'hold' ? 'holds <b>' + U.hold(t.holdMin) + '</b>' + (roi != null ? ' · roi <b>' + U.roi(roi) + '</b>' : '')
      : line === 'copiers' ? '<b>' + U.count(t.copiers) + '</b> copiers' + (roi != null ? ' · roi <b>' + U.roi(roi) + '</b>' : '')
      : (roi != null ? 'roi <b>' + U.roi(roi) + '</b> · ' : (t.win != null ? 'win <b>' + t.win + '%</b> · ' : '')) + '30d';
    return '<div class="tile" data-go="' + UI.tHref(t) + '" data-hc="t:' + e(t.id) + '" style="--c0:' + c[0] + ';--c1:' + c[1] + '">' +
      '<div class="tile-av">' + U.av(t.id) + '</div>' +
      '<div class="tile-rk">' + (label ? '<span class="dim">' + label + '</span>' : '') + '<span class="ell">' + e(UI.tName(t)) + '</span>' + UI.star('t', t.id, 12) + '</div>' +
      '<div class="tile-marks">' + U.marks(t.venues) + '</div>' +
      '<div class="tile-strip"><div style="min-width:0"><span class="big num ' + U.cls(pn) + '">' + U.usd(pn, { sign: true }) + '</span><span class="sub">' + sub + '</span></div>' + UI.copyBtn(t) + '</div></div>';
  }
  P.traderTile = traderTile;
  const heatWord = (a) => (a >= 80 ? 'very hot' : a >= 60 ? 'hot' : a >= 40 ? 'warm' : 'mild');
  function tokTile(c, mode) {
    const glow = c.bg ? c.bg + '59' : U.tokColor(c.addr).replace('42%)', '45% / .35)');
    let right = '', meta = '', foot = c.mcap != null ? 'mcap <b>' + U.usd(c.mcap) + '</b>' : '';
    if (mode === 'gauge') { right = U.gauge(c.attention, 70); if (c.attention != null) meta = '<div class="tok-meta"><b>' + heatWord(c.attention) + '</b> · ' + U.int(c.bought24) + ' bought · ' + U.int(c.theses) + ' theses</div>'; }
    else if (mode === 'paid') right = '<div class="tok-side"><span>vol <b>' + U.usd(c.vol.h24) + '</b></span>' + (c.paidAgo ? '<span>paid <b>' + e(c.paidAgo) + '</b> ago</span>' : '') + '</div>';
    else if (mode === 'fav') { if (c.favAdds != null) foot += (foot ? ' · ' : '') + '<b>' + c.favAdds + '</b> add' + (c.favAdds === 1 ? '' : 's'); }
    else right = c.series ? U.spark(c.series, { w: 160, h: 50 }) : '';
    if (mode === 'dip' && c.sinceEntry != null) meta = '<div class="tok-meta">leaders still in · since their entry <b class="' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '</b></div>';
    return '<div class="tok" data-go="' + UI.cHref(c) + '" data-hc="c:' + e(c.id) + '"><div class="tok-glow" style="background:' + glow + '"></div>' +
      '<div class="tok-hd">' + U.tl(c, 34) + '<b class="ell">' + e(c.sym) + '</b>' + UI.star('c', c.id, 14) + '</div>' +
      '<div class="tok-mid">' + (c.sinceEntry != null ? '<div class="tok-ch num ' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '<small>since entry</small></div>' : '<div class="tok-ch num">' + U.usd(c.mcap) + '<small>mcap</small></div>') + right + '</div>' + meta +
      '<div class="tok-ft"><span class="sub">' + foot + '</span>' + actsC(c) + '</div></div>';
  }
  P.tokTile = tokTile;
  function perpCard(p) {
    return '<div class="mj" data-go="' + UI.pHref(p) + '"><div class="row mj-h">' + perpLogo(p, 32) + '<b>' + e(p.sym) + '</b><span class="tag">perps</span></div>' +
      '<div class="mj-px num"><b>' + U.price(p.price) + '</b><span class="' + U.cls(p.ch) + '">' + U.pct(p.ch) + '</span></div><div class="sub">up to ' + p.lev + '× · ' + U.usd(p.vol) + ' traded 24h</div></div>';
  }
  function thesisCard(th, open) {
    const t = D.trader(th.trader); if (!t) return '';
    const c = th.token ? D.tokenById(th.token) : null;
    const long = th.text.length > 220 && !open, v = th.pnlUsd != null ? th.pnlUsd : th.pnlPct;
    const pl = th.pnlUsd != null ? U.usd(th.pnlUsd, { sign: true }) + (th.pnlPct != null ? ' <small>(' + U.pct(th.pnlPct) + ')</small>' : '') : U.pct(th.pnlPct);
    const right = th.entryMcap != null ? 'entry <b>' + U.usd(th.entryMcap) + '</b> → <b>' + U.usd(th.nowMcap) + '</b>' : th.nowMcap != null ? 'mcap <b>' + U.usd(th.nowMcap) + '</b>' : '';
    const vn = U.VENUES[th.venue] ? th.venue : 'fomo';
    return '<article class="th' + (th.featured ? ' feat' : '') + '">' + (th.featured ? '<span class="th-k">featured</span>' : '') +
      '<div class="th-h"><a href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '" class="avw">' + U.av(t.id, 36, true) + '<span class="avb">' + U.marks(t.venues) + '</span></a><div class="th-who"><a href="' + UI.tHref(t) + '" data-link><b>' + e(UI.tName(t)) + '</b></a><span class="th-when">' + (th.featured ? U.day(th.t) : U.ago(th.t) + ' ago') + '</span><span class="pftag" title="' + (vn === 'pumpfun' ? 'a call posted on pump.fun' : 'a thesis posted on fomo') + '">' + U.vi(vn) + U.VENUES[vn].n + '</span></div>' +
      (c ? '<a class="th-tok" href="' + UI.cHref(c) + '" data-link data-hc="c:' + e(c.id) + '">' + U.tl(c, 22, true) + '<b>' + e(c.sym) + '</b></a>' : '') + '</div>' +
      '<p class="th-q"><i>“</i><span' + (long ? ' class="clamp"' : '') + '>' + e(th.text) + '</span></p>' + (long ? '<button type="button" class="th-more" data-h="thMore">more</button>' : '') +
      '<div class="th-strip"><span class="pnl num ' + U.cls(v) + '">' + pl + '<em>' + (th.since === 'call' ? 'since call' : 'at post') + '</em></span><span>' + right + '</span></div></article>';
  }

  // interactive chart: area or bars, with hover tooltip
  P.chart = (el, data, o) => {
    o = o || {};
    const W = 600, H = o.h || 230, pad = 10, vals = data.map((d) => d.v), color = o.color || '#5EE49A';
    let svg;
    if (o.bars) {
      const max = Math.max(...vals) || 1, bw = W / vals.length;
      svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' + vals.map((v, i) => { const h = Math.max(2, (v / max) * (H - pad)); return '<rect x="' + (i * bw + bw * .15).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + (bw * .7).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + Math.min(3, bw * .3).toFixed(1) + '" fill="' + color + '" opacity=".85"/>'; }).join('') + '</svg>';
    } else svg = U.area(vals, { w: W, h: H, color, dot: true, op: .32, pad });
    el.innerHTML = svg + '<i class="chart-ln"></i><i class="chart-pt" style="background:' + color + '"></i><div class="chart-tip"></div>';
    const tip = el.querySelector('.chart-tip'), ln = el.querySelector('.chart-ln'), pt = el.querySelector('.chart-pt');
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const move = (cx) => {
      const r = el.getBoundingClientRect(); const x = U.clamp(cx - r.left, 0, r.width);
      const i = o.bars ? U.clamp(Math.floor(x / r.width * vals.length), 0, vals.length - 1) : Math.round(x / r.width * (vals.length - 1));
      const px = o.bars ? (i + .5) / vals.length * r.width : i / (vals.length - 1) * r.width;
      const py = o.bars ? r.height - (vals[i] / max) * (r.height - pad * r.height / H) : (pad + (1 - (vals[i] - min) / span) * (H - pad * 2)) / H * r.height;
      tip.style.display = ln.style.display = pt.style.display = 'block';
      tip.style.left = U.clamp(px, 50, r.width - 50) + 'px'; tip.style.top = Math.max(30, py) + 'px';
      ln.style.left = px + 'px'; pt.style.left = px + 'px'; pt.style.top = py + 'px';
      tip.innerHTML = '<b>' + (o.fmt || U.usd)(vals[i]) + '</b><small>' + (o.date || U.day)(data[i].t) + '</small>';
    };
    el.onmousemove = (ev) => move(ev.clientX);
    el.ontouchmove = (ev) => move(ev.touches[0].clientX);
    el.onmouseleave = () => { tip.style.display = ln.style.display = pt.style.display = 'none'; };
  };
  const xLabels = (data, n, fmt) => { n = n || 5; const out = []; for (let i = 0; i < n; i++) { const d = data[Math.round(i / (n - 1) * (data.length - 1))]; out.push('<span>' + (fmt || U.day)(d.t) + '</span>'); } return '<div class="chart-x">' + out.join('') + '</div>'; };

  // ------------------------------------------------------------------ home (the fomo.family front page, from the snapshot)
  const pill = (ev) => {
    const t = D.trader(ev.trader), c = D.tokenById(ev.token); if (!t || !c) return '';
    return '<a class="pill" href="' + UI.cHref(c) + '" data-link data-hc="c:' + e(c.id) + '" title="' + e(UI.tName(t)) + ' bought ' + U.usd(ev.usd) + ' of ' + e(c.sym) + '">' + U.tl(c, 30) + '<b>' + e(c.sym) + '</b><span class="num up">' + U.usd(ev.usd) + '</span>' + U.av(t.id, 22, true) + '<span class="dim">' + U.ago(ev.t) + '</span></a>';
  };
  const mq = () => { const l = D.activity.slice(0, 24), h = l.map(pill).join(''); return h ? '<div class="mq" aria-label="what the traders just bought"><div class="mq-track" style="animation-duration:' + Math.max(36, l.length * 4.3) + 's">' + h + h + '</div></div>' : ''; };
  const railT = (name) => D.rail(name).map(D.trader).filter(Boolean);
  const railC = (name) => D.rail(name).map(D.tokenById).filter(Boolean);
  const homeRails = {
    hot: () => railC('hot coins').map((c) => tokTile(c, 'gauge')).join(''),
    perps: () => D.perps.slice(0, 10).map(perpCard).join(''),
    paid: () => railC('just paid dexscreener').map((c) => tokTile(c, 'paid')).join('') || P.empty('no fresh paid profiles'),
    trending: () => railC('trending coins').map((c) => tokTile(c)).join(''),
    dip: () => railC('dip alert').map((c) => tokTile(c, 'dip')).join('') || '<div class="empty" style="grid-column:1/-1"><b>no dips right now</b></div>',
    favs: () => railC('most added to favorites').map((c) => tokTile(c, 'fav')).join('')
  };
  const thFeed = () => { const h = D.theses.map((x) => thesisCard(x)).join(''); return '<div class="th-auto"><div class="th-track">' + h + '</div><div class="th-track" aria-hidden="true">' + h + '</div></div>'; };
  P.home = {
    title: 'home', nav: 'home',
    render() {
      const feat = D.trader(D.featured) || D.traders[0];
      const rail = (list, lab, line) => '<div class="rail">' + list.map((t, i) => traderTile(t, 30, lab ? '#' + (i + 1) : '', line)).join('') + '</div>';
      return '<div class="page">' + mq() + '<div class="cols"><div class="hm-main">' +
        '<div class="deskask"><button type="button" class="deskask-in" data-h="ask"><img src="/logo/mark.svg" alt="">ask fomo+ who to copy, what’s hot, or about any coin…</button><div class="deskask-qs">' + UI.askQs.filter((q) => !/what’s hot right now/.test(q)).slice(0, 3).map((q) => '<button type="button" data-h="ask" data-v="' + e(q) + '">' + e(q) + '</button>').join('') + '</div></div>' +
        (feat ? '<div class="hero"' + (feat.glow ? ' style="--hg:' + e(feat.glow) + '"' : '') + '><div class="hero-glow"></div>' + P.curve(feat.curve30) + '<span class="hero-mark">' + U.marks(feat.venues, 22) + '</span>' +
        '<div class="hero-row"><div class="hero-id"><a class="hero-av" href="' + UI.tHref(feat) + '" data-link>' + U.av(feat.id) + '</a><div style="min-width:0"><span class="hero-k">featured today · a top 5 trader, 30 d</span><div class="hero-h"><a href="' + UI.tHref(feat) + '" data-link class="ell">' + e(UI.tName(feat)) + '</a><span class="chev">›</span></div><div class="row hero-acts">' + UI.copyBtn(feat, '') + UI.star('t', feat.id, 16) + '</div></div></div>' +
        '<div class="hero-nums"><span>pnl · 30 days</span><b class="big num ' + U.cls(feat.pnl[30]) + '">' + U.usd(feat.pnl[30], { sign: true }) + '</b><div class="row hero-chips"><span class="chip">roi <b class="' + U.cls(feat.roi[30]) + '">' + (feat.roi[30] == null ? '—' : U.roi(feat.roi[30])) + '</b></span><span class="chip">win rate <b>' + (feat.win == null ? '—' : feat.win + '%') + '</b></span></div></div></div></div>' : '') +
        sec('top earners', '30 days', '/terminal/traders', rail(railT('top earners'))) +
        sec('top on hyperliquid', 'perps traders, pnl over 30 days · long or short, with a multiplier', '/terminal/traders?venue=hyperliquid', rail(railT('top on hyperliquid'))) +
        sec('hot coins', 'traders buying, theses and x talking, 24 h', '/terminal/coins', '<div class="rail" id="r-hot">' + homeRails.hot() + '</div>') +
        sec('patient & clean', 'hold hours, not minutes', '/terminal/traders', rail(railT('patient & clean'), false, 'hold')) +
        sec('perps', 'bitcoin, ethereum, solana… long or short with a multiplier, on hyperliquid', '/terminal/coins', '<div class="rail" id="r-perps">' + homeRails.perps() + '</div>', '', UI.live(D.live.perps)) +
        sec('just paid dexscreener', 'paid in the last 24 h, ranked by volume', '', '<div class="rail" id="r-paid">' + homeRails.paid() + '</div>') +
        sec('most copied', 'people copying them on copy, fomo’s copy app', '/terminal/traders', rail(railT('most copied'), false, 'copiers')) +
        sec('trending coins', 'what the leaders are buying, 1h', '/terminal/coins', '<div class="rail" id="r-trending">' + homeRails.trending() + '</div>') +
        sec('biggest roi', 'trades closed, last 30 days', '/terminal/traders', rail(railT('biggest roi'))) +
        sec('dip alert', 'leaders buying coins still under $5m market cap, 24 h', '', '<div class="rail" id="r-dip">' + homeRails.dip() + '</div>') +
        sec('most added to favorites', 'starred in the last 24 h', '', '<div class="rail" id="r-favs">' + homeRails.favs() + '</div>') +
        '<p class="note" style="margin-top:22px">traders, theses and the coins they hold come from the public <a class="lnk" href="https://fomo.family" target="_blank" rel="noopener" style="text-decoration:underline">fomo.family</a> leaderboard. coin prices refresh live from dexscreener.</p>' +
        '</div><aside class="aside"><div class="sec-h"><div class="sec-t"><h2>latest theses</h2></div></div><div class="aside-scroll auto" id="theses">' + thFeed() + '</div></aside></div></div>';
    },
    mount(root) {
      UI.h.thMore = (v, el) => { const s = el.previousElementSibling && el.previousElementSibling.querySelector('.clamp'); if (s) s.classList.remove('clamp'); el.remove(); };
      root.addEventListener('click', (ev) => { const q = ev.target.closest('.th-q span.clamp'); if (q) { q.classList.remove('clamp'); const b = q.closest('.th').querySelector('.th-more'); if (b) b.remove(); } });
      // the theses column scrolls itself; hovering, focusing or touching it pauses so it can be read and clicked
      const box = root.querySelector('#theses'), auto = box && box.querySelector('.th-auto');
      if (auto) {
        const tracks = auto.querySelectorAll('.th-track');
        const set = () => { const h = tracks[0].offsetHeight; auto.style.setProperty('--th-h', h + 'px'); auto.style.setProperty('--th-d', Math.max(60, Math.round(h / 22)) + 's'); };
        set(); if (window.ResizeObserver) new ResizeObserver(set).observe(tracks[0]);
      }
    },
    on: {
      tokens() { ['hot', 'paid', 'trending', 'dip', 'favs'].forEach((k) => { const el = document.getElementById('r-' + k); if (el) el.innerHTML = homeRails[k](); }); },
      perps() { const el = document.getElementById('r-perps'); if (el) el.innerHTML = homeRails.perps(); }
    }
  };

  // ------------------------------------------------------------------ traders
  const nullsLast = (key, dir) => (a, b) => { const x = key(a), y = key(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * dir; };
  function trList() {
    const s = S.tr;
    let l = s.venue === 'hyperliquid' ? D.hl.slice() : D.traders.filter((t) => s.venue === 'all' || t.venues.includes(s.venue));
    if (s.chain !== 'all' && s.venue !== 'hyperliquid') l = l.filter((t) => t.chains.includes(s.chain));
    if (s.q) l = l.filter((t) => (t.name + ' ' + (t.slug || '') + ' ' + (t.handle || '') + ' ' + (t.addr || '')).toLowerCase().includes(s.q));
    else if (s.venue !== 'hyperliquid') l = l.filter((t) => t.rank >= 0); // the board: everyone on the copy.top traders table, stats and all
    const key = { board: (t) => (t.kind === 'perps' ? t.hlRank : t.rank >= 0 ? t.rank : null), score: (t) => t.score, equity: (t) => t.equity, style: (t) => t.style, pnl: (t) => t.pnl[30], roi: (t) => t.roi[30], win: (t) => t.win, copiers: (t) => t.copiers, upnl: (t) => t.upnl, trades: (t) => t.trades, hold: (t) => t.holdMin, bags: (t) => t.bags, vol: (t) => t.vol, name: (t) => t.name.toLowerCase() }[s.sort] || ((t) => t.pnl[30]);
    const dir = s.sort === 'board' ? -s.dir : s.dir;
    l.sort(nullsLast(key, dir));
    if (s.sort === 'board' && s.venue !== 'hyperliquid') { const rest = l.filter((t) => !(t.rank >= 0)).sort(nullsLast((t) => t.pnl[30], -1)); l = l.filter((t) => t.rank >= 0).concat(rest); }
    return l;
  }
  const th = (k, lab, l, tip) => '<th class="s' + (l ? ' l' : '') + (S.tr.sort === k ? ' on' + (S.tr.dir > 0 ? ' asc' : '') : '') + '" data-h="trSort" data-v="' + k + '"' + (tip ? ' title="' + tip + '"' : '') + '>' + lab + '</th>';
  const style = (t) => (t.holdMin == null ? '' : t.holdMin < 1 ? 'scalper' : t.holdMin < 90 ? 'day trader' : 'holder');
  const whoSub = (t) => t.kind === 'perps' ? 'hyperliquid' : [t.handle ? '@' + e(t.handle) : '', e((t.chains || []).map((c) => U.chain(c).n).join(' · '))].filter(Boolean).join(' · ');
  const whoT = (t, s) => '<a class="who" href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '">' + U.av(t.id, s || 32) + '<div style="min-width:0"><span class="row" style="gap:5px"><b class="ell">' + e(UI.tName(t)) + '</b>' + U.marks(t.venues, 14) + '</span><span class="sub">' + whoSub(t) + '</span></div></a>';
  // hyperliquid rows, as on copy.top: a score gauge, the wallet's tags, its top markets
  const scoreG = (v, sz) => { if (v == null) return '<span class="fade">—</span>'; const w = sz || 38, h = Math.round(w * .6);
    return '<span class="hl-g" role="img" aria-label="score ' + v + ' out of 100" style="width:' + w + 'px;height:' + h + 'px"><svg viewBox="0 0 64 38" width="' + w + '" height="' + h + '"><path d="M6 33 A26 26 0 0 1 58 33" fill="none" stroke="rgba(150,160,255,.13)" stroke-width="5.5" stroke-linecap="round"/><path d="M6 33 A26 26 0 0 1 58 33" fill="none" stroke="#8f8dff" stroke-width="5.5" stroke-linecap="round" pathLength="100" stroke-dasharray="' + v + ' 100"/></svg><b class="num">' + v + '</b></span>'; };
  const hlTags = (t, n) => (t.tags || []).slice(0, n || 3).map((x) => '<span class="tag">' + e(x) + '</span>').join('');
  const whoHl = (t) => '<a class="who" href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '">' + U.av(t.id, 32) + '<div style="min-width:0"><b class="ell mono">' + e(UI.tName(t)) + '</b><span class="sub row hl-tags">' + (hlTags(t) || 'hyperliquid') + '</span></div></a>';
  const mkts = (t) => (t.mk && t.mk.length ? '<span class="row hl-mk" title="most traded: ' + e(t.mk.map((x) => x[0] + ' ' + x[1] + '%').join(' · ')) + '">' + t.mk.map((x) => '<span class="tl hl-lg"><span class="tl-i"><img src="' + D.perpLogo(x[0]) + '" alt="" loading="lazy" onerror="this.parentNode.textContent=\'' + e(x[0].slice(0, 1)) + '\'"></span></span>').join('') + '</span>' : '<span class="fade">—</span>');
  function trCard(t) {
    if (t.kind === 'perps') return hlCard(t);
    const col = U.avColor(t.id), sty = style(t);
    const st = (k, v, c) => '<div class="st"><span>' + k + '</span><b class="' + (c || '') + '">' + v + '</b></div>';
    return '<div class="tcard" data-go="' + UI.tHref(t) + '"><div class="tcard-glow" style="background:radial-gradient(80% 90% at 20% 0%,' + col[0] + ',transparent 70%)"></div>' +
      '<div class="tcard-h">' + U.av(t.id, 52, true) + '<div class="tcard-n"><a href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '"><span class="ell">' + e(UI.tName(t)) + '</span>' + U.marks(t.venues, 15) + '</a><div class="tags">' + (t.rank >= 0 ? '<span class="tag">#' + (t.rank + 1) + ' on fomo</span>' : '') + (sty ? '<span class="tag">' + sty + '</span>' : '') + (t.handle ? '<span class="tag">@' + e(t.handle) + '</span>' : '') + '</div></div>' +
      '<div class="tcard-p"><span class="big num ' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</span><small class="' + U.cls(t.roi[30]) + '">' + (t.roi[30] == null ? '30d' : U.roi(t.roi[30]) + ' roi') + '</small></div></div>' +
      '<div class="tcard-st tcard-st2">' + st('unrealised', U.usd(t.upnl, { sign: true }), U.cls(t.upnl)) + st('volume', U.usd(t.vol)) + st('bags', U.int(t.bags)) + '</div>' +
      '<div class="tcard-st">' + st('win rate', t.win == null ? '—' : t.win + '%') + st('holds', U.hold(t.holdMin)) + st('trades', U.int(t.trades)) + '</div>' +
      '<div class="tcard-ft"><span class="tcard-cp">' + (t.copiers == null ? '30 days' : U.count(t.copiers) + ' copiers on copy') + '</span><div class="row">' + UI.star('t', t.id, 14) + UI.copyBtn(t) + '</div></div></div>';
  }
  function hlCard(t) {
    const col = U.avColor(t.id), st = (k, v, c) => '<div class="st"><span>' + k + '</span><b class="' + (c || '') + '">' + v + '</b></div>';
    return '<div class="tcard" data-go="' + UI.tHref(t) + '"><div class="tcard-glow" style="background:radial-gradient(80% 90% at 20% 0%,' + col[0] + ',transparent 70%)"></div>' +
      '<div class="tcard-h">' + U.av(t.id, 52, true) + '<div class="tcard-n"><a href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '"><span class="ell mono">' + e(UI.tName(t)) + '</span>' + U.marks(t.venues, 15) + '</a><div class="tags">' + (t.hlRank < 1e9 ? '<span class="tag">#' + (t.hlRank + 1) + ' on hyperliquid</span>' : '') + hlTags(t, 2) + '</div></div>' +
      '<div class="tcard-p"><span class="big num ' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</span><small class="' + U.cls(t.roi[30]) + '">' + (t.roi[30] == null ? '30d' : U.roi(t.roi[30]) + ' roi') + '</small></div></div>' +
      (t.spark ? '<div class="hl-csp">' + U.spark(t.spark, { w: 300, h: 40, sw: 1.5 }) + '</div>' : '') +
      '<div class="tcard-st tcard-st2">' + st('score', t.score == null ? '—' : t.score + '/100') + st('equity', U.usd(t.equity)) + st('style', e(t.style || '—')) + '</div>' +
      '<div class="tcard-st">' + st('win rate', t.win == null ? '—' : t.win + '%') + st('holds', U.hold(t.holdMin)) + st('markets', mkts(t)) + '</div>' +
      '<div class="tcard-ft"><span class="tcard-cp">perps · 30 days</span><div class="row">' + UI.star('t', t.id, 14) + UI.copyBtn(t) + '</div></div></div>';
  }
  function trBody() {
    const s = S.tr;
    if (s.tab === 'new') return nwTable();
    const l = trList(), shown = l.slice(0, s.n);
    if (!l.length) return P.empty('no traders match', 'try another venue or chain.');
    const more = l.length > s.n ? '<div class="more-row tr-sent"><button type="button" class="btn ghost" data-h="trMore">show more</button></div>' : '';
    if (s.view === 'cards') return '<div class="tgrid">' + shown.map(trCard).join('') + '</div>' + more;
    const perps = s.venue === 'hyperliquid', fd = (v) => (v == null ? '<span class="fade">—</span>' : v);
    if (perps) return '<div class="tbl-w"><table class="tbl hl-t"><thead><tr><th class="l">#</th>' + th('name', 'trader', true) + th('score', 'score', false, 'out of 100: risk, regularity, performance, how copyable, activity') + th('pnl', 'pnl 30d') + th('roi', 'roi', false, 'return over the window, deposits left out') +
      th('win', 'win rate', false, 'the share of their completed trades that made money, after fees') + th('equity', 'equity', false, 'what their account is worth now') + th('style', 'style', true, 'how long they usually hold a position') + '<th class="l" title="the markets they trade the most">markets</th><th class="hl-sp"><span class="sr">trend</span></th><th></th></tr></thead><tbody>' +
      shown.map((t, i) => '<tr data-href="' + UI.tHref(t) + '"><td class="rk">' + (i + 1) + '</td><td class="l">' + whoHl(t) + '</td><td class="num">' + scoreG(t.score) + '</td><td class="num ' + U.cls(t.pnl[30]) + '"><b>' + U.usd(t.pnl[30], { sign: true }) + '</b></td><td class="num ' + U.cls(t.roi[30]) + '">' + fd(t.roi[30] == null ? null : U.roi(t.roi[30])) + '</td>' +
        '<td class="num">' + fd(t.win == null ? null : t.win + '%') + '</td><td class="num">' + fd(t.equity == null ? null : U.usd(t.equity)) + '</td><td class="l dim">' + fd(t.style) + '</td><td class="l">' + mkts(t) + '</td><td class="hl-sp">' + (t.spark ? U.spark(t.spark, { w: 100, h: 28, sw: 1.5 }) : '') + '</td><td><div class="act">' + UI.star('t', t.id, 13) + UI.copyBtn(t) + '</div></td></tr>').join('') + '</tbody></table></div>' + more;
    return '<div class="tbl-w"><table class="tbl tr-t"><thead><tr><th class="l">#</th>' + th('name', 'trader', true) + th('pnl', 'realized 30d') + th('upnl', 'upnl', false, 'unrealized: their open positions at the last saved price') + th('roi', 'roi') + th('win', 'win rate') + th('hold', 'holds') + th('trades', 'trades') + th('bags', 'bags') + th('vol', 'volume') + th('copiers', 'copiers', false, 'people copying them on copy, fomo’s copy app') + '<th></th></tr></thead><tbody>' +
      shown.map((t, i) => '<tr data-href="' + UI.tHref(t) + '"><td class="rk">' + (i + 1) + '</td><td class="l">' + whoT(t) + '</td><td class="num ' + U.cls(t.pnl[30]) + '"><b>' + U.usd(t.pnl[30], { sign: true }) + '</b></td><td class="num ' + U.cls(t.upnl) + '">' + U.usd(t.upnl, { sign: true }) + '</td><td class="num ' + U.cls(t.roi[30]) + '">' + (t.roi[30] == null ? '' : U.roi(t.roi[30])) + '</td><td class="num">' + (t.win == null ? '' : t.win + '%') + '</td>' +
        '<td>' + (t.holdMin == null ? '' : U.hold(t.holdMin)) + '</td><td class="num">' + U.int(t.trades) + '</td><td class="num">' + U.int(t.bags) + '</td><td class="num dim">' + U.usd(t.vol) + '</td><td class="num">' + U.count(t.copiers) + '</td><td><div class="act">' + UI.star('t', t.id, 13) + UI.copyBtn(t) + '</div></td></tr>').join('') + '</tbody></table></div>' + more;
  }
  function nwTable() {
    const tracked = U.load('tracked', []);
    const l = D.newWallets.filter((w) => S.tr.chain === 'all' || w.chain === S.tr.chain);
    return '<p class="note">fresh wallets with big closed profits in the last 11 days. some are insiders or dev wallets, check the funding source before you copy. ' + UI.sample() + '</p><div class="tbl-w"><table class="tbl"><thead><tr><th class="l">#</th><th class="l">wallet</th><th>closed pnl</th><th>win rate</th><th>trades</th><th>on</th><th class="l">funded by</th><th>first seen</th><th></th></tr></thead><tbody>' +
      l.map((w, i) => '<tr><td class="rk">' + (i + 1) + '</td><td class="l"><div class="who">' + U.av(w.addr, 30) + '<div><b>' + U.short(w.addr) + '</b> ' + (w.dev ? '<span class="tag dev">dev</span>' : '') + '<div class="sub row" style="gap:4px">' + U.chain(w.chain).svg(12) + U.chain(w.chain).n + '</div></div></div></td><td class="num up"><b>' + U.usd(w.closed, { sign: true }) + '</b></td><td class="num">' + w.win + '%</td><td class="num">' + U.int(w.trades) + '</td><td class="num">' + w.onTokens + ' coin' + (w.onTokens > 1 ? 's' : '') + '</td><td class="l">' + (w.funded ? '<span class="dim">' + U.short(w.funded.by) + ' · ' + w.funded.ago + 'd</span>' : '<span class="fade">—</span>') + '</td><td class="dim">' + U.ago(w.seen) + ' ago</td><td><div class="act"><button type="button" class="ibtn" data-h="copyText" data-v="' + w.addr + '" title="copy address">' + U.copyIc + '</button><button type="button" class="btn sm' + (tracked.includes(w.addr) ? ' ghost' : '') + '" data-h="track" data-v="' + w.addr + '">' + (tracked.includes(w.addr) ? 'tracking' : 'track') + '</button></div></td></tr>').join('') + '</tbody></table></div>';
  }
  P.traders = {
    title: 'traders', nav: 'traders',
    render() {
      const s = S.tr, q = new URLSearchParams(location.search);
      if (q.get('venue')) s.venue = q.get('venue');
      const cnt = trCnt();
      return '<div class="page"><div class="ph ph-row"><div><h1>traders. <small>' + (s.tab === 'new' ? D.newWallets.length + ' new wallets' : U.int(D.trackedTotal || cnt.all + cnt.hyperliquid) + ' traders tracked') + '</small></h1><p>who we track, what they really make, who moves with them. ' + (s.tab === 'new' ? UI.sample() : '') + '</p></div>' + UI.seg('trTab', [['tracked', 'tracked'], ['new', 'new wallets']], s.tab) + '</div>' +
        '<div class="bar" id="trBar">' + trBar(cnt) + '</div><div id="trBody">' + trBody() + '</div>' +
        '</div>';
    },
    mount(root) {
      const s = S.tr; let redraw = (bar) => { if (bar) root.querySelector('#trBar').innerHTML = trBar(); root.querySelector('#trBody').innerHTML = trBody(); };
      Object.assign(UI.h, {
        trTab(v) { s.tab = v; UI.go('/terminal/traders'); },
        trVenue(v) { s.venue = v; s.n = 50; history.replaceState(null, '', '/terminal/traders' + (v === 'hyperliquid' ? '?venue=hyperliquid' : '')); redraw(1); },
        trChain(v) { s.chain = v; s.n = 50; redraw(1); },
        trView(v) { s.view = v; U.save('trView', v); redraw(1); },
        trSortDD(v) { s.sort = v; s.dir = -1; redraw(1); },
        trSort(v) { if (s.sort === v) s.dir = -s.dir; else { s.sort = v; s.dir = v === 'name' ? 1 : -1; } redraw(1); },
        trMore() { s.n += 50; redraw(); },
        track(v, el) { let tr = U.load('tracked', []); const on = !tr.includes(v); tr = on ? tr.concat(v) : tr.filter((x) => x !== v); U.save('tracked', tr); el.textContent = on ? 'tracking' : 'track'; el.classList.toggle('ghost', on); UI.toast(on ? 'tracking ' + U.short(v) : 'stopped tracking', on ? 'ok' : ''); }
      });
      // load the next rows as the list scrolls into view (the button stays as a fallback)
      const io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting) && document.body.contains(root)) UI.h.trMore(); }, { rootMargin: '600px 0px' }) : null;
      const watch = () => { if (!io) return; io.disconnect(); const el = root.querySelector('.tr-sent'); if (el) io.observe(el); };
      const _rd = redraw; redraw = (bar) => { _rd(bar); watch(); }; watch();
      root.addEventListener('input', (ev) => { if (ev.target.id === 'trQ') { s.q = ev.target.value.trim().toLowerCase(); s.n = 50; redraw(); } });
    }
  };
  const trCnt = () => ({ all: D.traders.length, fomo: D.traders.filter((t) => t.venues.includes('fomo')).length, pumpfun: D.traders.filter((t) => t.venues.includes('pumpfun')).length, hyperliquid: D.hl.length });
  function trBar(cnt) {
    const s = S.tr;
    cnt = cnt || trCnt();
    if (s.tab === 'new') return UI.dd('trChain', '', CHAIN_OPTS, s.chain);
    return UI.seg('trVenue', [['all', 'all'], ['fomo', U.vi('fomo') + 'fomo'], ['pumpfun', U.vi('pumpfun') + 'pump.fun'], ['hyperliquid', U.vi('hyperliquid') + 'hyperliquid']], s.venue) +
      (s.venue === 'hyperliquid' ? '' : UI.dd('trChain', '', CHAIN_OPTS, s.chain)) +
      '<span class="sp"></span>' + UI.seg('trView', [['cards', 'cards'], ['table', 'table']], s.view);
  }

  // ------------------------------------------------------------------ coins
  function coList() {
    const s = S.co;
    let l = D.tokens.filter((c) => (s.chain === 'all' || c.chain === s.chain) && (!s.minT || (c.leaders || 0) >= +s.minT) && (!s.mcMin || (c.mcap || 0) >= +s.mcMin * 1e3) && (!s.mcMax || (c.mcap != null && c.mcap <= +s.mcMax * 1e3)));
    const key = { order: (c) => c.order, attention: (c) => c.attention, mcap: (c) => c.mcap, ch: (c) => c.ch[s.w], vol: (c) => c.vol.h24, liq: (c) => c.liq, buys: (c) => c.buys1h, leaders: (c) => c.leaders, since: (c) => c.sinceEntry, price: (c) => c.price, sym: (c) => c.sym.toLowerCase() }[s.sort] || ((c) => c.order);
    l.sort(nullsLast(key, s.sort === 'order' ? -s.dir : s.dir));
    return l;
  }
  const cth = (k, lab, l) => '<th class="s' + (l ? ' l' : '') + (S.co.sort === k ? ' on' + (S.co.dir > 0 ? ' asc' : '') : '') + '" data-h="coSort" data-v="' + k + '">' + lab + '</th>';
  const pileH = (c, s) => '<div class="stack">' + c.topTraders.slice(0, 3).map((id) => '<a href="' + UI.tHref(id) + '" data-link data-hc="t:' + e(id) + '" title="' + e(UI.tName(D.trader(id))) + '">' + U.av(id, s || 24, true) + '</a>').join('') + '</div>';
  function coBody() {
    const s = S.co, l = coList(), shown = l.slice(0, s.n), wl = { h1: '1h', h6: '6h', h24: '24h' }[s.w];
    if (!l.length) return P.empty('no coins match', 'loosen the filters.');
    const more = l.length > s.n ? '<div class="more-row"><button type="button" class="btn ghost" data-h="coMore">show more · ' + (l.length - s.n) + ' left</button></div>' : '';
    if (s.view === 'cards') return '<div class="ctile-grid">' + shown.map((c) => tokTile(c, 'gauge')).join('') + '</div>' + more;
    return '<div class="tbl-w"><table class="tbl"><thead><tr><th class="l">#</th>' + cth('sym', 'token', true) + cth('price', 'price') + cth('since', 'since entry') + cth('mcap', 'mcap') + cth('liq', 'liquidity') + cth('leaders', 'leaders') + cth('buys', 'buys, 1h') + '<th class="l">top traders</th><th></th></tr></thead><tbody>' +
      shown.map((c, i) => '<tr data-href="' + UI.cHref(c) + '"><td class="rk">' + (i + 1) + '</td><td class="l"><div class="row">' + UI.star('c', c.id, 13) + coin(c) + '</div></td><td class="num">' + U.price(c.price) + '</td><td class="num ' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '</td><td class="num"><b>' + U.usd(c.mcap) + '</b></td><td class="num dim">' + U.usd(c.liq) + '</td>' +
        '<td class="num" title="' + (c.leaders == null ? '' : c.leaders + ' top traders still in and ' + (c.leadersNew || 0) + ' other traders') + '">' + (c.leaders == null ? '<span class="fade">—</span>' : '<b>' + c.leaders + '</b> <span class="dim">+' + (c.leadersNew || 0) + '</span>') + '</td><td class="num">' + U.int(c.buys1h) + '</td><td class="l">' + pileH(c) + '</td><td>' + actsC(c) + '</td></tr>').join('') + '</tbody></table></div>' + more;
  }
  function coBar() {
    const s = S.co;
    return UI.dd('coChain', '', CHAIN_OPTS, s.chain) +
      '<label class="fld">leaders ≥<input data-f="minT" type="number" min="0" placeholder="any" value="' + e(s.minT) + '"></label>' +
      '<label class="fld">mcap<input data-f="mcMin" type="number" min="0" placeholder="min" value="' + e(s.mcMin) + '"><i>k</i>–<input data-f="mcMax" type="number" min="0" placeholder="max" value="' + e(s.mcMax) + '"><i>k</i></label>' +
      UI.dd('coSortDD', 'sort', [['order', 'fomo ranking'], ['leaders', 'leaders in'], ['since', 'since entry'], ['mcap', 'market cap'], ['ch', 'change'], ['buys', 'buys'], ['liq', 'liquidity']], s.sort) +
      '<span class="sp"></span>' + (D.live.tokens ? UI.live(true, 'live prices') : '') + UI.seg('coView', [['table', 'table'], ['cards', 'cards']], s.view);
  }
  P.coins = {
    title: 'coins', nav: 'coins',
    render() {
      return '<div class="page"><div class="ph ph-row"><div><h1>coins. <small id="coN">' + D.tokens.length + '</small></h1><p>what the leaders buy. find the next gem.</p></div></div>' +
        '<div class="sec-h"><div class="sec-t"><h2>perps</h2><span class="dim">hyperliquid</span></div>' + UI.live(D.live.perps) + '</div><div class="prail" id="coPerps">' + D.perps.slice(0, 12).map(perpCard).join('') + '</div>' +
        '<div class="bar" id="coBar">' + coBar() + '</div><div id="coBody">' + coBody() + '</div>' +
        '<p class="note" style="margin-top:16px">the coins, their leaders and since-entry numbers come from the public fomo.family coins board. prices, mcap and liquidity refresh live from dexscreener when it answers.</p></div>';
    },
    mount(root) {
      const s = S.co, redraw = (bar) => { if (bar) root.querySelector('#coBar').innerHTML = coBar(); root.querySelector('#coBody').innerHTML = coBody(); };
      Object.assign(UI.h, {
        coW(v) { s.w = v; redraw(1); }, coChain(v) { s.chain = v; redraw(1); }, coView(v) { s.view = v; U.save('coView', v); redraw(1); },
        coSortDD(v) { s.sort = v; s.dir = -1; redraw(1); }, coSort(v) { if (s.sort === v) s.dir = -s.dir; else { s.sort = v; s.dir = v === 'sym' ? 1 : -1; } redraw(1); }, coMore() { s.n += 40; redraw(); }
      });
      root.addEventListener('input', (ev) => { const f = ev.target.dataset.f; if (f) { s[f] = ev.target.value; redraw(); } });
    },
    on: {
      tokens() { const b = document.getElementById('coBody'); if (b && !document.querySelector('.dd.open')) b.innerHTML = coBody(); const n = document.getElementById('coN'); if (n) n.textContent = D.tokens.length; const bar = document.getElementById('coBar'); if (bar && !document.querySelector('.dd.open')) bar.innerHTML = coBar(); },
      perps() { const el = document.getElementById('coPerps'); if (el) el.innerHTML = D.perps.slice(0, 12).map(perpCard).join(''); }
    }
  };

  // ------------------------------------------------------------------ inbox
  const avb = (t, s) => '<a class="avx" href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '">' + U.av(t.id, s) + '<i>' + U.vi(t.venues[0], 13) + '</i></a>';
  const symRow = (c, tail) => '<a class="row sym" href="' + UI.cHref(c) + '" data-link data-hc="c:' + e(c.id) + '">' + U.tl(c, 22, true) + '<u>' + e(c.sym) + '</u></a>' + UI.star('c', c.id, 13) +
    '<button type="button" class="ic" data-h="copyText" data-v="' + e(c.addr) + '" title="copy contract" aria-label="copy contract"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="5" width="9" height="9" rx="2"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg></button>' +
    '<a class="ic" href="https://x.com/search?q=%24' + encodeURIComponent(c.sym) + '&f=live" target="_blank" rel="noopener" title="search on x" aria-label="search ' + e(c.sym) + ' on x"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.4L6.3 22H3.2l7.3-8.3L1 2h6.3l4.4 5.9L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z"/></svg></a>' + (tail || '');
  const fiR = (c, t, tg) => '<div class="fi-r">' + (c ? '<button type="button" class="zap" data-h="buy" data-v="' + e(c.id) + '" aria-label="quick buy ' + e(c.sym) + '">' + U.zapSvg + '</button><button type="button" class="btn sm" data-h="buy" data-v="' + e(c.id) + '">buy ' + e(c.sym) + '</button>' : '') + '<span class="fi-t">' + U.ago(t) + '</span>' + (tg ? '<button type="button" class="fi-tg" data-h="fx" aria-label="details">' + U.chev + '</button>' : '') + '</div>';
  const evItem = (ev, fresh) => {
    const t = D.trader(ev.trader), c = D.tokenById(ev.token); if (!t || !c) return '';
    return '<div class="fi ' + ev.side + (fresh ? ' new' : '') + '"><div class="fi-h">' + avb(t, 38) + '<div class="fi-n"><div class="row"><a class="fi-name" href="' + UI.tHref(t) + '" data-link data-hc="t:' + e(t.id) + '">' + e(UI.tName(t)) + '</a><span class="tag ' + ev.side + '">' + ev.side + '</span></div>' +
      '<div class="fi-b">' + symRow(c, '<b class="num">' + U.usd(ev.usd) + '</b>' + (c.mcap != null ? '<span class="meta">mcap ' + U.usd(c.mcap) + '</span>' : '')) + '</div></div>' + fiR(ev.side === 'buy' ? c : null, ev.t, true) + '</div>' +
      '<div class="fi-x"><div class="st"><span>their 30d pnl</span><b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b></div><div class="st"><span>win rate</span><b>' + (t.win == null ? '—' : t.win + '%') + '</b></div><div class="st"><span>holds</span><b>' + U.hold(t.holdMin) + '</b></div><div class="st"><span>' + e(c.sym) + ' liquidity</span><b>' + U.usd(c.liq) + '</b></div><div class="row" style="margin-left:auto">' + UI.star('t', t.id, 14) + UI.copyBtn(t) + '</div></div></div>';
  };
  const thItem = (x) => {
    const t = D.trader(x.trader), c = x.token ? D.tokenById(x.token) : null; if (!t) return '';
    const v = x.pnlUsd != null ? x.pnlUsd : x.pnlPct;
    const pl = x.pnlUsd != null ? U.usd(x.pnlUsd, { sign: true }) + (x.pnlPct != null ? ' (' + U.pct(x.pnlPct) + ')' : '') : U.pct(x.pnlPct);
    return '<div class="fi thesis"><div class="fi-h">' + avb(t, 38) + '<div class="fi-n"><div class="row"><a class="fi-name" href="' + UI.tHref(t) + '" data-link>' + e(UI.tName(t)) + '</a><span class="tag thesis">' + (x.venue === 'pumpfun' ? 'call' : 'thesis') + '</span></div>' +
      '<div class="fi-q">' + e(x.text) + '</div>' + (c ? '<div class="fi-b">' + symRow(c, '<b class="num ' + U.cls(v) + '">' + pl + '</b><span class="meta">' + (x.since === 'call' ? 'since call' : 'at post') + '</span>') + '</div>' : '') + '</div>' + fiR(c, x.t, false) + '</div></div>';
  };
  const confItem = (c, ts) => {
    const tr = c.topTraders.map(D.trader).filter(Boolean), n = Math.max(c.leaders || 0, tr.length), more = n - Math.min(5, tr.length);
    return '<div class="fi conf"><div class="fi-h"><div class="fi-stack">' + tr.slice(0, 5).map((t) => avb(t, 34)).join('') + (more > 0 ? '<span class="more">+' + more + '</span>' : '') + '</div><div class="fi-n"><div class="row"><b class="fi-name">top traders</b><span class="tag conf">confluence</span></div>' +
      '<div class="fi-b"><b>' + n + ' top traders</b><span class="meta">still in' + (c.leadersNew ? ', with ' + c.leadersNew + ' others' : '') + '</span>' + symRow(c, c.sinceEntry != null ? '<span class="meta">since entry</span><b class="num ' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '</b>' : '') + '</div></div>' + fiR(c, ts, false) + '</div></div>';
  };
  function alerts() {
    return D.tokens.filter((c) => (c.leaders || 0) >= 6 && c.topTraders.length >= 2).sort((a, b) => b.leaders - a.leaders).slice(0, 8).map((c) => ({ t: D.asOf, k: 'conf', h: confItem(c, D.asOf) }));
  }
  function ibFeed() {
    const f = S.ib.f, mine = new Set(UI.copies.map((c) => c.trader).concat(UI.favList('t')));
    let items = [];
    if (f === 'all' || f === 'buy' || f === 'sell' || f === 'following') D.activity.filter((x) => (f === 'all' || f === x.side || (f === 'following' && mine.has(x.trader)))).forEach((x) => items.push({ t: x.t, h: evItem(x) }));
    if (f === 'all' || f === 'thesis') D.theses.forEach((x) => items.push({ t: x.t, h: thItem(x) }));
    if (f === 'all' || f === 'alerts') items = items.concat(alerts());
    items.sort((a, b) => b.t - a.t);
    if (!items.length) return P.empty(f === 'following' ? 'nothing from your traders yet' : 'nothing here yet', f === 'following' ? 'favourite or copy traders and their moves show up here.' : '');
    return items.slice(0, 120).map((x) => x.h).join('');
  }
  P.inbox = {
    title: 'inbox', nav: 'inbox',
    render() {
      U.save('inboxSeen', Date.now()); window.M && M.badge();
      return '<div class="page"><div class="ph ph-row"><div><h1>inbox.</h1><p>the latest buys, theses and confluence from the traders on the board.</p></div></div>' +
        (UI.user ? '' : '<div class="lockbar"><span class="lk"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="7" width="10" height="7" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></span><div><b>sign in to filter by the traders you follow</b><span>and keep your copies and favourites across visits.</span></div><button type="button" class="btn" data-h="signin">sign in</button></div>') +
        '<div class="bar">' + UI.seg('ibF', [['all', 'all'], ['buy', 'buys'], ['thesis', 'theses'], ['alerts', 'confluence'], ['following', 'following']], S.ib.f) + '</div><div class="feed" id="feed">' + ibFeed() + '</div></div>';
    },
    mount(root) {
      UI.h.ibF = (v) => { S.ib.f = v; root.querySelectorAll('[data-h=ibF]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); root.querySelector('#feed').innerHTML = ibFeed(); };
      UI.h.fx = (v, el) => el.closest('.fi').classList.toggle('open');
    },
    on: {
      activity(ev) {
        U.save('inboxSeen', Date.now());
        const f = S.ib.f, mine = new Set(UI.copies.map((c) => c.trader).concat(UI.favList('t')));
        if (f === 'thesis' || f === 'alerts' || (f !== 'all' && f !== 'following' && f !== ev.side) || (f === 'following' && !mine.has(ev.trader))) return;
        const feed = document.getElementById('feed'); if (!feed) return;
        if (feed.querySelector('.empty')) feed.innerHTML = '';
        feed.insertAdjacentHTML('afterbegin', evItem(ev, true));
        while (feed.children.length > 150) feed.lastElementChild.remove();
      }
    }
  };

  // ------------------------------------------------------------------ portfolio
  const GEAR = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const PEN = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg>';
  const INFO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>';
  const pvEmpty = (t, s, cta) => '<div class="pv-empty"><i></i><b>' + t + '</b><span>' + s + '</span>' + (cta || '') + '</div>';
  const findBtn = (t) => '<a class="btn sm" href="/terminal/traders" data-link>' + (t || 'find a trader') + '</a>';
  const WIN = { '24h': '24h', '7d': '7d', '30d': '30d', all: 'all time' };
  P.portfolio = {
    title: 'portfolio', nav: 'portfolio',
    render() {
      const u = UI.user, st = S.pv || (S.pv = { win: '24h', pos: 'open', sort: 'size', cp: 'live', act: 'all', skip: false });
      let joined = '';
      if (u) { let j = u.joined || U.load('joined:' + u.id, null); if (!j) { j = Date.now(); U.save('joined:' + u.id, j); } joined = new Date(j).toLocaleString('en-US', { month: 'short', year: 'numeric' }).toLowerCase(); }
      const cps = u ? UI.copies.map((c) => ({ c, t: D.trader(c.trader) })).filter((x) => x.t) : [];
      const hero = '<section class="pv-hero"><div class="pv-top"><div class="pv-id">' +
        (u ? '<button type="button" class="pv-av" data-h="editProfile" title="edit profile">' + UI.uAv(u, 88) + '<span class="pv-pen">' + PEN + '</span></button>' : '<span class="pv-av"><img src="/logo/mark.svg" alt="" style="width:56%;opacity:.55;border-radius:12px"></span>') +
        '<div style="min-width:0"><div class="pv-nm"><h1 class="ell">' + (u ? e(UI.uName(u)) : 'your portfolio') + '</h1>' +
        (u ? '<a class="pv-ib" href="/terminal/account" data-link title="account & settings" aria-label="account and settings">' + GEAR + '</a><a class="pv-ib" href="/terminal/invite" data-link title="invite friends" aria-label="invite friends">' + GIFT + '</a>' : '') + '</div>' +
        '<small>' + (u ? 'joined <b>' + joined + '</b>' : 'sign in to see your balance, your copies and your trades.') + '</small></div></div>' +
        '<div class="pv-pnl"><div class="pv-pr"><span class="pv-d" title="pnl is recorded once the copy engine runs">—</span>' + UI.seg('pvWin', Object.keys(WIN).map((k) => [k, k]), st.win) + '</div><b class="pv-big num" title="pnl is recorded once the copy engine runs">—</b><small>realized pnl · ' + WIN[st.win] + ' <span class="pv-i" title="profit from positions the engine closed for you in this window, after fees. open positions count once they close.">' + INFO + '</span></small></div></div>' +
        '<div class="pv-curve"><p>nothing sold in this window yet: the curve moves when a position closes.</p></div>' +
        '<div class="pv-bar"><div><small>cash</small><b class="num" id="pvCash">' + (u ? '—' : '$0.00') + '</b></div><div class="pv-acts">' +
        (u ? '<button type="button" class="btn ghost" data-h="withdraw">withdraw</button><button type="button" class="btn" data-h="deposit">deposit</button>' : '<button type="button" class="btn" data-h="deposit">deposit</button>') + '</div></div></section>';
      const pos = '<section class="panel pv-p"><div class="pv-h"><h3>your positions <span class="dim">0</span></h3></div><div class="pv-ctl">' + UI.seg('pvPos', [['open', 'open'], ['closed', 'closed']], st.pos) +
        '<span class="pv-sort"><span class="dim">sort by</span>' + UI.seg('pvSort', [['size', 'size ↓'], ['pnl', 'pnl'], ['date', 'date']], st.sort) + '</span></div>' +
        (st.pos === 'open' ? pvEmpty('no open position', 'your next copied or bought token opens one.', findBtn()) : pvEmpty('no closed position', 'positions land here once they are sold.', findBtn())) + '</section>';
      const cpl = st.cp === 'live' && cps.length ? '<div class="pv-cps">' + cps.map((x) => '<div class="pl-row">' + who(x.t, 30) + '<div class="r">' + UI.cpSum(x.c) + '</div><button type="button" class="btn sm ghost" data-h="copy" data-v="' + e(x.t.id) + '">edit</button></div>').join('') + '</div>'
        : st.cp === 'live' ? pvEmpty('no copy yet', 'pick a trader, set a size, every buy they make is yours.', findBtn()) : pvEmpty('no closed copy', 'copies you stop show up here with what they made.', '');
      const cpp = '<section class="panel pv-c"><div class="pv-h"><div><h3>copies <span class="pv-i" title="every trader you copy, with the settings the engine uses for them.">' + INFO + '</span></h3><small class="dim">your copy settings, as the engine runs them.</small></div>' + UI.seg('pvCp', [['live', 'live'], ['closed', 'closed']], st.cp) + '</div>' + cpl + '</section>';
      const act = '<section class="panel pv-a"><div class="pv-h"><h3>activity <i class="pv-live" aria-hidden="true"></i></h3><div class="pv-ctl r"><label class="pv-sw"><input type="checkbox" id="pvSkip"' + (st.skip ? ' checked' : '') + '><i></i><span>show skipped</span></label>' +
        UI.seg('pvAct', [['all', 'all'], ['buys', 'buys'], ['sells', 'sells'], ['orders', 'orders']], st.act) + '</div></div>' +
        '<p class="pv-note">nothing yet: every buy or sell the engine runs for you lands here the second it happens. skipped trades are hidden: turn on « show skipped » to see them.' + (cps.length ? ' the copy engine is switching on soon, your settings are saved.' : '') + '</p><div class="pv-cta">' + findBtn('find a trader to copy').replace('btn sm', 'btn sm ghost') + '</div></section>';
      return '<div class="page pv">' + hero + '<div class="pv-grid">' + pos + '<div class="pv-rc">' + cpp + act + '</div></div><p class="pv-fine">fomo+ · trading involves risk. not financial advice.</p></div>';
    },
    mount(root) {
      const st = S.pv, re = () => UI.nav(location.pathname, true);
      ['win', 'pos', 'sort', 'cp', 'act'].forEach((k) => { UI.h['pv' + k[0].toUpperCase() + k.slice(1)] = (v) => { st[k] = v; re(); }; });
      const sk = root.querySelector('#pvSkip'); if (sk) sk.addEventListener('change', () => { st.skip = sk.checked; });
      if (UI.user && UI.cash) UI.cash().then((c) => { const el = document.getElementById('pvCash'); if (el && c != null) el.textContent = UI.money(c); });
      UI.onCopy = re;
    }
  };

  // ------------------------------------------------------------------ account (who you are, your money, your settings, keys)
  const SETS = () => {
    const d = { copying: true, cp: { amt: 25, maxDay: 250, tp: 150, sl: 40, sells: true }, man: { amt: 25, tp: 100, sl: 30 }, zap: 25,
      ex: { mev: true, impact: 15, slip: 15, speed: 'fast', rebuy: false, maxPos: 10, cool: 0, exit: 'mirror' }, nt: { inbox: true, browser: false, low: 10 } };
    const s = U.load('settings', {});
    return Object.assign({}, d, s, { cp: Object.assign({}, d.cp, s.cp), man: Object.assign({}, d.man, s.man), ex: Object.assign({}, d.ex, s.ex), nt: Object.assign({}, d.nt, s.nt) });
  };
  UI.sets = SETS;
  const sw = (id, on, label) => '<label class="pv-sw"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i></i>' + (label ? '<span>' + label + '</span>' : '') + '</label>';
  const nin = (id, label, v, unit) => '<label class="st-f"><span>' + label + '</span><div class="inp-w"><input class="inp" id="' + id + '" type="number" min="0" step="any" value="' + v + '"><span>' + unit + '</span></div></label>';
  const sel = (id, label, v, opts) => '<label class="st-f"><span>' + label + '</span><select class="inp" id="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
  const strow = (t, s, ctl) => '<div class="st-row"><div><b>' + t + '</b><small>' + s + '</small></div>' + ctl + '</div>';
  const CHEV = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>';
  const acCopy = (v, label) => '<span class="row ac-lr"><span class="mono ac-mono ell">' + e(v) + '</span><button type="button" class="ac-copy" data-h="copyText" data-v="' + e(v) + '" aria-label="copy ' + (label || '') + '">' + U.copyIc + '</button></span>';
  const acLine = (k, v) => '<div class="ac-line"><span class="dim">' + k + '</span>' + v + '</div>';
  // ---- money panel: withdraw form and history, all from the ledger (UI.bal, deposit.js). nothing here is estimated.
  const TXURL = { solana: 'https://solscan.io/tx/', base: 'https://basescan.org/tx/', ethereum: 'https://etherscan.io/tx/', arbitrum: 'https://arbiscan.io/tx/', polygon: 'https://polygonscan.com/tx/', bnb: 'https://bscscan.com/tx/', hyperevm: 'https://hyperevmscan.io/tx/' };
  const NETS = (coin) => (UI.CH || []).filter((c) => c.coins.some((k) => k.s === coin));
  const HOME = { sol: 'solana', eth: 'base', hype: 'hyperevm', bnb: 'bnb', pol: 'polygon', usdc: 'solana', usdt: 'ethereum' };
  const amtS = (v, coin) => (coin === 'usdc' || coin === 'usdt' ? UI.money(v) : (+(+v).toPrecision(6)).toString() + ' ' + coin.toUpperCase());
  let balLoaded = false;
  const wdBox = (t, s) => '<div class="ac-empty"><b>' + t + '</b><span>' + s + '</span></div>';
  function acWd() {
    const st = S.ac, b = UI.bal, u = UI.user;
    const seg = '<div class="seg ac-wk" role="tablist">' + [['cash', 'cash'], ['token', 'a token']].map((o) => '<button type="button" role="tab" class="' + (st.wk === o[0] ? 'on' : '') + '" aria-selected="' + (st.wk === o[0]) + '" data-h="acWk" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';
    if (!u || !u.privy) return seg + wdBox('sign in again to withdraw', 'withdrawals are tied to your fomo+ login. sign out and back in, then come back here.');
    if (!b) return seg + (balLoaded ? wdBox('couldn’t load your balance', 'nothing moved. try again in a moment.') : '<div class="ac-empty"><div class="spin"></div><span>loading your balance…</span></div>');
    const note = '<p class="ac-wnote">sent by the fomo+ team within ' + e(UI.withdrawTime()) + '. it shows below as sent, with its transaction. we never ask for a seed phrase or a password.</p>';
    const sel = (id, v, opts) => '<select class="inp" id="' + id + '">' + opts.map((o) => '<option value="' + e(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('') + '</select>';
    const form = (coin, nets, have, unit) => {
      const ch = nets.some((c) => c.id === (st.wk === 'cash' ? st.wch : st.tch)) ? (st.wk === 'cash' ? st.wch : st.tch) : (nets.find((c) => c.id === HOME[coin]) || nets[0]).id;
      if (st.wk === 'cash') st.wch = ch; else st.tch = ch;
      const net = nets.find((c) => c.id === ch);
      return '<form class="ac-wf" id="acWdF" novalidate>' +
        '<div class="ac-avail"><span class="dim">available</span><b class="num">' + amtS(have, coin) + '</b></div>' +
        (st.wk === 'token' ? '<label class="st-f"><span>token</span>' + sel('acTc', coin, b.tokens.map((t) => [t.coin, t.coin + ' · ' + amtS(t.amount, t.coin)])) + '</label>' : '') +
        '<div class="ac-w2"><label class="st-f"><span>network</span>' + sel('acNet', ch, nets.map((c) => [c.id, c.n])) + '</label>' +
        (st.wk === 'cash' ? '<label class="st-f"><span>coin</span>' + sel('acSc', coin, net.coins.filter((k) => k.s === 'usdc' || k.s === 'usdt').map((k) => [k.s, k.s])) + '</label>' : '') + '</div>' +
        '<label class="st-f"><span>amount</span><div class="inp-w"><input class="inp" id="acAmt" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + e(st.amt) + '"><button type="button" class="ac-max" data-h="acMax" data-v="' + have + '">max</button></div></label>' +
        '<label class="st-f"><span>send to · your ' + e(net.n) + ' address</span><input class="inp mono" id="acTo" autocomplete="off" spellcheck="false" placeholder="' + (net.vm === 'sol' ? 'solana address' : '0x…') + '" value="' + e(st.to) + '"></label>' +
        '<button type="submit" class="btn lg dp-block">request withdrawal</button><span class="dim dp-center" id="acWdMsg"></span>' + note + '</form>';
    };
    if (st.wk === 'cash') {
      if (!(b.cash > 0.004)) return seg + wdBox('no usdc available', 'your cash balance is empty right now. deposit first, or wait for a sale to land.');
      const nets = NETS('usdc').filter((c) => c.rpc);
      if (!nets.some((c) => c.id === st.wch)) st.wch = 'solana';
      const coin = (nets.find((c) => c.id === st.wch) || nets[0]).coins.some((k) => k.s === st.wcoin) ? st.wcoin : 'usdc';
      return seg + form(coin, nets, b.cash, 'usd');
    }
    const toks = (b.tokens || []).filter((t) => t.amount > 0);
    if (!toks.length) return seg + wdBox('no tokens available', 'you don’t hold any tokens in your account right now. coins you deposit other than usdc and usdt, and tokens your copies buy, show up here.');
    const tk = toks.find((t) => t.coin === st.tcoin) || toks[0]; st.tcoin = tk.coin;
    return seg + form(tk.coin, NETS(tk.coin).filter((c) => c.rpc), tk.amount);
  }
  function acHist() {
    const b = UI.bal; if (!b) return '';
    const rows = (b.withdrawals || []).map((w) => ({ at: w.at, out: true, w })).concat((b.deposits || []).map((d) => ({ at: d.at, d }))).sort((x, y) => (y.at > x.at ? 1 : -1)).slice(0, 12);
    if (!rows.length) return '';
    const net = (id) => ((UI.CH || []).find((c) => c.id === id) || { n: id }).n;
    const link = (ch, tx) => TXURL[ch] ? '<a class="lnk" href="' + TXURL[ch] + encodeURIComponent(tx) + '" target="_blank" rel="noopener">view tx ↗</a>' : '';
    return '<div class="ac-hist"><h3>history</h3>' + rows.map((r) => {
      const x = r.w || r.d, t = new Date(x.at).getTime();
      const st = r.w ? (x.status === 'pending' ? '<span class="tag">with our team</span>' : x.status === 'sent' ? '<span class="tag g">sent</span>' + (x.sentTx ? link(x.chain, x.sentTx) : '') : '<span class="tag r">rejected</span>' + (x.note ? '<span class="dim">' + e(x.note) + '</span>' : '')) : '<span class="tag g">credited</span>' + link(x.chain, x.tx);
      return '<div class="ac-hr"><span class="ac-hi ' + (r.w ? 'o' : 'i') + '">' + (r.w ? '↑' : '↓') + '</span><div class="ac-hm"><b>' + (r.w ? 'withdrawal' : 'deposit') + ' · ' + e(x.coin) + ' on ' + e(net(x.chain)) + '</b><small class="row">' + (isFinite(t) ? U.ago(t) : '') + st + '</small></div><b class="num ' + (r.w ? '' : 'up') + '">' + (r.w ? '−' : '+') + amtS(x.amount, x.coin) + '</b></div>';
    }).join('') + '</div>';
  }
  P.account = {
    title: 'account', nav: 'portfolio',
    render() {
      const u = UI.user;
      const head = '<div class="ac-title"><h1>account</h1><p class="dim">who you are, your money, your settings. keys at the bottom.</p></div>';
      if (!u) return '<div class="page ac">' + head + P.empty('sign in to see your account', '<button type="button" class="btn sm" data-h="signin" style="margin-top:12px">sign in</button>') + '</div>';
      const c = SETS(), cps = UI.copies.map((x) => ({ c: x, t: D.trader(x.trader) })).filter((x) => x.t);
      let j = u.joined || U.load('joined:' + u.id, null); if (!j) { j = Date.now(); U.save('joined:' + u.id, j); }
      const since = new Date(j).toLocaleString('en-US', { month: 'short', year: 'numeric' }).toLowerCase();
      const dm = UI.depMode ? UI.depMode() : 'off', code = rwCode(u), link = rwLink(u).replace(/^https?:\/\//, '');
      const how = u.addr ? (u.wallet || 'wallet') + ' · ' + U.short(u.addr) : (u.method || 'email') + (u.email ? ' · ' + u.email : u.handle ? ' · @' + String(u.handle).replace(/^@/, '') : '');
      const me = '<section class="card ac-me"><div class="row ac-mehead"><div class="row ac-meid"><button type="button" class="ac-pfp" data-h="editProfile" title="edit profile">' + UI.uAv(u, 64) + '<span class="pv-pen">' + PEN + '</span></button><div class="ac-mename"><div class="ac-name ell">' + e(UI.uName(u)) + '</div>' +
        '<div class="row ac-tags"><span class="tag ' + (dm === 'off' ? '' : 'g') + '">' + (dm === 'off' ? 'deposits open soon' : 'copy wallet ready') + '</span><span class="dim">member since ' + since + '</span></div></div></div>' +
        '<button type="button" class="btn ghost ac-out" data-h="acOut">sign out</button></div>' +
        '<div class="ac-lines">' + acLine('signs in with', '<b class="ell">' + e(how) + '</b>') + acLine('invite code', '<b>' + e(code) + '</b>') + acLine('invite link', acCopy(link, 'invite link')) + acLine('build', '<span class="mono dim">terminal · v13</span>') + '</div>' +
        '<span class="dim ac-meline">your name is your invite code. change it, or your picture, from <button type="button" class="ac-lnk" data-h="editProfile">edit profile</button>.</span></section>';
      const grp = (k, t, s, body, extra) => '<details class="ac-g" data-k="' + k + '"' + (S.stOpen === k ? ' open' : '') + '><summary class="card ac-gh"><span class="ac-gt"><b>' + t + '</b><span class="dim">' + s + '</span></span><span class="ac-gr">' + (extra || '') + CHEV + '</span></summary><div class="ac-gb">' + body + '</div></details>';
      const saved = '<p class="st-n">saved in this browser. the copy engine uses them when it switches on.</p>';
      const groups = '<h2 class="ac-h2">settings</h2><div class="ac-groups">' +
        grp('copy', 'default copy', 'your defaults when you copy a trader: size per buy, sell with them, take profit, stop loss.',
          strow('all copies', cps.length ? cps.length + ' trader' + (cps.length === 1 ? '' : 's') + ', on or off at once' : 'you are not copying anyone yet', sw('stCopying', c.copying)) +
          (cps.length ? cps.map((x) => '<div class="pl-row">' + who(x.t, 28) + '<div class="r">' + UI.cpSum(x.c) + '</div><button type="button" class="btn sm ghost" data-h="copy" data-v="' + e(x.t.id) + '">edit</button></div>').join('') : '') +
          '<div class="st-grid">' + nin('cpAmt', 'size per buy', c.cp.amt, 'usd') + nin('cpMax', 'max spend per day', c.cp.maxDay, 'usd') + nin('cpTp', 'take profit', c.cp.tp, '%') + nin('cpSl', 'stop loss', c.cp.sl, '%') + '</div>' +
          strow('sell with them', 'when the trader sells, your copy sells the same share.', sw('cpSells', c.cp.sells)) + saved) +
        grp('zap', 'instant buy', 'what ⚡ buys in one tap: the same dollar amount on every chain.',
          '<div class="st-grid">' + nin('zapAmt', '⚡ amount per tap', c.zap, 'usd') + nin('stTp', 'take profit', c.man.tp, '%') + nin('stSl', 'stop loss', c.man.sl, '%') + '</div>' + saved, '<span class="ac-zap">' + U.zapSvg + '<b class="num">$' + e(c.zap) + '</b></span>') +
        grp('exec', 'execution', 'slippage, speed, what your copies do when they sell.',
          '<div class="st-grid">' + nin('stSlip', 'max slippage', c.ex.slip, '%') + sel('stSpeed', 'speed', c.ex.speed, [['normal', 'normal · lowest fee'], ['fast', 'fast'], ['turbo', 'turbo · highest priority fee']]) +
          nin('stImpact', 'skip if price impact is over', c.ex.impact, '%') + nin('stMax', 'max open positions', c.ex.maxPos, '') + nin('stCool', 'cooldown between buys of one coin', c.ex.cool, 'min') +
          sel('stExit', 'when a copy sells', c.ex.exit, [['mirror', 'mirror the trader’s sells'], ['tpsl', 'only my take profit and stop loss'], ['both', 'whichever comes first']]) + '</div>' +
          strow('anti-mev', 'send buys through protected routes so they are harder to sandwich.', sw('stMev', c.ex.mev)) +
          strow('re-buys', 'copy a trader when they buy more of a coin you already hold.', sw('stRebuy', c.ex.rebuy)) + saved) +
        grp('nt', 'notifications', 'where alerts land, and the low balance alert.',
          strow('inbox', 'buys, theses and confluence from the traders you follow.', sw('ntInbox', c.nt.inbox)) +
          strow('browser', 'a notification on this device when one of your traders buys.', sw('ntBrowser', c.nt.browser)) +
          '<div class="st-grid">' + nin('ntLow', 'low balance alert under', c.nt.low, 'usd') + '</div>' + saved) +
        grp('sec', 'security', '2fa and how you sign in.',
          strow('sign-in', e(UI.uVia(u)) + (u.privy ? '. every sign-in is checked by privy, a one-time code or your google / apple login.' : '.'), '') +
          strow('two-step sign-in', 'an authenticator app on top of your sign-in. it switches on with withdrawals from fomo+ secure storage.', '<span class="tag">soon</span>') +
          strow('sign out', 'ends your session in this browser.', '<button type="button" class="btn sm ghost" data-h="acOut">sign out</button>')) +
        grp('api', 'api keys', 'connect your ai agents: read-only data, or trading within a budget you set.',
          strow('api keys', 'read-only keys first, then trading keys with a daily budget. none issued yet.', '<span class="tag">soon</span>') +
          strow('trades.csv', 'every buy and sell the engine ran for you. fills up once the engine runs.', '<button type="button" class="btn sm ghost" data-h="stCsv">download</button>')) + '</div>';
      const A = (window.FOMO_DEPOSIT || {}).addresses || {};
      const addrs = dm === 'shared' ? [['solana · fomo+ secure storage', A.solana, 'usdc and sol sent on solana.'], ['evm chains · fomo+ secure storage', A.evm, 'the same address on ethereum, base, arbitrum, bnb chain, hyperevm and robinhood chain.']].filter((x) => x[1]) : [];
      const keys = '<section class="card ac-keys"><div class="row"><h2>keys</h2><span class="tag r">sensitive</span></div>' +
        '<span class="dim ac-keyline">fomo+ holds your cash in secure storage, not in a wallet only you can open. there is no private key or seed phrase to export, and nobody from fomo+ will ever ask you for one.</span>' +
        (addrs.length ? '<div class="ac-addrs"><p class="ac-note"><b>where deposits go.</b> every deposit is matched to your account by its transaction hash.</p>' + addrs.map((x) => '<div class="ac-addr"><span class="dim ac-addr-r">' + x[0] + '</span>' + acCopy(x[1], x[0]) + '<span class="dim">' + x[2] + '</span></div>').join('') + '</div>' : '') +
        '<div class="row ac-keyrow"><span class="mono ac-dots">••••••••••••••••••••••••</span><button type="button" class="btn ghost" data-h="withdraw">withdraw</button></div>' +
        '<span class="dim">to move money out, request a withdrawal. our team sends it within ' + e(UI.withdrawTime ? UI.withdrawTime() : '24 hours') + ', and it shows here with its transaction.</span></section>';
      const st = S.ac || (S.ac = { tab: 'deposit', wk: 'cash', wch: 'solana', wcoin: 'usdc', tcoin: null, tch: null, amt: '', to: '' });
      if (UI.acTab) { st.tab = UI.acTab; UI.acTab = null; }
      const money = '<aside class="ac-aside"><section class="card ac-money"><div class="row ac-mh"><h2>money</h2>' + UI.seg('acTab', [['deposit', 'deposit'], ['withdraw', 'withdraw']], st.tab) + '</div>' +
        (st.tab === 'deposit' ? '<div class="ac-cash"><span class="dim">cash</span><b class="num" id="acCash">' + (UI.bal ? UI.money(UI.bal.cash) : '—') + '</b></div><div id="acDep" class="ac-dep"></div>' : '<div id="acWd" class="ac-wd">' + acWd() + '</div>') +
        '<div id="acHist">' + acHist() + '</div></section></aside>';
      return '<div class="page ac">' + head + '<div class="ac-cols"><div class="ac-left">' + me + groups + keys + '</div>' + money + '</div><p class="pv-fine">fomo+ · trading involves risk. not financial advice.</p></div>';
    },
    mount(root) {
      if (!UI.user) return;
      const re = () => UI.nav(location.pathname, true);
      const save = (fn) => { const c = SETS(); fn(c); U.save('settings', c); UI.toast('saved'); const z = root.querySelector('.ac-zap b'); if (z) z.textContent = '$' + c.zap; };
      root.querySelectorAll('details.ac-g').forEach((d) => d.addEventListener('toggle', () => { if (d.open) { S.stOpen = d.dataset.k; root.querySelectorAll('details.ac-g').forEach((o) => { if (o !== d) o.open = false; }); } else if (S.stOpen === d.dataset.k) S.stOpen = null; }));
      const on = (id, fn) => { const el = root.querySelector('#' + id); if (el) el.addEventListener('change', () => save((c) => fn(c, el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Math.max(0, +el.value || 0)))); };
      on('stCopying', (c, v) => { c.copying = v; }); on('cpAmt', (c, v) => { c.cp.amt = v; }); on('cpMax', (c, v) => { c.cp.maxDay = v; }); on('cpTp', (c, v) => { c.cp.tp = v; }); on('cpSl', (c, v) => { c.cp.sl = v; }); on('cpSells', (c, v) => { c.cp.sells = v; });
      on('zapAmt', (c, v) => { c.zap = v; }); on('stTp', (c, v) => { c.man.tp = v; }); on('stSl', (c, v) => { c.man.sl = v; });
      on('stSlip', (c, v) => { c.ex.slip = v; }); on('stSpeed', (c, v) => { c.ex.speed = v; }); on('stImpact', (c, v) => { c.ex.impact = v; }); on('stMax', (c, v) => { c.ex.maxPos = Math.round(v); }); on('stCool', (c, v) => { c.ex.cool = v; }); on('stExit', (c, v) => { c.ex.exit = v; });
      on('stMev', (c, v) => { c.ex.mev = v; }); on('stRebuy', (c, v) => { c.ex.rebuy = v; });
      on('ntInbox', (c, v) => { c.nt.inbox = v; }); on('ntLow', (c, v) => { c.nt.low = v; });
      const nb = root.querySelector('#ntBrowser');
      if (nb) nb.addEventListener('change', () => {
        if (!nb.checked) return save((c) => { c.nt.browser = false; });
        if (!('Notification' in window)) { nb.checked = false; return UI.toast('this browser doesn’t do notifications', 'bad'); }
        Notification.requestPermission().then((p) => { if (p !== 'granted') { nb.checked = false; UI.toast('notifications are blocked for this site in your browser settings', 'bad'); return; } save((c) => { c.nt.browser = true; }); });
      });
      UI.h.acTab = (v) => { S.ac.tab = v; re(); };
      const paintMoney = () => {
        balLoaded = true;
        const c = root.querySelector('#acCash'); if (c) c.textContent = UI.bal ? UI.money(UI.bal.cash) : '—';
        const h = root.querySelector('#acHist'); if (h) h.innerHTML = acHist();
        const w = root.querySelector('#acWd'); if (w && !w.contains(document.activeElement)) w.innerHTML = acWd();
      };
      const wdRe = () => { const w = root.querySelector('#acWd'); if (w) w.innerHTML = acWd(); };
      UI.h.acWk = (v) => { S.ac.wk = v; S.ac.amt = ''; wdRe(); };
      UI.h.acMax = (v) => { S.ac.amt = String(Math.floor(+v * (S.ac.wk === 'cash' ? 100 : 1e6)) / (S.ac.wk === 'cash' ? 100 : 1e6)); const i = root.querySelector('#acAmt'); if (i) i.value = S.ac.amt; };
      const onBal = () => { if (root.isConnected) paintMoney(); else window.removeEventListener('fomo:bal', onBal); };
      window.addEventListener('fomo:bal', onBal);
      root.addEventListener('input', (ev) => { if (ev.target.id === 'acAmt') S.ac.amt = ev.target.value; if (ev.target.id === 'acTo') S.ac.to = ev.target.value.trim(); });
      root.addEventListener('change', (ev) => {
        const id = ev.target.id, v = ev.target.value;
        if (id === 'acNet') { if (S.ac.wk === 'cash') S.ac.wch = v; else S.ac.tch = v; wdRe(); }
        if (id === 'acSc') { S.ac.wcoin = v; wdRe(); }
        if (id === 'acTc') { S.ac.tcoin = v; S.ac.tch = null; S.ac.amt = ''; wdRe(); }
      });
      root.addEventListener('submit', (ev) => {
        if (ev.target.id !== 'acWdF') return;
        ev.preventDefault();
        const f = ev.target, msg = f.querySelector('#acWdMsg'), btn = f.querySelector('button[type=submit]'), st = S.ac;
        const say = (t, cls) => { msg.textContent = t; msg.className = 'dim dp-center ' + (cls || ''); };
        const cash = st.wk === 'cash', coin = cash ? (f.querySelector('#acSc') || {}).value || 'usdc' : st.tcoin, chain = f.querySelector('#acNet').value;
        const amount = +String(st.amt).replace(/[$,\s]/g, ''), to = String(st.to || '').trim();
        if (!(amount > 0)) return say('enter an amount', 'down');
        if (!to) return say('paste the address to send it to', 'down');
        btn.disabled = true; say('sending your request…');
        UI.withdrawReq({ kind: cash ? 'cash' : 'token', chain, coin, amount, to }).then(() => {
          st.amt = ''; st.to = '';
          UI.toast('withdrawal requested: ' + amtS(amount, coin) + '. our team sends it within ' + UI.withdrawTime(), 'ok', 8000);
          wdRe();
        }).catch((err) => { btn.disabled = false; say(String(err && err.message || err).slice(0, 160), 'down'); });
      });
      UI.h.acOut = () => { UI.logout(); UI.go('/terminal'); };
      UI.h.stCsv = () => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['time,side,coin,chain,amount_usd,price,tokens,fee_usd,trader,tx\n'], { type: 'text/csv' }));
        a.download = 'fomo-plus-trades.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      const dep = root.querySelector('#acDep'); if (dep && UI.onboard) UI.onboard(null, { topup: true, el: dep });
      if (UI.refreshBal) UI.refreshBal(true); else paintMoney();
      UI.onCopy = re;
    }
  };
  P.settings = P.account;

  // ------------------------------------------------------------------ $FOMO+ token page
  P.token = {
    title: '$FOMO+', nav: 'token',
    render() {
      const pr = D.protocol, tvlNow = pr.tvl[pr.tvl.length - 1].v;
      return '<div class="page"><div class="tk-top"><div class="nm"><img src="/logo/mark.svg" alt="">$FOMO+</div><div class="kv"><span>price</span><b class="num">' + U.price(pr.price) + '</b></div><div class="kv"><span>mcap</span><b class="num">' + U.usd(pr.mcap) + '</b></div><div class="kv"><span>24h</span><b class="num up">' + U.pct(pr.ch24) + '</b></div><div class="kv"><span>supply burned</span><b class="num">' + pr.burned + '%</b></div><span class="sp"></span>' + UI.sample('preview · sample figures') + '</div>' +
        '<div class="tkg"><div class="card"><div class="card-h"><h3>total value locked</h3>' + UI.seg('tkTvl', [['30', '30D'], ['90', '90D'], ['all', 'ALL']], S.tk.tvl) + '</div><div class="bigv num">' + U.usd(tvlNow) + '</div><div class="subv"><b>' + U.int(pr.depositors) + '</b> depositors · <b class="up">+' + U.usd(pr.dep7) + '</b> this week</div><div class="chart" id="tvlC"></div><div id="tvlX"></div></div>' +
        '<div class="card"><div class="card-h"><h3>daily protocol fees</h3>' + UI.seg('tkFee', [['7', '7D'], ['14', '14D'], ['30', '30D'], ['all', 'ALL']], S.tk.fee) + '</div><div class="bigv num" id="feeV" style="color:var(--accent-3)"></div><div class="subv" id="feeS"></div><div class="chart" id="feeC"></div><div id="feeX"></div></div></div>' +
        '<div class="g4"><div class="stat"><div class="stat-h">token fees</div><span class="big num">' + U.usd(pr.tokenFees) + '</span><div class="sub">from trading on fomo+ coins</div></div><div class="stat"><div class="stat-h">buyback</div><span class="big num">' + U.usd(pr.buyback) + '</span><div class="sub">spent buying $FOMO+ on market</div></div><div class="stat"><div class="stat-h">burned</div><span class="big num">' + U.compact(pr.burnedAmt) + '</span><div class="sub"><b>' + pr.burned + '%</b> of supply, forever</div></div><div class="stat"><div class="stat-h">referrals paid</div><span class="big num">' + U.usd(pr.referral) + '</span><div class="sub">to people who brought friends</div></div></div>' +
        '<div class="tkg2"><div class="card"><div class="card-h"><h3>tvl by chain</h3></div><div class="chainbars" style="padding-top:16px">' + pr.chains.map((c) => '<div class="cb"><span><i style="background:' + c[1] + '"></i>' + c[0] + '</span><span class="tr"><span style="width:' + c[2] + '%;background:linear-gradient(90deg,' + c[1] + ',' + c[1] + '99)"></span></span><span class="v num">' + c[2] + '%</span></div>').join('') + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>how $FOMO+ works</h3></div><div style="padding:14px 0 6px"><div class="ce txt"><span class="ic" style="background:rgba(94,228,154,.14);color:var(--up)">' + U.zapSvg + '</span><div><b>fees → buyback</b><span>a share of every copy-trade fee buys $FOMO+</span></div></div><div class="ce txt"><span class="ic" style="background:rgba(251,125,125,.14);color:var(--down)">🔥</span><div><b>buyback → burn</b><span>bought tokens are burned, supply only goes down</span></div></div><div class="ce txt"><span class="ic" style="background:rgba(var(--accent-rgb),.2)"><img src="/logo/mark.svg" alt="" style="width:24px;border-radius:6px"></span><div><b>hold → perks</b><span>lower fees and early access for holders</span></div><a class="btn sm" href="/features.html" style="margin-left:auto">learn more</a></div></div></div></div>' +
        '<p class="note" style="margin-top:16px">$FOMO+ isn’t trading yet. every figure on this page is a sample showing how the dashboard will look; nothing here is an offer or a price. crypto is risky.</p></div>';
    },
    mount(root) {
      const pr = D.protocol;
      const drawTvl = () => { const n = S.tk.tvl === 'all' ? pr.tvl.length : +S.tk.tvl; const d = pr.tvl.slice(-n); P.chart(root.querySelector('#tvlC'), d, { color: '#5EE49A' }); root.querySelector('#tvlX').innerHTML = xLabels(d); };
      const drawFee = () => {
        const n = S.tk.fee === 'all' ? pr.fees.length : +S.tk.fee; const d = pr.fees.slice(-n), sum = d.reduce((a, x) => a + x.v, 0);
        root.querySelector('#feeV').textContent = U.usd(sum); root.querySelector('#feeS').innerHTML = 'over ' + (S.tk.fee === 'all' ? pr.fees.length + ' days' : n + ' days') + ' · avg <b>' + U.usd(sum / n) + '</b> a day';
        P.chart(root.querySelector('#feeC'), d, { bars: true, color: '#8b89ff' }); root.querySelector('#feeX').innerHTML = xLabels(d);
      };
      drawTvl(); drawFee();
      UI.h.tkTvl = (v) => { S.tk.tvl = v; root.querySelectorAll('[data-h=tkTvl]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); drawTvl(); };
      UI.h.tkFee = (v) => { S.tk.fee = v; root.querySelectorAll('[data-h=tkFee]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); drawFee(); };
    }
  };

  // ------------------------------------------------------------------ trader detail (laid out like a fomo.family trader page)
  // spot traders: their numbers, theses, buys and coins from the fomo.family board. hyperliquid wallets: live from the hyperliquid api.
  P.curve = (ys, cls) => { // ys: 0 (bottom) … 1 (top)
    if (!ys || ys.length < 2) return '';
    const n = ys.length - 1, pts = ys.map((y, i) => (i / n * 600).toFixed(1) + ',' + (142 - Math.max(0, Math.min(1, y)) * 132).toFixed(1)).join(' ');
    const id = 'cv' + Math.random().toString(36).slice(2, 7);
    return '<div class="' + (cls || 'hero-curve') + '"><svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5EE49A" stop-opacity=".28"/><stop offset="1" stop-color="#5EE49A" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon fill="url(#' + id + ')" points="0,150 ' + pts + ' 600,150"/><polyline fill="none" points="' + pts + '" stroke="#5EE49A" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>';
  };
  const norm = (s) => { if (!s) return null; const v = s.map((x) => x.v), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), r = hi - lo || 1; return v.map((x) => (x - lo) / r); };
  const VN = { fomo: 'fomo', pumpfun: 'pump.fun', hyperliquid: 'hyperliquid' };
  const yn = (k, on) => '<div class="tpc-yn">' + [['yes', true], ['no', false]].map((o) => '<button type="button" data-h="tpcSet" data-v="' + k + ':' + (o[1] ? 1 : 0) + '" class="' + (on === o[1] ? 'on' : '') + '">' + o[0] + '</button>').join('') + '</div>';
  const QI = (tip) => '<span class="tpc-q" title="' + e(tip) + '">?</span>';
  function tpcDraft(t) {
    S.tpc = S.tpc || {};
    if (!S.tpc[t.id]) { const d = UI.sets ? UI.sets().cp : { amt: 25, maxDay: 250, sells: true }, c = UI.copyOf(t.id) || {}; S.tpc[t.id] = Object.assign({ mode: 'fixed', amt: d.amt, pct: 10, first: true, sells: d.sells !== false, tp: null, sl: null, maxDay: d.maxDay || 250 }, c); }
    return S.tpc[t.id];
  }
  function copyPanel(t) {
    const c = tpcDraft(t), on = !!UI.copyOf(t.id), fx = c.mode !== 'pct';
    const lim = (k, label, tip) => '<div class="tpc-r"><span>' + label + ' ' + QI(tip) + '</span>' + (c[k] == null ? '<span class="row" style="gap:8px"><span class="dim">off</span><button type="button" class="tpc-add" data-h="tpcLim" data-v="' + k + '">+ add</button></span>'
      : '<span class="row" style="gap:6px"><span class="tpc-in"><input type="number" min="1" data-tpc="' + k + '" value="' + c[k] + '"><i>%</i></span><button type="button" class="tpc-add" data-h="tpcLim" data-v="' + k + '" aria-label="turn off">×</button></span>') + '</div>';
    return '<section class="tp-card tpc"><div class="row tpc-h"><b>copy</b><span class="row tpc-who">' + U.av(t.id, 20) + '<span class="ell">' + e(UI.tName(t)) + '</span></span></div>' +
      '<div class="tpc-seg">' + [['fixed', 'fixed $'], ['pct', '% of their buy']].map((o) => '<button type="button" data-h="tpcSet" data-v="mode:' + o[0] + '" class="' + ((o[0] === 'fixed') === fx ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>' +
      '<label class="tpc-amt"><span class="tpc-cur">' + (fx ? '$' : '') + '</span><input type="number" min="1" data-tpc="' + (fx ? 'amt' : 'pct') + '" value="' + (fx ? c.amt : c.pct) + '"><small>' + (fx ? 'per buy' : '% of each buy they make') + '</small></label>' +
      '<div class="tpc-qs">' + (fx ? [10, 25, 50, 100] : [5, 10, 25, 50]).map((a) => '<button type="button" data-h="tpcSet" data-v="' + (fx ? 'amt' : 'pct') + ':' + a + '" class="' + ((fx ? c.amt : c.pct) === a ? 'on' : '') + '">' + (fx ? '$' + a : a + '%') + '</button>').join('') + '</div>' +
      '<div class="tpc-r"><span>cash available</span><span class="row" style="gap:8px"><button type="button" class="tpc-add" data-h="deposit">add cash</button><b class="num" id="tpcCash">—</b></span></div>' +
      '<div class="tpc-r"><span>first buy only ' + QI('copy only their first buy of a coin, not the adds after it') + '</span>' + yn('first', c.first) + '</div>' +
      '<div class="tpc-r"><span>sell with them</span>' + yn('sells', c.sells) + '</div>' +
      lim('tp', 'take profit', 'sell your copy when it is up this much') + lim('sl', 'stop', 'sell your copy when it is down this much') +
      '<button type="button" class="btn lg tpc-go" data-h="tpcGo">' + (on ? 'save changes' : 'copy') + '</button>' +
      (on ? '<button type="button" class="tpc-stop" data-h="tpcStop">stop copying</button>' : '') +
      '<button type="button" class="tpc-pro" data-h="copy" data-v="' + e(t.id) + '"><span class="tag">pro</span> mode · daily cap and more</button></section>';
  }
  function fairPlay(t, live) {
    const rows = [];
    if (t.holdMin != null) rows.push(['flipper', t.holdMin < 60 ? 'yes · ' + U.hold(t.holdMin) + ' median' : 'no · ' + U.hold(t.holdMin) + ' median', t.holdMin < 60]);
    if (t.holdMin != null) rows.push(['copy lag risk', t.holdMin < 1 ? 'high: in and out in seconds' : t.holdMin < 60 ? 'medium' : 'low', t.holdMin < 1]);
    if (t.win != null) rows.push(['win rate', t.win + '% of closed trades', t.win < 30]);
    if (live && live.positions.length) { const mx = Math.max.apply(null, live.positions.map((p) => p.lev || 0)); if (mx) rows.push(['max leverage open', mx + '×', mx >= 20]); }
    if (!rows.length) return '';
    const bad = rows.some((r) => r[2]);
    return '<section class="tp-card tpf"><div class="row tpf-h"><b>fair play</b>' + (bad ? '<span class="tag r">flagged</span>' : '<span class="tag g">looks ok</span>') + '</div>' +
      rows.map((r) => '<div class="tpf-r"><span class="dim">' + r[0] + '</span><span class="' + (r[2] ? 'down' : '') + '">' + e(r[1]) + '</span></div>').join('') +
      '<p class="tpf-n">from their own numbers. a flag means copies can land late or lose more, not that anything is wrong.</p></section>';
  }
  function askBox(t) {
    const n = UI.tName(t);
    return '<section class="tp-card tpa"><button type="button" class="tpa-in" data-h="ask" data-v="tell me about ' + e(n) + '"><img src="/logo/mark.svg" alt="">ask about ' + e(n) + '…</button>' +
      ['is ' + n + ' worth copying?', 'how risky is ' + n + ' to copy?'].map((q) => '<button type="button" class="tpa-q" data-h="ask" data-v="' + e(q) + '">' + e(q) + '</button>').join('') + '</section>';
  }
  const tokOf = (sym) => D.tokens.find((c) => c.sym === sym);
  function trHero(t, live) {
    const per = S.tpPer || '30D', sp = live ? live.series : null;
    const pers = live ? ['24H', '7D', '30D', 'ALL'].filter((k) => sp[k]) : ['30D'];
    const cur = live && sp[per] ? per : live && sp['30D'] ? '30D' : pers[0];
    const pnl = live && sp[cur] ? sp[cur][sp[cur].length - 1].v - sp[cur][0].v : t.pnl[30];
    const curve = live && sp[cur] ? P.curve(norm(sp[cur])) : P.curve(t.curve30);
    const facts = [];
    if (t.copiers != null) facts.push('<b>' + U.count(t.copiers) + '</b> copiers');
    if (t.trades != null) facts.push('<b>' + U.int(t.trades) + '</b> closed');
    if (t.holdMin != null) facts.push('<b>' + U.hold(t.holdMin) + '</b> median hold');
    if (t.rank >= 0) facts.push('<b>#' + (t.rank + 1) + '</b> on fomo, 30d');
    if (t.kind === 'perps' && t.hlRank < 1e9) facts.push('<b>#' + (t.hlRank + 1) + '</b> on hyperliquid, 30d');
    if (t.kind === 'perps' && t.style) facts.push('<b>' + e(t.style) + '</b>');
    const hlx = t.kind === 'perps' ? [['score', t.score == null ? '—' : t.score + '<small class="dim">/100</small>'], ['roi 30d', t.roi[30] == null ? '—' : '<span class="' + U.cls(t.roi[30]) + '">' + U.roi(t.roi[30]) + '</span>', 'deposits left out'], ['win rate', t.win == null ? '—' : t.win + '%']] : [];
    const bot = live ? [['account value', U.usd(live.value)], ['available', U.usd(live.free), 'cash in the account']].concat(hlx)
      : t.kind === 'perps' ? [['account value', t.equity == null ? '—' : U.usd(t.equity), 'on the snapshot']].concat(hlx) : [['still in tokens', t.upnl == null ? '—' : '<span class="' + U.cls(t.upnl) + '">' + U.usd(t.upnl, { sign: true }) + '</span>', 'unrealised'], ['roi 30d', t.roi[30] == null ? '—' : '<span class="' + U.cls(t.roi[30]) + '">' + U.roi(t.roi[30]) + '</span>'], ['win rate', t.win == null ? '—' : t.win + '%'], ['volume', U.usd(t.vol)], ['bags', U.int(t.bags)]];
    return '<section class="tp-hero"' + (t.glow ? ' style="--tg:' + e(t.glow) + '"' : '') + '><div class="tp-glow"></div>' + curve +
      '<div class="tp-top"><div class="tp-id"><span class="tp-av">' + U.av(t.id, 96, true) + '<span class="tp-avb">' + U.marks(t.venues, 22) + '</span></span><div style="min-width:0"><div class="row tp-nm"><h1 class="ell">' + e(UI.tName(t)) + '</h1>' + UI.star('t', t.id, 16, 'ibtn') + '</div>' +
      '<div class="row tp-facts">' + (t.kind === 'perps' ? hlTags(t, 4) : '') + t.venues.map((v) => '<span class="tp-ven">' + U.vi(v, 14) + VN[v] + '</span>').join('') + facts.map((f) => '<span>' + f + '</span>').join('') +
      (t.handle ? '<a class="lnk" href="https://x.com/' + encodeURIComponent(t.handle) + '" target="_blank" rel="noopener">@' + e(t.handle) + '</a>' : '') + '</div></div></div>' +
      '<div class="tp-pn"><div class="row tp-per"><span>' + (t.kind === 'perps' ? 'pnl' : 'realized pnl') + ' · ' + ({ '24H': 'last 24 hours', '7D': 'last 7 days', '30D': 'last 30 days', ALL: 'all time' })[cur] + '</span>' +
      '<div class="tp-pseg">' + pers.map((k) => '<button type="button" data-h="tpPer" data-v="' + k + '" class="' + (k === cur ? 'on' : '') + '">' + k + '</button>').join('') + '</div></div>' +
      '<b class="num tp-big ' + U.cls(pnl) + '">' + U.usd(pnl, { sign: true }) + '</b></div></div>' +
      '<div class="row tp-bot">' + bot.filter((x) => x[1] !== '—').map((x) => '<div><span>' + x[0] + '</span><b class="num">' + x[1] + '</b>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</div>').join('') + '</div></section>';
  }
  function topRow(items) {
    if (!items.length) return '';
    return '<div class="tp-tops">' + items.slice(0, 4).map((x, i) => '<a class="tp-top1"' + (x.href ? ' href="' + x.href + '" data-link' : '') + '><div class="row"><span class="tag ' + (i ? '' : 'y') + '">' + x.k + ' #' + (i + 1) + '</span><span class="dim ell">' + e(x.sub || '') + '</span></div>' +
      '<div class="row tp-tv">' + x.icon + '<b class="num ' + U.cls(x.usd) + '">' + U.usd(x.usd, { sign: true }) + '</b>' + (x.pct != null ? '<small class="' + U.cls(x.pct) + '">' + (x.pct >= 0 ? '▲' : '▼') + ' ' + Math.abs(Math.round(x.pct)) + '%</small>' : '') + '</div></a>').join('') + '</div>';
  }
  function spotBody(t) {
    const st = S.tpv || (S.tpv = { sort: 'size', act: 'all' });
    const linked = D.coinsOf(t.id), hold = linked.map((x) => x.c), why = {}; linked.forEach((x) => { why[x.c.id] = x.why; });
    const ths = D.theses.filter((x) => x.trader === t.id);
    const tops = ths.filter((x) => x.pnlUsd != null && x.token).sort((a, b) => b.pnlUsd - a.pnlUsd).map((x) => { const c = D.tokenById(x.token); return c ? { k: 'top call', sub: c.sym, usd: x.pnlUsd, pct: x.pnlPct, icon: U.tl(c, 22, true), href: UI.cHref(c) } : null; }).filter(Boolean);
    const key = { size: (c) => -(c.mcap || 0), pnl: (c) => -(c.sinceEntry == null ? -1e9 : c.sinceEntry), date: (c) => c.order == null ? 1e9 : c.order }[st.sort];
    const pos = '<section class="tp-card tpp"><div class="row tp-ch"><h3>their coins <span class="dim">' + hold.length + '</span></h3><span class="row tp-srt"><span class="dim">sort by</span>' + UI.seg('tpSort', [['size', 'mcap ↓'], ['pnl', 'since entry'], ['date', 'board']], st.sort) + '</span></div>' +
      (hold.length ? hold.slice().sort((a, b) => key(a) - key(b)).map((c) => '<a class="tp-pos" href="' + UI.cHref(c) + '" data-link>' + U.tl(c, 32) + '<div class="tp-pl"><b>' + e(c.sym) + '</b><small>' + e(why[c.id].join(' · ')) + (c.leaders != null ? ' · ' + c.leaders + ' top traders in' : '') + '</small></div><div class="tp-pr"><b class="num">' + U.usd(c.mcap) + '</b>' +
        (c.sinceEntry != null ? '<span class="tp-pill ' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '</span>' : '<small class="dim">mcap</small>') + '</div></a>').join('')
        : '<p class="tp-none">no coins of theirs on the fomo.family coins board, theses or buys right now. their full holdings are on <a class="lnk" href="' + e(t.src) + '" target="_blank" rel="noopener">fomo.family</a>.</p>') + '</section>';
    let ev = D.activity.filter((x) => x.trader === t.id).map((x) => ({ t: x.t, c: D.tokenById(x.token), act: 'buy', usd: x.usd, mc: null }))
      .concat(ths.map((x) => ({ t: x.t, c: x.token ? D.tokenById(x.token) : null, act: 'thesis', usd: x.pnlUsd, mc: x.nowMcap || x.entryMcap, txt: x.text })));
    if (st.act === 'buys') ev = ev.filter((x) => x.act === 'buy'); if (st.act === 'theses') ev = ev.filter((x) => x.act === 'thesis');
    ev.sort((a, b) => b.t - a.t);
    const act = '<section class="tp-card tpv"><div class="row tp-ch">' + UI.seg('tpAct', [['all', 'all'], ['buys', 'buys'], ['theses', 'theses']], st.act) + '<span class="dim tp-src"><i class="dot"></i>from fomo.family</span></div>' +
      (ev.length ? '<div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">token</th><th class="l">action</th><th>amount</th><th>mcap</th><th>time</th></tr></thead><tbody>' +
        ev.slice(0, S.tpN || 12).map((x) => '<tr' + (x.c ? ' data-href="' + UI.cHref(x.c) + '"' : '') + ' title="' + e(x.txt || '') + '"><td class="l">' + (x.c ? '<span class="row" style="gap:8px">' + U.tl(x.c, 24) + '<b>' + e(x.c.sym) + '</b></span>' : '<span class="dim">—</span>') + '</td><td class="l"><span class="tp-act ' + (x.act === 'buy' ? 'b' : 't') + '">' + x.act + '</span></td>' +
          '<td class="num ' + (x.act === 'thesis' ? U.cls(x.usd) : '') + '">' + (x.usd == null ? '—' : U.usd(x.usd, x.act === 'thesis' ? { sign: true } : undefined)) + '</td><td class="num dim">' + (x.mc ? U.usd(x.mc) + ' mc' : x.c && x.c.mcap ? U.usd(x.c.mcap) + ' mc' : '—') + '</td><td class="num dim">' + U.ago(x.t) + '</td></tr>').join('') + '</tbody></table></div>' +
        (ev.length > (S.tpN || 12) ? '<button type="button" class="tp-more" data-h="tpMore">show more</button>' : '')
        : '<p class="tp-none">no buys or theses of theirs on the fomo.family pages right now. their full trade history is on <a class="lnk" href="' + e(t.src) + '" target="_blank" rel="noopener">fomo.family</a>.</p>') + '</section>';
    const ds = deepStats([['realized 30 d', t.pnl[30] == null ? null : '<span class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</span>'], ['roi 30 d', t.roi[30] == null ? null : U.roi(t.roi[30])], ['unrealized', t.upnl == null ? null : U.usd(t.upnl, { sign: true })],
      ['trades closed', t.trades == null ? null : U.int(t.trades)], ['win rate', t.win == null ? null : t.win + '%', t.win != null && t.trades ? Math.round(t.win * t.trades / 100) + ' won · ' + (t.trades - Math.round(t.win * t.trades / 100)) + ' lost' : ''], ['median hold', t.holdMin == null ? null : U.hold(t.holdMin)],
      ['volume', t.vol == null ? null : U.usd(t.vol)], ['bags', t.bags == null ? null : U.int(t.bags)], ['coins linked', hold.length || null], ['theses & calls', ths.length || null],
      ['best call', tops[0] ? e(tops[0].sub) + ' ' + U.usd(tops[0].usd, { sign: true }) : null], ['copiers', t.copiers == null ? null : U.count(t.copiers)]]);
    return topRow(tops) + '<div class="tp-g2">' + pos + '<div class="tp-col">' + thesesCard(t) + act + '</div></div>' + circleCard(t) + ds;
  }
  function hlBody(t, L, H) {
    const deep = H && !H.err ? hlDeep(t, H) : t.full && !H ? '<section class="tp-card"><p class="tp-none">loading their copy.top read…</p></section>' : '';
    if (!L) return '<div class="tp-g2"><section class="tp-card"><p class="tp-none">loading this wallet from hyperliquid…</p></section><section class="tp-card"></section></div>' + deep;
    if (L.err) return '<section class="tp-card"><p class="tp-none">couldn’t reach hyperliquid right now (' + e(L.err) + '). <a class="lnk" href="' + e(t.src) + '" target="_blank" rel="noopener">open the wallet on the explorer ↗</a></p></section>' + deep;
    const st = S.tpv || (S.tpv = { sort: 'size', act: 'all' });
    const icon = (coin) => { const c = tokOf(coin); return c ? U.tl(c, 22, true) : '<span class="tp-ci">' + e(coin.slice(0, 1)) + '</span>'; };
    const tops = L.fills.filter((f) => f.pnl > 0).sort((a, b) => b.pnl - a.pnl).map((f) => ({ k: 'top trade', sub: f.coin, usd: f.pnl, pct: null, icon: icon(f.coin) }));
    const key = { size: (p) => -Math.abs(p.value), pnl: (p) => -p.upnl, date: (p) => p.coin }[st.sort];
    const ps = L.positions.slice().sort((a, b) => (st.sort === 'date' ? a.coin.localeCompare(b.coin) : key(a) - key(b)));
    const pos = '<section class="tp-card tpp"><div class="row tp-ch"><h3>their positions <span class="dim">' + ps.length + '</span></h3><span class="row tp-srt"><span class="dim">sort by</span>' + UI.seg('tpSort', [['size', 'size ↓'], ['pnl', 'pnl'], ['date', 'a–z']], st.sort) + '</span></div>' +
      (ps.length ? ps.map((p) => '<div class="tp-pos">' + icon(p.coin) + '<div class="tp-pl"><b>' + e(p.coin) + ' <span class="tp-side ' + (p.size > 0 ? 'up' : 'down') + '">' + (p.size > 0 ? 'long' : 'short') + (p.lev ? ' ' + p.lev + '×' : '') + '</span></b><small>' + Math.abs(p.size).toPrecision(4).replace(/\.?0+$/, '') + ' ' + e(p.coin) + ' · entry ' + U.price(p.entry) + (p.liq ? ' · liq ' + U.price(p.liq) : '') + '</small></div>' +
        '<div class="tp-pr"><b class="num">' + U.usd(p.value) + '</b><span class="tp-pill ' + U.cls(p.upnl) + '">' + U.usd(p.upnl, { sign: true }) + ' · ' + U.pct(p.roe) + '</span></div></div>').join('') : '<p class="tp-none">no open positions right now.</p>') + '</section>';
    let fs = L.fills; if (st.act === 'buys') fs = fs.filter((f) => f.buy); if (st.act === 'sells') fs = fs.filter((f) => !f.buy);
    const act = '<section class="tp-card tpv"><div class="row tp-ch">' + UI.seg('tpAct', [['all', 'all'], ['buys', 'buys'], ['sells', 'sells']], st.act) + '<span class="dim tp-src"><i class="dot on"></i>live from the chain</span></div>' +
      (fs.length ? '<div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">market</th><th class="l">action</th><th>amount</th><th>closed pnl</th><th>time</th></tr></thead><tbody>' +
        fs.slice(0, S.tpN || 12).map((f) => '<tr><td class="l"><span class="row" style="gap:8px">' + icon(f.coin) + '<b>' + e(f.coin) + '</b></span></td><td class="l"><span class="tp-act ' + (f.buy ? 'b' : 's') + '">' + e(String(f.dir).toLowerCase()) + '</span></td><td class="num">' + U.usd(f.usd) + '</td><td class="num ' + U.cls(f.pnl) + '">' + (f.pnl ? U.usd(f.pnl, { sign: true }) : '—') + '</td><td class="num dim">' + U.ago(f.t) + '</td></tr>').join('') + '</tbody></table></div>' +
        (fs.length > (S.tpN || 12) ? '<button type="button" class="tp-more" data-h="tpMore">show more</button>' : '') : '<p class="tp-none">no trades in the recent history.</p>') + '</section>';
    const inn = L.ledger.filter((x) => x.type === 'deposit').reduce((s, x) => s + x.usd, 0), out = L.ledger.filter((x) => x.type === 'withdraw').reduce((s, x) => s + Math.abs(x.usd), 0);
    const money = L.ledger.length ? '<section class="tp-card tpm"><div class="row tp-ch"><h3>money in &amp; out</h3><span class="dim">last 6 months</span></div><div class="tp-mio"><span class="up num">+' + U.usd(inn) + ' in</span><span class="down num">−' + U.usd(out) + ' out</span></div>' +
      L.ledger.slice(0, 8).map((x) => '<div class="tp-pos"><span class="tp-ci">' + (x.type === 'deposit' ? '↓' : '↑') + '</span><div class="tp-pl"><b>' + (x.type === 'deposit' ? 'deposit' : 'withdrawal') + '</b><small>' + U.ago(x.t) + '</small></div><div class="tp-pr"><b class="num ' + (x.type === 'deposit' ? 'up' : 'down') + '">' + (x.type === 'deposit' ? '+' : '−') + U.usd(Math.abs(x.usd)) + '</b></div></div>').join('') + '</section>' : '';
    const ct = closedTrades(L.fills), won = ct.filter((x) => x.pnl > 0).length, sorted = ct.slice().sort((a, b) => b.pnl - a.pnl);
    const dc = H && !H.err && H.deep && H.deep.cal && H.deep.cal.length ? H.deep.cal.filter((c) => c[2] || c[1]).map((c) => ({ t: new Date(c[0] + 'T12:00:00').getTime(), pnl: c[1] })) : null;
    const cal = calCard(dc || ct), ends = H && !H.err && H.deep ? '' : endsCard(ct);
    const ds = deepStats([['account value', U.usd(L.value)], ['available', U.usd(L.free)], ['trades closed', ct.length ? U.int(ct.length) : null, 'in their recent fills'], ['win rate', ct.length ? Math.round(won / ct.length * 100) + '%' : null, ct.length ? won + ' won · ' + (ct.length - won) + ' lost' : ''],
      ['best trade', sorted[0] && sorted[0].pnl > 0 ? e(sorted[0].coin) + ' ' + U.usd(sorted[0].pnl, { sign: true }) : null], ['worst trade', sorted.length && sorted[sorted.length - 1].pnl < 0 ? e(sorted[sorted.length - 1].coin) + ' ' + U.usd(sorted[sorted.length - 1].pnl, { sign: true }) : null],
      ['markets traded', new Set(L.fills.map((f) => f.coin)).size || null], ['open positions', L.positions.length]]);
    return topRow(tops) + '<div class="tp-g2">' + pos + '<div class="tp-col">' + act + money + '</div></div>' + (cal || ends ? '<div class="tp-g2 tp-g2e">' + (cal || '<div></div>') + (ends || '<div></div>') + '</div>' : '') + deep + ds;
  }
  // ---- a hyperliquid wallet's copy.top read, saved in the repo (terminal/hl/<address>.json, tools/copytop/hl_build.py)
  const HLB = [['lt5', '≤ −5%', '#C94B4E'], ['m5', '−5 to −1%', '#E07B7D'], ['m1', '−1 to 0%', '#E8A3A3'], ['p1', '0 to +1%', '#9EDCC0'], ['p5', '+1 to +5%', '#4fd18f'], ['gt5', '≥ +5%', '#2fbf78']];
  const PARTS = [['performance', 'performance'], ['regularity', 'regularity'], ['risk', 'risk'], ['copyability', 'how copyable'], ['activity', 'activity']], PC = ['#8f8dff', '#5b9cf5', '#3fbf7f', '#c9a14a', '#e0794f'];
  const pc1 = (v) => (v == null ? null : Math.round(v * 100) + '%');
  const kv = (rows) => '<div class="tdeep-g">' + rows.filter((r) => r[1] != null).map((r) => '<div><span>' + r[0] + '</span><b class="num">' + r[1] + '</b>' + (r[2] ? '<small>' + r[2] + '</small>' : '') + '</div>').join('') + '</div>';
  function hlDeep(t, H) {
    const m = H.m || {}, D2 = H.deep || null, P2 = H.parts || null, W = H.win || {};
    let h = '';
    if (P2 || t.score != null) {
      h += '<section class="tp-card hl-sc"><div class="row tp-ch"><h3>copy.top score</h3><span class="dim">out of 100: risk, regularity, performance, how copyable, activity</span></div><div class="row hl-sc-r">' + scoreG(m.score != null ? m.score : t.score, 84) +
        (P2 ? '<div class="hl-sc-b"><div class="hl-sc-bar">' + PARTS.map((p, i) => (P2[p[0]] > 0 ? '<i style="width:' + P2[p[0]] + '%;background:' + PC[i] + '" title="' + p[1] + ' ' + P2[p[0]] + '"></i>' : '')).join('') + '</div>' +
          '<div class="hl-sc-k">' + PARTS.map((p, i) => '<span><i class="dot" style="background:' + PC[i] + '"></i>' + p[1] + ' <b class="num">' + (P2[p[0]] == null ? '—' : P2[p[0]]) + '</b></span>').join('') + '</div>' + (P2.thin ? '<p class="tpf-n">few trades so far, so the score leans on less data.</p>' : '') + '</div>' : '') + '</div></section>';
    }
    const k = [['profit factor', m.profitFactor == null ? null : (+m.profitFactor).toFixed(2), 'won over lost, capped at 10'], ['max drawdown', m.maxDd30dPct == null ? null : Math.round(m.maxDd30dPct) + '%', m.currentDdPct > .05 ? Math.round(m.currentDdPct) + '% below the peak now' : 'last 30 days'],
      ['median hold', m.medianHoldMin == null ? null : U.hold(m.medianHoldMin)], ['leverage', m.leverageUsual == null ? null : (+m.leverageUsual).toFixed(1) + '×', m.leveragePeak ? 'peak ' + (+m.leveragePeak).toFixed(1) + '×' : ''],
      ['long share', pc1(m.longShare), 'of what they trade'], ['trades a day', m.tradesPerDay == null ? null : (+m.tradesPerDay).toFixed(1)], ['avg trade', m.avgTradeUsd == null ? null : U.usd(m.avgTradeUsd)], ['roi 7d', m.roi7d == null ? null : U.roi(m.roi7d * 100)],
      ['pnl 7d', W['7d'] ? U.usd(W['7d'].pnl, { sign: true }) : null], ['pnl all time', W.all ? U.usd(W.all.pnl, { sign: true }) : null], ['volume 30d', W['30d'] ? U.usd(W['30d'].vol) : null], ['taker', pc1(m.takerRatio), 'of fills that take liquidity']];
    if (k.some((r) => r[1] != null)) h += '<section class="tp-card"><div class="row tp-ch"><h3>how they trade</h3><span class="dim tp-src"><i class="dot"></i>from copy.top</span></div>' + kv(k) + '</section>';
    if (!D2) return h;
    const T2 = D2.tot || {}, ic = (c) => '<span class="tl" style="width:22px;height:22px"><span class="tl-i"><img src="' + D.perpLogo(c) + '" alt="" loading="lazy" onerror="this.parentNode.textContent=\'' + e(String(c).slice(0, 1)) + '\'"></span></span>';
    const sd = D2.sides || {}, lg = sd.long || {}, sh = sd.short || {};
    h += '<section class="tp-card"><div class="row tp-ch"><h3>last ' + ((D2.cov && D2.cov.days) || 60) + ' days</h3><span class="dim">' + U.int(T2.closed) + ' closed · ' + U.int(T2.won) + ' won · ' + U.int(T2.lost) + ' lost</span></div>' +
      kv([['net', T2.net == null ? null : '<span class="' + U.cls(T2.net) + '">' + U.usd(T2.net, { sign: true }) + '</span>', 'after fees and funding'], ['fees', T2.fees == null ? null : U.usd(T2.fees)], ['funding', T2.funding == null ? null : U.usd(T2.funding, { sign: true })], ['volume', T2.volume == null ? null : U.usd(T2.volume)],
        ['longs', lg.closed ? '<span class="' + U.cls(lg.net) + '">' + U.usd(lg.net, { sign: true }) + '</span>' : null, lg.closed ? lg.won + ' of ' + lg.closed + ' won' : ''], ['shorts', sh.closed ? '<span class="' + U.cls(sh.net) + '">' + U.usd(sh.net, { sign: true }) + '</span>' : null, sh.closed ? sh.won + ' of ' + sh.closed + ' won' : '']]) + '</section>';
    const E2 = D2.ends, bk = E2 && E2.buckets ? E2.buckets : [], mx = Math.max.apply(null, bk.map((b) => b.n).concat(1)), ex = E2 && E2.exits;
    if (bk.some((b) => b.n)) h += '<section class="tp-card tend"><div class="row tp-ch"><h3>how trades end</h3><span class="dim">' + (E2.winRate == null ? '' : Math.round(E2.winRate * 100) + '% won') + (E2.medianHoldMin != null ? ' · ' + U.hold(E2.medianHoldMin) + ' median hold' : '') + '</span></div><div class="tend-g">' +
      HLB.map((b) => { const n = (bk.find((x) => x.key === b[0]) || {}).n || 0; return '<div class="tend-c" title="' + b[1] + ' · ' + n + ' trade' + (n === 1 ? '' : 's') + '"><b class="num">' + n + '</b><i style="height:' + (n ? Math.max(2, n / mx * 100) : 0) + '%;background:' + b[2] + '"></i><span>' + b[1] + '</span></div>'; }).join('') +
      '</div><p class="tpf-n">return on the position’s size.' + (ex ? ' exits: ' + [['tp', 'take profit'], ['sl', 'stop loss'], ['hand', 'by hand'], ['liq', 'liquidated'], ['flip', 'flipped']].filter((x) => ex[x[0]]).map((x) => ex[x[0]] + ' ' + x[1]).join(' · ') : '') + '</p></section>';
    const mk = (D2.markets || []).slice().sort((a, b) => Math.abs(b.net || 0) - Math.abs(a.net || 0));
    if (mk.length) h += '<section class="tp-card"><div class="row tp-ch"><h3>markets <span class="dim">' + mk.length + '</span></h3></div><div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">market</th><th>closed</th><th>won</th><th>net</th><th>long</th><th>short</th><th>volume</th></tr></thead><tbody>' +
      mk.slice(0, S.hlMk || 10).map((x) => '<tr><td class="l"><span class="row" style="gap:8px">' + ic(x.coin) + '<b>' + e(x.coin) + '</b></span></td><td class="num">' + U.int(x.closed) + '</td><td class="num">' + U.int(x.won) + '</td><td class="num ' + U.cls(x.net) + '"><b>' + U.usd(x.net, { sign: true }) + '</b></td>' +
        '<td class="num ' + U.cls(x.long && x.long.net) + '">' + (x.long && x.long.closed ? U.usd(x.long.net, { sign: true }) : '<span class="fade">—</span>') + '</td><td class="num ' + U.cls(x.short && x.short.net) + '">' + (x.short && x.short.closed ? U.usd(x.short.net, { sign: true }) : '<span class="fade">—</span>') + '</td><td class="num dim">' + U.usd(x.volume) + '</td></tr>').join('') + '</tbody></table></div>' +
      (mk.length > (S.hlMk || 10) ? '<button type="button" class="tp-more" data-h="hlMk">show all ' + mk.length + '</button>' : '') + '</section>';
    const rc = D2.recent || [];
    if (rc.length) h += '<section class="tp-card"><div class="row tp-ch"><h3>closed trades <span class="dim">' + rc.length + '</span></h3><span class="dim tp-src"><i class="dot"></i>from copy.top</span></div><div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">market</th><th class="l">side</th><th>entry → exit</th><th>size</th><th>net</th><th>return</th><th>held</th><th class="l">exit</th><th>closed</th></tr></thead><tbody>' +
      rc.slice(0, S.hlRc || 12).map((x) => '<tr><td class="l"><span class="row" style="gap:8px">' + ic(x.coin) + '<b>' + e(x.coin) + '</b></span></td><td class="l"><span class="tp-act ' + (x.side === 'long' ? 'b' : 's') + '">' + e(x.side) + '</span></td><td class="num dim">' + U.price(x.entryPx) + ' → ' + U.price(x.exitPx) + '</td><td class="num">' + U.usd(x.maxUsd) + '</td>' +
        '<td class="num ' + U.cls(x.net) + '"><b>' + U.usd(x.net, { sign: true }) + '</b></td><td class="num ' + U.cls(x.ret) + '">' + (x.ret == null ? '—' : U.pct(x.ret * 100)) + '</td><td class="num dim">' + U.hold(x.holdMin) + '</td><td class="l dim">' + e(({ tp: 'take profit', sl: 'stop loss', hand: 'by hand', liq: 'liquidated', flip: 'flipped' })[x.exit] || x.exit || '') + '</td><td class="num dim">' + U.ago(x.closedAt) + '</td></tr>').join('') + '</tbody></table></div>' +
      (rc.length > (S.hlRc || 12) ? '<button type="button" class="tp-more" data-h="hlRc">show more</button>' : '') + '</section>';
    const mo = D2.money;
    if (mo && mo.rows && mo.rows.length) h += '<section class="tp-card tpm"><div class="row tp-ch"><h3>money in &amp; out</h3><span class="dim">since ' + U.day(new Date(mo.since)) + '</span></div>' +
      mo.rows.slice(0, 8).map((x) => '<div class="tp-pos"><span class="tp-ci">⇄</span><div class="tp-pl"><b class="mono">' + e(U.short(x.cp)) + '</b><small>' + U.int(x.n) + ' transfer' + (x.n === 1 ? '' : 's') + (x.last ? ' · last ' + U.ago(x.last) + ' ago' : '') + '</small></div><div class="tp-pr">' + (x.in ? '<b class="num up">+' + U.usd(x.in) + '</b>' : '') + (x.out ? '<b class="num down">−' + U.usd(x.out) + '</b>' : '') + '</div></div>').join('') + '</section>';
    return h;
  }
  // ---- realized by day, how trades end, who trades with them, theses & calls, deep stats
  const ymd = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function closedTrades(fills) { // hyperliquid fills that closed something, with the return on the position closed
    return fills.filter((f) => f.pnl && f.sz > 0).map((f) => {
      const entry = f.buy ? f.px + f.pnl / f.sz : f.px - f.pnl / f.sz;
      return { coin: f.coin, t: f.t, pnl: f.pnl, ret: entry > 0 ? f.pnl / (entry * f.sz) * 100 : null };
    });
  }
  function calCard(trades) {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 28);
    const days = {}; trades.forEach((x) => { const d = new Date(x.t); if (d >= start) { const k = ymd(d); days[k] = (days[k] || 0) + x.pnl; } });
    const ks = Object.keys(days); if (!ks.length) return '';
    const mx = Math.max.apply(null, ks.map((k) => Math.abs(days[k]))) || 1, best = ks.reduce((a, k) => (days[k] > days[a] ? k : a), ks[0]);
    let cells = '';
    for (let i = 0; i < 35; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = ymd(d), v = days[k], fut = d > now, a = v ? (0.22 + 0.68 * Math.min(1, Math.abs(v) / mx)).toFixed(2) : 0;
      const lab = i === 0 || d.getDate() === 1 ? MON[d.getMonth()] + ' ' + d.getDate() : d.getDate();
      cells += '<div class="tcal-d' + (fut ? ' fut' : '') + '"' + (v ? ' style="background:rgba(' + (v > 0 ? '70,207,140' : '214,84,92') + ',' + a + ')"' : '') + ' title="' + e(U.day(d)) + (v ? ' · ' + U.usd(v, { sign: true }) : '') + '"><span>' + lab + '</span>' + (fut ? '' : '<b class="num">' + (v ? U.usd(v, { sign: true }) : '—') + '</b>') + '</div>';
    }
    const bd = new Date(best.split('-')[0], best.split('-')[1] - 1, best.split('-')[2]);
    return '<section class="tp-card tcal"><div class="row tp-ch"><h3>realized by day</h3>' + (days[best] > 0 ? '<span class="dim">best day <b class="up num">' + U.usd(days[best], { sign: true }) + '</b> · ' + U.day(bd) + '</span>' : '') + '</div>' +
      '<div class="tcal-g">' + ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((x) => '<i>' + x + '</i>').join('') + cells + '</div>' +
      '<div class="row tcal-k"><span><i class="dot r"></i>loss</span><span><i class="dot f"></i>flat</span><span><i class="dot g"></i>gain</span><span>darker = bigger</span></div></section>';
  }
  function endsCard(trades) {
    const rs = trades.map((x) => x.ret).filter((x) => x != null); if (rs.length < 3) return '';
    const B = [['< −50%', (r) => r < -50, '#d6545c'], ['−50% to 0%', (r) => r < 0, '#e89394'], ['0% to +50%', (r) => r < 50, '#86d8b4'], ['+50% to +100%', (r) => r < 100, '#4fd18f'], ['×2 to ×6', (r) => r < 500, '#46cf8c'], ['> ×6', () => true, '#2fbf78']];
    const n = B.map(() => 0); rs.forEach((r) => { n[B.findIndex((b) => b[1](r))]++; });
    const mx = Math.max.apply(null, n) || 1, big = n[4] + n[5];
    return '<section class="tp-card tend"><div class="row tp-ch"><h3>how trades end</h3><span class="dim"><b>' + big + '</b> did ×2 or more</span></div><div class="tend-g">' +
      B.map((b, i) => '<div class="tend-c" title="' + b[0] + ' · ' + n[i] + ' trade' + (n[i] === 1 ? '' : 's') + '"><b class="num">' + n[i] + '</b><i style="height:' + (n[i] ? Math.max(2, n[i] / mx * 100) : 0) + '%;background:' + b[2] + '"></i><span>' + b[0] + '</span></div>').join('') +
      '</div><p class="tpf-n">' + rs.length + ' closed trades, return on the size of the position closed.</p></section>';
  }
  const LC = ['#c9a14a', '#3fbf7f', '#7b6cf0', '#2fa37a', '#e0794f', '#5b9cf5'];
  function circleCard(t) {
    const mine = D.tokens.filter((c) => c.topTraders && c.topTraders.includes(t.id)); if (!mine.length) return '';
    const m = {}; mine.forEach((c) => c.topTraders.forEach((id) => { if (id !== t.id) (m[id] = m[id] || []).push(c); }));
    const ps = Object.keys(m).map((id) => ({ t: D.trader(id), coins: m[id] })).filter((x) => x.t).sort((a, b) => b.coins.length - a.coins.length || (b.t.pnl[30] || 0) - (a.t.pnl[30] || 0));
    if (!ps.length) return '';
    const sh = ps.slice(0, 6), SL = [[20, 22], [80, 22], [20, 78], [80, 78], [8, 50], [92, 50]], shared = new Set(); ps.forEach((x) => x.coins.forEach((c) => shared.add(c.id)));
    const best = ps.filter((x) => x.t.pnl[30] != null).sort((a, b) => b.t.pnl[30] - a.t.pnl[30])[0], cl = ps[0], n = UI.tName(t);
    const tile = (k, v, s) => '<div class="tcir-s"><span>' + k + '</span><b>' + v + '</b><small>' + s + '</small></div>';
    const syms = (cs) => cs.map((c) => '<span class="row tcir-sym">' + U.tl(c, 16, true) + e(c.sym) + '</span>').join('');
    return '<section class="tp-card tcir"><div class="row tp-ch"><h3>who trades with them <span class="dim">· on the fomo.family coins board</span></h3><span class="dim">top traders listed on the same coins</span></div>' +
      '<div class="tcir-st">' + tile('on the same coins', ps.length, ps.length === 1 ? 'trader' : 'traders') + tile('shared coins', shared.size, 'of their ' + mine.length + ' on the board') + tile('closest', e(UI.tName(cl.t)), cl.coins.length + ' coin' + (cl.coins.length === 1 ? '' : 's') + ' together') +
        (best ? tile('best of them', '<span class="' + U.cls(best.t.pnl[30]) + '">' + U.usd(best.t.pnl[30], { sign: true }) + '</span>', e(UI.tName(best.t)) + ' · realized 30 d') : '') + '</div>' +
      '<div class="tcir-b"><div class="tcir-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + sh.map((x, i) => '<line x1="50" y1="50" x2="' + SL[i][0] + '" y2="' + SL[i][1] + '" stroke="' + LC[i] + '" stroke-width="' + (1 + x.coins.length * 0.6) + '" vector-effect="non-scaling-stroke" opacity=".85"/>').join('') + '</svg>' +
        '<div class="tcir-n me" style="left:50%;top:50%">' + U.av(t.id, 46, true) + '<b class="ell">' + e(n) + '</b><small>' + mine.length + ' coins on the board</small></div>' +
        sh.map((x, i) => '<a class="tcir-n" href="' + UI.tHref(x.t) + '" data-link data-hc="t:' + e(x.t.id) + '" style="left:' + SL[i][0] + '%;top:' + SL[i][1] + '%">' + U.av(x.t.id, 38, true) + '<b class="ell">' + e(UI.tName(x.t)) + '</b><small>' + x.coins.map((c) => e(c.sym)).join(' · ') + '</small></a>').join('') + '</div>' +
        '<div class="tcir-side"><div class="tcir-k"><span class="dim">closest</span><a class="row" href="' + UI.tHref(cl.t) + '" data-link style="gap:8px">' + U.av(cl.t.id, 24, true) + '<b class="ell">' + e(UI.tName(cl.t)) + '</b></a><div class="row tcir-tags">' + syms(cl.coins) + '</div></div>' +
        '<div class="tcir-k"><span class="dim">how to read it</span><p>lines join ' + e(n) + ' to traders fomo.family lists as top traders on the same coins. thicker line, more coins in common.</p></div></div></div>' +
      '<div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">trader</th><th class="l">coins together</th><th>shared</th><th>realized 30 d</th><th>roi 30 d</th><th>win rate</th></tr></thead><tbody>' +
        ps.slice(0, 12).map((x) => '<tr data-href="' + UI.tHref(x.t) + '"><td class="l"><span class="row" style="gap:8px">' + U.av(x.t.id, 22, true) + '<b class="ell">' + e(UI.tName(x.t)) + '</b></span></td><td class="l"><span class="row tcir-tags">' + syms(x.coins) + '</span></td><td class="num">' + x.coins.length + '</td>' +
          '<td class="num ' + U.cls(x.t.pnl[30]) + '">' + (x.t.pnl[30] == null ? '—' : U.usd(x.t.pnl[30], { sign: true })) + '</td><td class="num ' + U.cls(x.t.roi[30]) + '">' + (x.t.roi[30] == null ? '—' : U.roi(x.t.roi[30])) + '</td><td class="num">' + (x.t.win == null ? '—' : x.t.win + '%') + '</td></tr>').join('') + '</tbody></table></div></section>';
  }
  function thesesCard(t) {
    const ths = D.theses.filter((x) => x.trader === t.id).sort((a, b) => b.t - a.t); if (!ths.length) return '';
    const all = S.tpTh === t.id;
    return '<section class="tp-card tpth"><div class="row tp-ch"><h3>theses &amp; calls <span class="dim">' + ths.length + '</span></h3></div>' +
      (all ? ths : ths.slice(0, 3)).map((x, i) => { const c = x.token ? D.tokenById(x.token) : null, vn = x.venue === 'pumpfun' ? 'pumpfun' : 'fomo';
        return '<div class="tpth-i"' + (c ? ' data-go="' + UI.cHref(c) + '"' : '') + '><div class="row tpth-h">' + (c ? U.tl(c, 20, true) + '<b>' + e(c.sym) + '</b>' : '') + '<span class="dim">' + e(U.day(x.t)) + '</span>' + (i === 0 ? '<span class="tag">latest</span>' : '') + '<span class="pftag">' + U.vi(vn) + U.VENUES[vn].n + '</span></div>' +
          '<p>“' + e(x.text) + '”</p>' + (x.entryMcap && x.nowMcap ? '<div class="tpth-f num">entry ' + U.usd(x.entryMcap) + ' → ' + U.usd(x.nowMcap) + (x.pnlPct != null ? ' <span class="' + U.cls(x.pnlPct) + '">' + U.pct(x.pnlPct) + '</span>' : '') + '</div>' : x.pnlUsd != null ? '<div class="tpth-f num ' + U.cls(x.pnlUsd) + '">' + U.usd(x.pnlUsd, { sign: true }) + '</div>' : '') + '</div>'; }).join('') +
      (ths.length > 3 ? '<button type="button" class="tp-more" data-h="tpTh">' + (all ? 'show fewer' : 'show all ' + ths.length + ' theses &amp; calls') + '</button>' : '') + '</section>';
  }
  function deepStats(rows) {
    rows = rows.filter((r) => r[1] != null && r[1] !== '—' && r[1] !== '');
    if (!rows.length) return '';
    return '<details class="tp-card tdeep"><summary class="row"><b>deep stats</b><span class="dim ell">' + rows.map((r) => r[0]).slice(0, 6).join(' · ') + '</span><i class="tdeep-c">⌄</i></summary><div class="tdeep-g">' +
      rows.map((r) => '<div><span>' + r[0] + '</span><b class="num">' + r[1] + '</b>' + (r[2] ? '<small>' + r[2] + '</small>' : '') + '</div>').join('') + '</div></details>';
  }
  // ---- spot traders with their full copy.top profile (terminal/tr/<id>.json, built by tools/copytop/build.py)
  // every number below is one copy.top returned for that trader on the day of the snapshot; a missing one shows as a dash.
  const FC = {}; // id -> profile json, or {err}
  D.traderFull = (id) => FC[id] || null;
  D.loadFull = (id) => FC[id] && !FC[id].err ? Promise.resolve(FC[id]) : fetch('/terminal/tr/' + encodeURIComponent(id) + '.json', { cache: 'force-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { const tk = {}; Object.keys(d.tok || {}).forEach((k) => { const i = k.indexOf('/'), x = d.tok[k], have = D.tokenById(k); tk[k] = have || { id: k, chain: k.slice(0, i), addr: k.slice(i + 1), sym: x[0] || '?', logo: x[1] ? x[1] + (/dexscreener\.com/.test(x[1]) && x[1].indexOf('?') < 0 ? '?width=96&height=96&format=auto' : '') : null }; }); d.T = tk; d.id = id; FC[id] = d; return d; },
      (err) => { FC[id] = { err: String(err && err.message || err) }; return FC[id]; });
  const PERW = { '7D': '7', '30D': '30', '60D': '60' };
  const dago = (iso) => (iso ? U.ago(Date.parse(iso)) : '—');
  const pctR = (r) => (r == null ? '' : (r >= 0 ? '+' : '−') + (Math.abs(r * 100) >= 1000 ? U.int(Math.abs(r * 100)) : Math.abs(r * 100).toFixed(Math.abs(r) < .1 ? 1 : 0)) + '%');
  const tkA = (F, k, size, link) => { const c = F.T[k]; if (!c) return ''; const lg = U.tl(c, size || 28); return link === false ? lg : lg; };
  const tkHref = (c) => (['solana', 'ethereum', 'bsc', 'base'].includes(c.chain) || D.tokenById(c.id) ? UI.cHref(c) : null);
  const EXPL = { solana: 'https://solscan.io/account/', ethereum: 'https://etherscan.io/address/', bsc: 'https://bscscan.com/address/', base: 'https://basescan.org/address/' };
  function fullWin(F) { const k = PERW[S.tpPer] || '30', w = F.w[k] && F.w[k].ok !== undefined ? F.w[k] : F.w['30']; return { k: w === F.w[k] ? k : '30', w: w || {} }; }
  function fullHero(t, F) {
    const { k, w } = fullWin(F), cur = k + 'D';
    const pers = ['7D', '30D', '60D'].filter((p) => F.w[PERW[p]]);
    const cum = (w.cum || []).map((v) => ({ v })), pnl = w.total;
    const facts = [];
    if (F.copiers != null) facts.push('<b>' + U.count(F.copiers) + '</b> copiers');
    if (F.followers != null) facts.push('<b>' + U.count(F.followers) + '</b> followers');
    if (w.closed != null) facts.push('<b>' + U.int(w.closed) + '</b> closed');
    if (t.rank >= 0) facts.push('<b>#' + (t.rank + 1) + '</b> on the board');
    const n = (w.closed || 0) + (w.openN || 0), avg = w.invested != null && n ? w.invested / n : null;
    const wr = w.win, wbar = wr == null ? '' : '<i class="tp-wbar"><i style="width:' + Math.round(wr * 100) + '%"></i></i>';
    const bot = [
      ['roi', w.roi == null ? '—' : '<span class="' + U.cls(w.roi) + '">' + pctR(w.roi) + '</span>', w.closed ? 'on ' + U.int(w.closed) + ' closed' : ''],
      ['win rate', wr == null ? '—' : Math.round(wr * 100) + '%' + wbar, wr == null ? (w.closed != null && w.closed < 10 ? 'needs 10 closed' : '') : U.int(w.wins) + ' won · ' + U.int(w.closed - w.wins) + ' lost'],
      ['median hold', w.hold && w.hold.med != null ? U.hold(w.hold.med) : '—', w.holdSrc === 'ours' ? 'first buy → first sell' : 'first buy → last sell'],
      ['avg position', avg == null ? '—' : U.usd(avg), n ? U.int(n) + ' position' + (n === 1 ? '' : 's') : ''],
      ['available', F.bal && F.bal.usd != null ? U.usd(F.bal.usd) : '—', 'cash in their wallets']];
    return '<section class="tp-hero"' + (t.glow ? ' style="--tg:' + e(t.glow) + '"' : '') + '><div class="tp-glow"></div>' + (cum.length > 1 ? P.curve(norm(cum)) : P.curve(t.curve30)) +
      '<div class="tp-top"><div class="tp-id"><span class="tp-av">' + U.av(t.id, 96, true) + '<span class="tp-avb">' + U.marks(t.venues, 22) + '</span></span><div style="min-width:0"><div class="row tp-nm"><h1 class="ell">' + e(UI.tName(t)) + '</h1>' + UI.star('t', t.id, 16, 'ibtn') + '</div>' +
      '<div class="row tp-facts">' + t.venues.map((v) => '<span class="tp-ven">' + U.vi(v, 14) + VN[v] + '</span>').join('') + facts.map((f) => '<span>' + f + '</span>').join('') +
      (F.x ? '<a class="lnk" href="https://x.com/' + encodeURIComponent(F.x) + '" target="_blank" rel="noopener">@' + e(F.x) + '</a>' : '') + '</div></div></div>' +
      '<div class="tp-pn"><div class="row tp-per"><span>realized pnl · last ' + k + ' days</span>' +
      '<div class="tp-pseg">' + pers.map((p) => '<button type="button" data-h="tpPer" data-v="' + p + '" class="' + (p === cur ? 'on' : '') + '">' + p + '</button>').join('') + '</div></div>' +
      '<b class="num tp-big ' + U.cls(pnl) + '">' + (pnl == null ? '—' : U.usd(pnl, { sign: true })) + '</b>' +
      (w.unreal ? '<span class="tp-unr ' + U.cls(w.unreal) + '">unrealized <b class="num">' + U.usd(w.unreal, { sign: true }) + '</b></span>' : '') + '</div></div>' +
      '<div class="row tp-bot">' + bot.map((x) => '<div><span>' + x[0] + '</span><b class="num">' + x[1] + '</b>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</div>').join('') + '</div></section>';
  }
  function fullPositions(F) {
    const st = S.tpv, which = st.pst || 'open', P0 = F['pos_' + which] || { total: 0, rows: [] };
    const sk = { size: (r) => -(which === 'open' ? r[2] || 0 : r[1] || 0), pnl: (r) => -(r[3] || 0), date: (r) => -Date.parse((which === 'open' ? r[5] : r[6]) || 0) }[st.sort] || ((r) => 0);
    const rows = P0.rows.slice().sort((a, b) => sk(a) - sk(b)), lim = S.tpPN || 25;
    const row = (r) => { const c = F.T[r[0]]; if (!c) return ''; const h = tkHref(c), tag = h ? 'a' : 'div';
      const sub = which === 'open' ? 'opened ' + dago(r[5]) + ' · put in ' + U.usd(r[1]) : 'closed ' + dago(r[6]) + ' · put in ' + U.usd(r[1]);
      return '<' + tag + ' class="tp-pos"' + (h ? ' href="' + h + '" data-link' : '') + '>' + U.tl(c, 32) + '<div class="tp-pl"><b>' + e(c.sym) + '</b><small>' + sub + '</small></div><div class="tp-pr"><b class="num">' + (which === 'open' ? U.usd(r[2]) : U.usd(r[3], { sign: true })) + '</b>' +
        '<span class="row" style="gap:6px;justify-content:flex-end">' + (which === 'open' && r[3] != null ? '<small class="num ' + U.cls(r[3]) + '">' + U.usd(r[3], { sign: true }) + '</small>' : '') + (r[4] != null ? '<span class="tp-pill ' + U.cls(r[4]) + '">' + pctR(r[4]) + '</span>' : '') + '</span>' +
        (which === 'open' && !r[2] ? '<small class="dim">no market</small>' : '') + '</div></' + tag + '>'; };
    return '<section class="tp-card tpp"><div class="row tp-ch"><h3>their positions <span class="dim">' + U.int(P0.total) + '</span></h3></div>' +
      '<div class="row tp-ch">' + UI.seg('tpPst', [['open', 'open'], ['closed', 'closed']], which) + '<span class="row tp-srt"><span class="dim">sort by</span>' + UI.seg('tpSort', [['size', 'size ↓'], ['pnl', 'pnl'], ['date', 'date']], st.sort) + '</span></div>' +
      (rows.length ? rows.slice(0, lim).map(row).join('') + (rows.length > lim ? '<button type="button" class="tp-more" data-h="tpPMore">show more · ' + (rows.length - lim) + ' left</button>' : '') +
        (P0.total > rows.length && rows.length <= lim ? '<p class="tpf-n">' + rows.length + ' of ' + U.int(P0.total) + ' shown: copy.top lists positions 50 at a time per sort.</p>' : '')
        : '<p class="tp-none">no ' + which + ' positions on copy.top.</p>') + '</section>';
  }
  function fullTheses(F) {
    if (!F.th.length) return '';
    const all = S.tpTh === F.id, ths = F.th.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    return '<section class="tp-card tpth"><div class="row tp-ch"><h3>their theses <span class="dim">' + ths.length + '</span></h3></div>' +
      (all ? ths : ths.slice(0, 3)).map((x, i) => { const c = F.T[x.k], h = c && tkHref(c), vn = x.pf === 'pumpfun' ? 'pumpfun' : 'fomo';
        const foot = x.pnl != null ? '<b class="num ' + U.cls(x.pnl) + '">' + U.usd(x.pnl, { sign: true }) + '</b>' + (x.retNow != null ? ' <span class="' + U.cls(x.retNow) + '">(' + pctR(x.retNow) + ')</span>' : '') + ' <span class="dim">since post</span>'
          : x.pct != null ? '<b class="num ' + U.cls(x.pct) + '">' + U.pct(x.pct) + '</b> <span class="dim">at post</span>' : '';
        return '<div class="tpth-i"' + (h ? ' data-go="' + h + '"' : '') + '><div class="row tpth-h">' + (c ? U.tl(c, 20, true) + '<b>' + e(c.sym) + '</b>' : '') + '<span class="dim">' + e(U.day(x.at)) + '</span>' + (i === 0 ? '<span class="tag">latest</span>' : '') + '<span class="pftag">' + U.vi(vn) + U.VENUES[vn].n + '</span></div>' +
          '<p>“' + e(x.text) + '”</p><div class="row tpth-f2"><span>' + foot + '</span>' + (x.pos != null ? '<span class="dim">holding <b class="num">' + U.usd(x.pos) + '</b> when posted</span>' : '') + '</div></div>'; }).join('') +
      (ths.length > 3 ? '<button type="button" class="tp-more" data-h="tpTh">' + (all ? 'show fewer' : 'show all ' + ths.length + ' theses') + '</button>' : '') + '</section>';
  }
  function fullAct(F) {
    const st = S.tpv; let ev = F.act; if (st.act === 'buys') ev = ev.filter((x) => x[1] === 'buy'); if (st.act === 'sells') ev = ev.filter((x) => x[1] === 'sell');
    const lim = S.tpN || 12;
    return '<section class="tp-card tpv"><div class="row tp-ch">' + UI.seg('tpAct', [['all', 'all'], ['buys', 'buys'], ['sells', 'sells']], st.act === 'theses' ? 'all' : st.act) + '<span class="dim tp-src"><i class="dot"></i>from the chain · saved ' + e(U.day(D.asOf)) + '</span></div>' +
      (ev.length ? '<div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">token</th><th class="l">action</th><th>amount</th><th>mcap</th><th>time</th></tr></thead><tbody>' +
        ev.slice(0, lim).map((x) => { const c = F.T[x[2]], h = c && tkHref(c);
          return '<tr' + (h ? ' data-href="' + h + '"' : '') + '><td class="l">' + (c ? '<span class="row" style="gap:8px">' + U.tl(c, 24) + '<b>' + e(c.sym) + '</b></span>' : '—') + '</td><td class="l"><span class="tp-act ' + (x[1] === 'buy' ? 'b' : 's') + '">' + e(x[1]) + '</span></td>' +
            '<td class="num">' + U.usd(x[3]) + '</td><td class="num dim">' + (x[4] ? U.usd(x[4]) + ' mc' : '') + '</td><td class="num dim">' + U.ago(Date.parse(x[0])) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (ev.length > lim ? '<button type="button" class="tp-more" data-h="tpMore">show more</button>' : '')
        : '<p class="tp-none">no ' + (st.act === 'all' ? 'trades' : st.act) + ' on copy.top in the last 30 days.</p>') + '</section>';
  }
  function fullMoney(F) {
    const rows = (F.money.rows || []).slice().sort((a, b) => (b.in + b.out) - (a.in + a.out)); if (!rows.length) return '';
    const lim = S.tpMN || 8, inn = rows.reduce((s, x) => s + (x.in || 0), 0), out = rows.reduce((s, x) => s + (x.out || 0), 0);
    const KL = { wallet: 'a wallet', infra: 'exchange or service', leader: 'a trader we follow', cex: 'an exchange' };
    return '<section class="tp-card tpm"><div class="row tp-ch"><h3>money in &amp; out</h3>' + (F.money.since ? '<span class="dim">since ' + e(U.day(F.money.since)) + '</span>' : '') + '</div>' +
      '<div class="tp-mio"><span class="up num">+' + U.usd(inn) + ' in</span><span class="down num">−' + U.usd(out) + ' out</span></div>' +
      rows.slice(0, lim).map((x) => { const nm = x.handles && x.handles[0], bt = nm && D.trader(nm), ex = EXPL[x.chain], n = (x.inN || 0) + (x.outN || 0);
        const named = bt ? null : nm && !/^pf_/.test(nm) ? nm : x.kind === 'infra' ? 'exchange or service' : null;
        const whoH = bt ? '<a href="' + UI.tHref(bt) + '" data-link><b>' + e(UI.tName(bt)) + '</b></a>' : '<b>' + e(named || U.short(x.cp)) + '</b>';
        const sub = [bt || named ? U.short(x.cp) : '', x.kind !== 'infra' ? KL[x.kind] || x.kind : '', x.linked ? 'linked wallet' : ''].filter(Boolean).join(' · ');
        return '<div class="tp-pos">' + (bt ? U.av(bt.id, 30, true) : '<span class="tp-ci">' + (x.kind === 'infra' ? '⇄' : '◎') + '</span>') + '<div class="tp-pl">' + whoH + '<small>' + e(sub) + '</small></div>' +
          '<div class="tp-pr"><span class="row" style="gap:8px;justify-content:flex-end">' + (x.in ? '<b class="num up">+' + U.usd(x.in) + ' in</b>' : '') + (x.out ? '<b class="num down">−' + U.usd(x.out) + ' out</b>' : '') + (ex ? '<a class="dim" href="' + ex + encodeURIComponent(x.cp) + '" target="_blank" rel="noopener" aria-label="explorer">↗</a>' : '') + '</span>' +
          '<small class="dim">' + n + ' transfer' + (n === 1 ? '' : 's') + ' · ' + e(U.day(x.first)) + (x.last && U.day(x.last) !== U.day(x.first) ? ' → ' + e(U.day(x.last)) : '') + '</small></div></div>'; }).join('') +
      (rows.length > lim ? '<button type="button" class="tp-more" data-h="tpMMore">show more · ' + (rows.length - lim) + ' left</button>' : '') + '</section>';
  }
  function fullCal(F) {
    const { w } = fullWin(F), days = w.days || [], daily = w.daily || []; if (!days.length) return '';
    const v = {}; days.forEach((d, i) => { v[d] = daily[i] || 0; });
    const first = new Date(days[0] + 'T00:00:00'), last = new Date(days[days.length - 1] + 'T00:00:00');
    const start = new Date(first); start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    const nz = days.filter((d) => v[d]), mx = Math.max.apply(null, nz.map((d) => Math.abs(v[d])).concat([1])), best = nz.reduce((a, d) => (a == null || v[d] > v[a] ? d : a), null);
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    let cells = '';
    for (let d = new Date(start), i = 0; d <= last || (i % 7); d.setDate(d.getDate() + 1), i++) {
      const k = iso(d), x = v[k], out = !(k in v), a = x ? (0.25 + 0.65 * Math.min(1, Math.abs(x) / mx)).toFixed(2) : 0;
      const lab = i === 0 || d.getDate() === 1 ? MON[d.getMonth()] + ' ' + d.getDate() : d.getDate(), tops = (F.dayTop[k] || []).map((y) => (F.T[y[0]] ? F.T[y[0]].sym : '?') + ' ' + U.usd(y[1], { sign: true })).join(', ');
      cells += '<div class="tcal-d' + (out ? ' fut' : '') + '"' + (x ? ' style="background:rgba(' + (x > 0 ? '70,207,140' : '214,84,92') + ',' + a + ')"' : '') + ' title="' + e(U.day(d)) + (x ? ' · ' + U.usd(x, { sign: true }) : '') + (tops ? ' · ' + e(tops) : '') + '"><span>' + lab + '</span>' + (out ? '' : '<b class="num">' + (x ? U.usd(x, { sign: true }) : '—') + '</b>') + '</div>';
    }
    return '<section class="tp-card tcal"><div class="row tp-ch"><h3>realized by day</h3>' + (best && v[best] > 0 ? '<span class="dim">best day <b class="up num">' + U.usd(v[best], { sign: true }) + '</b> · ' + U.day(best + 'T12:00:00') + '</span>' : '') + '</div>' +
      '<div class="tcal-g">' + ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((x) => '<i>' + x + '</i>').join('') + cells + '</div>' +
      '<div class="row tcal-k"><span><i class="dot r"></i>loss</span><span><i class="dot f"></i>flat</span><span><i class="dot g"></i>gain</span><span>darker = bigger</span></div></section>';
  }
  function fullEnds(F) {
    const { w } = fullWin(F), n = w.dist || []; if (!n.length || !n.some(Boolean)) return '';
    const B = [['< −50%', '#d6545c'], ['−50% to 0%', '#e89394'], ['0% to +50%', '#86d8b4'], ['+50% to +100%', '#4fd18f'], ['×2 to ×6', '#46cf8c'], ['> ×6', '#2fbf78']];
    const mx = Math.max.apply(null, n) || 1, big = (n[4] || 0) + (n[5] || 0);
    return '<section class="tp-card tend"><div class="row tp-ch"><h3>how trades end</h3><span class="dim"><b>' + big + '</b> did ×2 or more</span></div><div class="tend-g">' +
      B.map((b, i) => '<div class="tend-c" title="' + b[0] + ' · ' + (n[i] || 0) + ' trade' + (n[i] === 1 ? '' : 's') + '"><b class="num">' + (n[i] || 0) + '</b><i style="height:' + (n[i] ? Math.max(2, n[i] / mx * 100) : 0) + '%;background:' + b[1] + '"></i><span>' + b[0] + '</span></div>').join('') +
      '</div><p class="tpf-n">' + n.reduce((s, x) => s + x, 0) + ' trades closed in the last ' + fullWin(F).k + ' days, return on what went in.</p></section>';
  }
  const whoTr = (h, size) => { const bt = D.trader(h); return bt ? '<a class="row" href="' + UI.tHref(bt) + '" data-link style="gap:8px;min-width:0">' + U.av(bt.id, size, true) + '<b class="ell">' + e(UI.tName(bt)) + '</b></a>'
    : '<span class="row" style="gap:8px;min-width:0">' + U.av(h, size, true) + '<b class="ell">' + e(/^pf_/.test(h) ? 'pump.fun ' + h.slice(3, 9) : h) + '</b></span>'; };
  function fullCircle(t, F) {
    const cr = F.circle.rows || [], af = F.after.rows || [], n = UI.tName(t); if (!cr.length && !af.length) return '';
    const REL = { follower: 'buys after them', leader: 'buys before them', sync: 'in their circle' };
    let body = '';
    if (cr.length) {
      const sh = cr.slice(0, 6), SL = [[20, 22], [80, 22], [20, 78], [80, 78], [8, 50], [92, 50]];
      body += '<div class="tcir-b"><div class="tcir-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + sh.map((x, i) => '<line x1="50" y1="50" x2="' + SL[i][0] + '" y2="' + SL[i][1] + '" stroke="' + LC[i] + '" stroke-width="' + (1 + (x.tokens || 1) * 0.6) + '" vector-effect="non-scaling-stroke" opacity=".85"/>').join('') + '</svg>' +
        '<div class="tcir-n me" style="left:50%;top:50%">' + U.av(t.id, 46, true) + '<b class="ell">' + e(n) + '</b></div>' +
        sh.map((x, i) => { const bt = D.trader(x.h); return '<' + (bt ? 'a href="' + UI.tHref(bt) + '" data-link' : 'div') + ' class="tcir-n" style="left:' + SL[i][0] + '%;top:' + SL[i][1] + '%">' + U.av(bt ? bt.id : x.h, 38, true) + '<b class="ell">' + e(bt ? UI.tName(bt) : /^pf_/.test(x.h) ? 'pump.fun ' + x.h.slice(3, 9) : x.h) + '</b><small>' + x.shared.map((y) => e(F.T[y[0]] ? F.T[y[0]].sym : '?')).join(' · ') + '</small></' + (bt ? 'a' : 'div') + '>'; }).join('') + '</div>' +
        '<div class="tcir-side"><div class="tcir-k"><span class="dim">how to read it</span><p>lines join ' + e(n) + ' to traders whose first buys of the same rare coins came within 60 s of theirs, over 30 days. thicker line, more coins in common.</p></div></div></div>' +
        '<div class="tbl-w tp-tw"><table class="tbl"><thead><tr><th class="l">trader</th><th class="l">how</th><th class="l">coins together</th><th>avg gap</th><th>realized 30 d</th><th>win rate</th></tr></thead><tbody>' +
        cr.slice(0, 12).map((x) => '<tr><td class="l">' + whoTr(x.h, 22) + '</td><td class="l dim">' + e(REL[x.rel] || x.rel || '') + '</td><td class="l"><span class="row tcir-tags">' + x.shared.map((y) => { const c = F.T[y[0]]; return c ? '<span class="row tcir-sym">' + U.tl(c, 16, true) + e(c.sym) + ' <span class="dim">' + y[1] + 's</span></span>' : ''; }).join('') + '</span></td>' +
          '<td class="num">' + (x.dt == null ? '—' : x.dt + ' s') + '</td><td class="num ' + U.cls(x.s && x.s.realized30) + '">' + (x.s && x.s.realized30 != null ? U.usd(x.s.realized30, { sign: true }) : '—') + '</td><td class="num">' + (x.s && x.s.winRate != null ? Math.round(x.s.winRate * 100) + '%' : '—') + '</td></tr>').join('') + '</tbody></table></div>';
    } else body += '<p class="tp-none" style="text-align:left">no one shares 2 rare coins with ' + e(n) + ' in 30 days, so there’s no circle to draw. here is who bought right after them on any coin.</p>';
    if (af.length) body += '<div class="row tp-ch" style="margin-top:14px"><h3 style="font-size:14px">bought right after them</h3><span class="dim">' + (F.after.total || af.length) + ' traders · within 60 s · 30 days</span></div><div class="taf-g">' +
      af.slice(0, 12).map((x) => '<div class="taf-r">' + whoTr(x.h, 26) + '<span class="dim ell">' + x.toks.slice(0, 3).map((y) => e(F.T[y[0]] ? F.T[y[0]].sym : '?') + ' ' + y[1] + 's').join(' · ') + '</span><span class="sp"></span><span class="taf-n"><b class="num">' + x.n + '×</b><small class="dim">' + x.dt + ' s after</small></span></div>').join('') + '</div>';
    return '<section class="tp-card tcir"><div class="row tp-ch"><h3>who trades with them <span class="dim">· 30 days</span></h3></div>' + body + '</section>';
  }
  function fullTops(F) {
    return (F.top || []).filter((x) => x.gain > 0).map((x) => { const c = F.T[x.k]; return c ? { k: 'top trade', sub: c.sym + (x.open ? ' · still open' : ''), usd: x.gain, pct: x.ret == null ? null : x.ret * 100, icon: U.tl(c, 22, true), href: tkHref(c) } : null; }).filter(Boolean);
  }
  function fullBody(t, F) {
    const { k, w } = fullWin(F), b = F.bags || {}, best = (F.best || [])[0], worst = (F.worst || [])[0], sym = (x) => (x && F.T[x.k] ? e(F.T[x.k].sym) : '');
    const ds = deepStats([['realized ' + k + ' d', w.total == null ? null : '<span class="' + U.cls(w.total) + '">' + U.usd(w.total, { sign: true }) + '</span>'], ['roi ' + k + ' d', w.roi == null ? null : pctR(w.roi)],
      ['realized 7 / 30 / 60 d', F.realized ? [F.realized.d7, F.realized.d30, F.realized.d60].map((x) => U.usd(x, { sign: true })).join(' · ') : null],
      ['trades closed', w.closed == null ? null : U.int(w.closed), w.wins != null ? U.int(w.wins) + ' won' : ''], ['hold winners / losers', w.hold && (w.hold.winners != null || w.hold.losers != null) ? U.hold(w.hold.winners) + ' / ' + U.hold(w.hold.losers) : null],
      ['flips under 10 min', w.flips && w.flips.n ? Math.round((w.flips.f10m / w.flips.n) * 100) + '%' : null, w.flips && w.flips.n ? w.flips.f10m + ' of ' + w.flips.n : ''],
      ['money in / out', w.usdIn != null ? U.usd(w.usdIn) + ' / ' + U.usd(w.usdOut) : null, 'bought / sold on closed trades'],
      ['open bags', F.openN != null ? U.int(F.openN) : null, b.openCostUsd != null ? 'cost ' + U.usd(b.openCostUsd) + (b.openValueUsd != null ? ' · worth ' + U.usd(b.openValueUsd) : '') : ''],
      ['best', best ? sym(best) + ' ' + U.usd(best.gain, { sign: true }) : null, best && best.open ? 'still open' : ''], ['worst', worst && worst.gain < 0 ? sym(worst) + ' ' + U.usd(worst.gain, { sign: true }) : null, worst && worst.open ? 'still open' : ''],
      ['chains', F.byChain.length ? F.byChain.map((c) => U.chain(c.chain).n + ' ' + Math.round(c.share * 100) + '%').join(' · ') : null],
      ['trades · volume 30 d', F.tx30 != null ? U.int(F.tx30) + ' · ' + U.usd(F.vol30) : null, F.activeDays != null ? F.activeDays + ' active days' : ''],
      ['sells with no buy seen', F.unsourced && F.unsourced.usd ? U.usd(F.unsourced.usd) : null, F.unsourced && F.unsourced.share != null ? Math.round(F.unsourced.share * 1000) / 10 + '% of what they sold' : ''],
      ['free tokens received', F.received && F.received.n ? F.received.n + ' · ' + U.usd(F.received.usd) : null],
      ['on fomo', F.fomo && F.fomo.trades ? U.int(F.fomo.trades) + ' trades · ' + U.usd(F.fomo.volume) : null, 'all-time, from fomo'],
      ['watchers', F.watchers != null ? U.int(F.watchers) : null], ['copying', F.copiers != null ? U.int(F.copiers) : null]]);
    return topRow(fullTops(F)) + '<div class="tp-g2">' + fullPositions(F) + '<div class="tp-col">' + fullTheses(F) + fullAct(F) + fullMoney(F) + '</div></div>' +
      '<div class="tp-g2 tp-g2e">' + (fullCal(F) || '<div></div>') + (fullEnds(F) || '<div></div>') + '</div>' + fullCircle(t, F) + ds;
  }
  function fullFair(F) {
    const { w } = fullWin(F), rows = [];
    if (F.fair) rows.push(['verdict', F.fair, F.fair !== 'clean']);
    (F.badges || []).filter((b) => b.label !== 'clean').forEach((b) => rows.push([b.label, b.detail || '', b.tone === 'loss']));
    if (w.hold && w.hold.med != null) rows.push(['flipper', w.hold.med < 10 ? 'yes · ' + U.hold(w.hold.med) + ' median' : 'no', w.hold.med < 10]);
    if (F.farm && F.farm.share != null && !rows.some((r) => r[0] === 'sells into copiers')) rows.push(['sells into copiers', Math.round(F.farm.share * 100) + '% of copied coins', F.farm.share > .2]);
    if (!rows.length) return '';
    const bad = F.fair ? F.fair !== 'clean' : rows.some((r) => r[2]);
    return '<section class="tp-card tpf"><div class="row tpf-h"><b>fair play</b>' + (bad ? '<span class="tag r">' + e(F.fair || 'flagged') + '</span>' : '<span class="tag g">clean</span>') + '</div>' +
      rows.filter((r) => r[0] !== 'verdict').map((r) => '<div class="tpf-r"><span class="dim">' + e(r[0]) + '</span><span class="' + (r[2] ? 'down' : '') + '">' + e(r[1]) + '</span></div>').join('') + '</section>';
  }
  P.trader = {
    title: 'trader', nav: 'traders',
    render(p) {
      const t = D.trader(p.id);
      if (!t) return '<div class="page"><a class="back" href="/terminal/traders" data-link>← traders</a>' + P.empty('trader not found', 'they may have left the board.') + '</div>';
      this.title = UI.tName(t);
      const L = t.kind === 'perps' ? (S.tpLive && S.tpLive.id === t.id ? S.tpLive.d : null) : null;
      const F = t.kind !== 'perps' && t.full ? D.traderFull(t.id) : null, full = F && !F.err;
      const wait = t.full && !F ? '<div class="tp-g2"><section class="tp-card"><p class="tp-none">loading their trades from the snapshot…</p></section><section class="tp-card"></section></div>' : null;
      return '<div class="page tp"><div class="row tp-back"><a class="backarrow" href="/terminal/traders" data-link aria-label="back"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 3-5 5 5 5"/></svg></a><span class="sp"></span>' + (full ? '<a class="btn ghost sm" href="https://copy.top/traders/' + encodeURIComponent(F.h || t.slug) + '" target="_blank" rel="noopener">on copy.top ↗</a>' : (t.kind === 'perps' && t.full ? '<a class="btn ghost sm" href="https://copy.top/t/hl/' + e(t.addr) + '" target="_blank" rel="noopener">on copy.top ↗</a>' : '') + '<a class="btn ghost sm" href="' + e(t.src) + '" target="_blank" rel="noopener">' + (t.kind === 'perps' ? 'explorer' : 'on fomo.family') + ' ↗</a>') + '</div>' +
        '<div class="tp-grid"><div class="tp-main">' + (full ? fullHero(t, F) + fullBody(t, F) : trHero(t, L && !L.err ? L : null) + (t.kind === 'perps' ? hlBody(t, L, D.hlFull(t.addr)) : wait || spotBody(t))) + '</div>' +
        '<aside class="tp-side">' + copyPanel(t) + askBox(t) + (full ? fullFair(F) : fairPlay(t, L && !L.err ? L : null)) + '</aside></div></div>';
    },
    mount(root, p) {
      const t = D.trader(p.id); if (!t) return;
      const re = () => UI.nav(location.pathname, true);
      if (t.kind === 'perps' && !(S.tpLive && S.tpLive.id === t.id && S.tpLive.d)) {
        D.hlTrader(t.addr).then((d) => { S.tpLive = { id: t.id, d }; }, (err) => { S.tpLive = { id: t.id, d: { err: String(err && err.message || err).slice(0, 60) } }; }).then(() => { if (location.pathname.indexOf(encodeURIComponent(t.id)) >= 0 || location.pathname.indexOf(t.id) >= 0) re(); });
      }
      if (t.kind === 'perps' && t.full && !D.hlFull(t.addr)) D.loadHl(t.addr).then(() => { if (location.pathname.indexOf(t.addr) >= 0) re(); });
      if (t.kind !== 'perps' && t.full && !D.traderFull(t.id)) D.loadFull(t.id).then(() => { if (location.pathname.indexOf(encodeURIComponent(t.id)) >= 0 || location.pathname.indexOf(t.id) >= 0) re(); });
      S.tpv = S.tpv || { sort: 'size', act: 'all' };
      const c = tpcDraft(t);
      Object.assign(UI.h, {
        tpPer(v) { S.tpPer = v; re(); },
        hlMk() { S.hlMk = 1e3; re(); },
        hlRc() { S.hlRc = (S.hlRc || 12) + 25; re(); },
        tpSort(v) { S.tpv.sort = v; S.tpPN = 25; re(); },
        tpPst(v) { S.tpv.pst = v; S.tpv.sort = v === 'open' ? 'size' : 'date'; S.tpPN = 25; re(); },
        tpPMore() { S.tpPN = (S.tpPN || 25) + 50; re(); },
        tpMMore() { S.tpMN = (S.tpMN || 8) + 20; re(); },
        tpAct(v) { S.tpv.act = v; S.tpN = 12; re(); },
        tpMore() { S.tpN = (S.tpN || 12) + 20; re(); },
        tpTh() { S.tpTh = S.tpTh === t.id ? null : t.id; re(); },
        tpcSet(v) { const [k, x] = v.split(':'); c[k] = k === 'mode' ? x : k === 'first' || k === 'sells' ? x === '1' : +x; re(); },
        tpcLim(k) { c[k] = c[k] == null ? (k === 'tp' ? 100 : 30) : null; re(); },
        tpcGo() {
          if (!UI.user) return UI.login(() => UI.go(location.pathname));
          if (c.mode === 'fixed' && !(c.amt >= 1)) return UI.toast('set an amount per buy', 'bad');
          const was = !!UI.copyOf(t.id), cp = Object.assign({}, UI.copyOf(t.id) || {}, { trader: t.id, mode: c.mode, amt: c.amt, pct: c.pct, first: c.first, sells: c.sells, tp: c.tp, sl: c.sl, maxDay: c.maxDay, t: Date.now() });
          UI.copies = UI.copies.filter((x) => x.trader !== t.id).concat(cp); U.save('copies', UI.copies);
          UI.toast((was ? 'saved · ' : 'copying ') + e(UI.tName(t)) + (c.mode === 'fixed' ? ' at $' + c.amt + ' a buy' : ' at ' + c.pct + '% of each buy'), 'ok'); re();
        },
        tpcStop() { UI.copies = UI.copies.filter((x) => x.trader !== t.id); U.save('copies', UI.copies); delete S.tpc[t.id]; UI.toast('stopped copying ' + e(UI.tName(t))); re(); }
      });
      root.querySelectorAll('[data-tpc]').forEach((i) => i.addEventListener('change', () => { const v = Math.max(0, +i.value || 0); c[i.dataset.tpc] = v; root.querySelectorAll('.tpc-qs button').forEach((b) => b.classList.toggle('on', +b.dataset.v.split(':')[1] === v)); }));
      if (UI.user && UI.cash) UI.cash().then((v) => { const el = document.getElementById('tpcCash'); if (el && v != null) el.textContent = UI.money(v); });
      UI.onCopy = () => { delete S.tpc[t.id]; re(); };
    }
  };

  // ------------------------------------------------------------------ coin detail
  function coinKvs(c) {
    return [['price', U.price(c.price)], ['market cap', U.usd(c.mcap)], ['liquidity', U.usd(c.liq)], ['24h volume', U.usd(c.vol.h24)], ['24h change', '<span class="' + U.cls(c.ch.h24) + '">' + U.pct(c.ch.h24) + '</span>'], ['1h buys / sells', U.int(c.buys1h || 0) + ' / ' + U.int(c.sells1h || 0)], ['age', c.created ? age(c.created) : '—']].map((x) => '<div class="st"><span>' + x[0] + '</span><b class="num">' + x[1] + '</b></div>').join('');
  }
  P.coin = {
    title: 'coin', nav: 'coins',
    render(p) {
      const c = D.token(p.chain, p.addr);
      if (!c) return '<div class="page"><a class="back" href="/terminal/coins" data-link>← coins</a><div id="cLoad">' + P.empty('loading coin…', 'fetching from dexscreener') + '</div></div>';
      this.title = c.sym;
      const leaders = c.topTraders.map(D.trader).filter(Boolean), ths = D.theses.filter((x) => x.token === c.id);
      const links = (c.links || []).slice(0, 4);
      return '<div class="page"><a class="back" href="/terminal/coins" data-link>← coins</a><div class="dt-h">' + U.tl(c, 64) + '<div style="min-width:0"><h1>' + e(c.sym) + ' <span class="dim" style="font-size:16px;font-weight:500">' + e(c.name) + '</span></h1><div class="sub"><span class="row" style="gap:5px">' + U.chain(c.chain).svg(14) + U.chain(c.chain).n + '</span><span class="row" style="gap:4px;cursor:pointer" data-h="copyText" data-v="' + e(c.addr) + '">' + U.short(c.addr) + ' ' + U.copyIc + '</span>' + links.map((l) => '<a class="lnk" href="' + e(l.url) + '" target="_blank" rel="noopener nofollow">' + e(l.type || 'link') + '</a>').join('') + UI.live(D.live.tokens) + '</div></div><span class="sp"></span>' + UI.star('c', c.id, 18, 'ibtn') + '<a class="btn ghost" href="' + e(c.url || 'https://dexscreener.com/' + c.chain + '/' + c.addr) + '" target="_blank" rel="noopener">dexscreener</a><button type="button" class="btn pri lg" data-h="buy" data-v="' + e(c.id) + '">buy ' + e(c.sym) + '</button></div>' +
        '<div class="kvs" id="cKvs">' + coinKvs(c) + '</div><div class="dt-g"><div>' +
        (c.pair ? '<iframe class="embed" src="https://dexscreener.com/' + e(c.chain) + '/' + e(c.pair) + '?embed=1&theme=dark&trades=0&info=0" title="' + e(c.sym) + ' chart" loading="lazy" allow="clipboard-write"></iframe>' : (c.series ? '<div class="card dt-chart"><div class="card-h"><h3>price · 24h</h3></div><div class="chart" id="cC"></div><div class="chart-x"><span>24h ago</span><span>6h</span><span>1h</span><span>now</span></div></div>' : '<div class="card" style="padding:18px"><p class="dim" style="margin:0">no live chart for this coin right now. <a class="lnk" href="https://dexscreener.com/' + e(c.chain) + '/' + e(c.addr) + '" target="_blank" rel="noopener" style="text-decoration:underline">open it on dexscreener</a>.</p></div>')) +
        (ths.length ? '<div class="sec" style="margin-top:14px"><div class="sec-h"><div class="sec-t"><h2>theses</h2></div></div><div style="display:grid;gap:10px">' + ths.map((x) => thesisCard(x, true)).join('') + '</div></div>' : '') + '</div>' +
        '<div><div class="sidebox"><h3>top traders in ' + e(c.sym) + '</h3>' + (c.leaders == null ? '<p class="dim" style="margin:0">not on the fomo.family coins board.</p>' : '<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="dim">top traders still in</span><b>' + c.leaders + ' <span class="dim">+' + (c.leadersNew || 0) + ' others</span></b></div><div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="dim">since their entry</span><b class="' + U.cls(c.sinceEntry) + '">' + U.pct(c.sinceEntry) + '</b></div>') + leaders.map((t) => '<div class="pl-row">' + who(t, 28) + '<div class="r"><b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b><small>30d</small></div></div>').join('') + '</div>' +
        (c.attention != null ? '<div class="sidebox"><h3>heat</h3><div class="row" style="gap:16px">' + U.gauge(c.attention, 90) + '<p class="dim" style="margin:0;font-size:12.5px">' + U.int(c.bought24) + ' leaders bought it in 24 h, ' + U.int(c.theses) + ' theses, ' + U.int(c.xAccounts) + ' accounts talking about it on x.</p></div></div>' : '') +
        (c.desc ? '<div class="sidebox"><h3>about</h3><p style="margin:0;color:#c5c8e8;font-size:13px;line-height:1.55">' + e(c.desc) + '</p></div>' : '') + '</div></div></div>';
    },
    mount(root, p) {
      const c = D.token(p.chain, p.addr);
      if (!c) { D.fetchToken(p.chain, p.addr).then(() => UI.go(location.pathname, true)).catch(() => { const el = root.querySelector('#cLoad'); if (el) el.innerHTML = P.empty('coin not found', 'dexscreener has no pairs for this address.'); }); return; }
      const ch = root.querySelector('#cC');
      if (ch && c.series) { const span = 864e5; P.chart(ch, c.series.map((v, i) => ({ t: Date.now() - span + span * i / (c.series.length - 1), v })), { color: c.ch.h24 >= 0 ? '#5EE49A' : '#FB7D7D', fmt: U.price, date: (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase() }); }
      this._p = p;
    },
    on: { tokens() { const p = P.coin._p; if (!p) return; const c = D.token(p.chain, p.addr), k = document.getElementById('cKvs'); if (c && k) k.innerHTML = coinKvs(c); } }
  };

  // ------------------------------------------------------------------ perp detail (live candles from hyperliquid)
  P.perp = {
    title: 'perp', nav: 'coins',
    render(p) {
      const x = D.perps.find((q) => q.sym === p.sym);
      if (!x) return '<div class="page"><a class="back" href="/terminal/coins" data-link>← coins</a>' + P.empty('market not found') + '</div>';
      this.title = x.sym + '-USD';
      const trs = D.hl.filter((t) => t.coins.includes(x.sym)).slice(0, 6);
      return '<div class="page"><a class="back" href="/terminal/coins" data-link>← coins</a><div class="dt-h">' + perpLogo(x, 60) + '<div><h1>' + e(x.sym) + '-USD <span class="tag">' + x.lev + '× max</span></h1><div class="sub">' + U.vi('hyperliquid', 16) + ' hyperliquid perpetual ' + UI.live(D.live.perps) + '</div></div><span class="sp"></span><a class="btn pri lg" href="https://app.hyperliquid.xyz/trade/' + encodeURIComponent(x.sym) + '" target="_blank" rel="noopener">trade on hyperliquid ' + U.arrowR + '</a></div>' +
        '<div class="kvs" id="pKvs">' + perpKvs(x) + '</div><div class="dt-g"><div class="card dt-chart"><div class="card-h"><h3>price · 7d</h3><span class="dim" id="pSrc"></span></div><div class="chart" id="pC"></div><div id="pX"></div></div>' +
        '<div><div class="sidebox"><h3>top traders on ' + e(x.sym) + '</h3>' + (trs.length ? trs.map((t) => '<div class="pl-row">' + who(t, 28) + '<div class="r"><b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b><small>30d</small></div></div>').join('') : '<p class="dim" style="margin:0">no tracked traders on this market.</p>') + '</div><div class="sidebox"><h3>heads up</h3><p class="dim" style="margin:0;font-size:12.5px;line-height:1.55">perps are leveraged. at ' + x.lev + '× a ' + (100 / x.lev).toFixed(1) + '% move against you can wipe the position.</p></div></div></div></div>';
    },
    async mount(root, p) {
      const x = D.perps.find((q) => q.sym === p.sym); if (!x) return;
      this._p = p;
      let d;
      try {
        const res = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'candleSnapshot', req: { coin: x.sym, interval: '1h', startTime: Date.now() - 7 * 864e5 } }) }).then((r) => r.json());
        d = res.map((k) => ({ t: k.t, v: +k.c })); if (d.length < 5) throw 0;
        const s = root.querySelector('#pSrc'); if (s) s.textContent = 'live hourly candles';
      } catch (_) {
        const w = U.walk('perp' + x.sym, 84, x.ch / 100 * 3, .012, null); d = w.map((v, i) => ({ t: Date.now() - (84 - i) * 2 * 36e5, v: x.price / (1 + x.ch / 100 * 3) * (1 + v) }));
        const s = root.querySelector('#pSrc'); if (s) s.textContent = 'approximate, live candles unavailable';
      }
      const el = root.querySelector('#pC'); if (!el) return;
      P.chart(el, d, { color: d[d.length - 1].v >= d[0].v ? '#5EE49A' : '#FB7D7D', fmt: U.price, date: (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric' }).toLowerCase() });
      root.querySelector('#pX').innerHTML = xLabels(d);
    },
    on: { perps() { const p = P.perp._p; if (!p) return; const x = D.perps.find((q) => q.sym === p.sym), k = document.getElementById('pKvs'); if (x && k) k.innerHTML = perpKvs(x); } }
  };
  function perpKvs(x) { return [['mark price', U.price(x.price)], ['24h change', '<span class="' + U.cls(x.ch) + '">' + U.pct(x.ch) + '</span>'], ['24h volume', U.usd(x.vol)], ['open interest', U.usd(x.oi)], ['funding / h', (x.funding * 100).toFixed(4) + '%'], ['max leverage', x.lev + '×']].map((q) => '<div class="st"><span>' + q[0] + '</span><b class="num">' + q[1] + '</b></div>').join(''); }

  // ------------------------------------------------------------------ help / resources / support
  const FAQ = [
    ['how do i start?', 'sign in, then deposit from the sidebar or your account page. open the traders board, pick someone whose card you like, tap copy and set how much goes into each of their buys. that’s it: your settings are saved and their moves land in your inbox.'],
    ['how does a copy happen?', 'when a trader you copy buys a coin, the fomo+ copy engine buys the same coin for you, at the size you set, seconds later. when they sell, your copy sells the same share, unless you told it to only use your take profit and stop loss. the engine is being switched on: until it is, your copy settings are saved and nothing is bought for you.'],
    ['how do i size my copies?', 'three numbers: size per buy (the dollars that go into each of their buys), max spend per day (a hard cap across all your copies), and your take profit and stop loss in percent. start small. you can change them per trader from the copy button, or your defaults on the account page.'],
    ['what does each setting do?', '<b>slippage</b>: the most a buy may move against you before it’s skipped. <b>speed</b>: how much priority fee your buys pay. <b>skip if price impact is over</b>: don’t buy coins too thin for your size. <b>max open positions</b>: stops new copies when you hold this many. <b>cooldown</b>: wait between buys of one coin. <b>anti-mev</b>: send buys through protected routes. <b>re-buys</b>: copy when they add to a coin you hold. <b>when a copy sells</b>: mirror them, use only your take profit and stop loss, or whichever comes first.'],
    ['how do deposits work?', 'pick a network and a coin, send it to the fomo+ address shown, then paste the transaction hash on your account page. we read that transaction on the network and credit exactly what arrived. usdc and usdt become cash, other coins show up as tokens.'],
    ['how do i withdraw?', 'on your account page, open money → withdraw, pick cash or a token, the network and your address, and request it. the fomo+ team sends it from the company wallet, usually within ' + e((window.FOMO_DEPOSIT || {}).withdrawTime || '24 hours') + ', and it shows as sent with its transaction. we never ask for your seed phrase.'],
    ['where does the data come from?', 'traders from fomo.family, copy.top and pump.fun, perps traders from hyperliquid, coin prices from dexscreener, refreshed live. the $FOMO+ page is a preview with sample figures and says so.'],
    ['what’s heat?', 'fomo.family’s 0–100 attention score over 24 h: how many leaders bought a coin, how many theses it got and how many accounts on x talk about it. high heat means attention, not safety.'],
    ['keyboard shortcuts?', 'press / or ctrl+k to search anything, esc to close panels.']
  ];
  const TG = 'https://t.me/copyfomo_bot';
  const HI = (d) => '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const WHERE = [
    ['/terminal/traders', HI('<circle cx="8" cy="8" r="6.5"/><path d="M10.5 5.5 9 9l-3.5 1.5L7 7z"/>'), 'traders', 'the traders we track, ranked on their own trades. open one for their card, their circle and their chains.'],
    ['/terminal/coins', HI('<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z"/>'), 'coins', 'what the traders are buying right now, coin by coin. follow them, or copy the trader.'],
    ['/terminal/portfolio', HI('<rect x="2" y="4.5" width="12" height="9" rx="2"/><path d="M5.5 4.5V3h5v1.5"/>'), 'portfolio', 'what you hold, what it’s worth, what you realized, per trader. your copies, with sizing and guards, and every order.'],
    ['/terminal/inbox', HI('<rect x="2" y="3.5" width="12" height="9" rx="2"/><path d="m2 5 6 4 6-4"/>'), 'inbox', 'every buy, sell and thesis from the coins and traders you starred, with a one-tap buy.'],
    ['/terminal/account', HI('<circle cx="8" cy="5.5" r="3"/><path d="M2.5 14a5.5 5.5 0 0 1 11 0"/>'), 'account', 'your cash, deposits and withdrawals, your default copy settings, execution and notifications.'],
    ['/terminal/invite', HI('<rect x="2" y="6" width="12" height="8" rx="1.5"/><path d="M2 9h12M8 6v8"/>'), 'invite', 'your invite link and code. friends get 10% off fees, you earn a share of what they pay.'],
    ['/terminal/token', HI('<circle cx="8" cy="8" r="6.5"/><path d="M9.8 6.2A2.3 2.3 0 0 0 8 5.4c-1.3 0-2.3.6-2.3 1.4S6.7 8 8 8s2.3.5 2.3 1.3S9.3 10.6 8 10.6a2.3 2.3 0 0 1-1.9-.9M8 4.2v1.2M8 10.6v1.2"/>'), '$FOMO+', 'how fees flow back to the token. a preview with sample figures until it launches.']
  ];
  // ------------------------------------------------------------------ invite / rewards
  const PERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5"/></svg>';
  const GIFT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8.5" width="17" height="12" rx="2"/><path d="M2.5 8.5h19v3.5h-19zM12 8.5v12M12 8.5c-1.6-3.6-6.3-4.3-6.3-1.6 0 1.6 3.2 1.6 6.3 1.6zM12 8.5c1.6-3.6 6.3-4.3 6.3-1.6 0 1.6-3.2 1.6-6.3 1.6z"/></svg>';
  const RW = { fee: .02, disc: .10, l: [.15, .10, .05] };
  const RWFAQ = [
    ['what do my friends get?', '10% off their trading fees, on every copy and every manual trade, for as long as they trade.'],
    ['what do i earn, exactly?', '15% of the fees your friends pay, after their discount. 10% on the people they invite, 5% one level below. no cap.'],
    ['does it expire?', 'no. the rate is locked on your friend’s account the day they join, and it lasts as long as they trade.'],
    ['when can i claim?', 'from $5, paid in usdc to your wallet. rewards start accruing when the fomo+ copy engine switches on, links you share now already count.'],
    ['when does a friend count?', 'when they start with your link. an account is attached to its referrer when it’s created and never changes after that. you can’t refer yourself.'],
    ['what’s my code?', 'your fomo+ name. you pick it when you sign up, and it’s yours for good. sign in and it shows up here with your link.']
  ];
  const rwCode = (u) => u ? u.name || String(u.addr || u.id || '').replace(/^0x/, '').replace(/^.*:/, '').replace(/[^a-z0-9]/gi, '').slice(u.addr ? 0 : -7).slice(0, 7).toLowerCase() : '';
  const rwLink = (u) => location.origin + '/terminal?ref=' + rwCode(u);
  function rwTree(el) {
    const W = Math.max(320, el.clientWidth), H = 452, r = 9, root = [W / 2, 115];
    const lv = [[.25, .75], [.125, .375, .625, .875], [.0625, .1875, .3125, .4375, .5625, .6875, .8125, .9375]];
    const bar = [126, 230, 334], top = [159, 264, 369], bot = [197, 300, 405];
    const edges = [];
    const seg = (x0, yTop, x1, yBar, yEnd) => { const d = x1 > x0 ? 1 : -1, rr = Math.min(r, Math.abs(x1 - x0) / 2); return 'M' + x0 + ' ' + yTop + ' L' + x0 + ' ' + (yBar - rr) + ' Q' + x0 + ' ' + yBar + ' ' + (x0 + d * rr) + ' ' + yBar + ' L' + (x1 - d * rr) + ' ' + yBar + ' Q' + x1 + ' ' + yBar + ' ' + x1 + ' ' + (yBar + rr) + ' L' + x1 + ' ' + yEnd; };
    lv.forEach((xs, i) => xs.forEach((x, j) => { const px = i === 0 ? root[0] : lv[i - 1][j >> 1] * W, py = i === 0 ? root[1] : bot[i - 1]; edges.push({ i, j, d: seg(px, py, x * W, bar[i], top[i]) }); }));
    const pools = [[[.5, .8]], [[.25, .42], [.75, .42]], [[.125, .23], [.375, .23], [.625, .23], [.875, .23]]];
    el.innerHTML = '<svg class="rw-links" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs><filter id="rwglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter></defs><g class="ln">' + edges.map((x) => '<path class="l' + (x.i + 1) + '" d="' + x.d + '"/>').join('') + '</g><g class="fx"></g></svg>' +
      '<div class="rw-you"><span class="rw-pfp">' + (UI.user ? UI.uAv(UI.user, 56) : PERS) + '</span><b>you</b></div>' +
      [0, 1, 2].map((i) => '<div class="rw-band b' + (i + 1) + '" style="top:' + (bar[i] - 26) + 'px">' + pools[i].map((p) => '<span class="pool" style="left:' + p[0] * 100 + '%;width:' + p[1] * 100 + '%"></span>').join('') + '<div class="rw-rate"><b class="num">' + Math.round(RW.l[i] * 100) + '%</b><span>' + ['your friends', 'their friends', 'one level below'][i] + '</span></div></div>').join('') +
      lv.map((xs, i) => xs.map((x, j) => '<span class="rw-node" data-k="' + i + '-' + j + '" style="left:' + x * 100 + '%;top:' + (top[i] + 2) + 'px">' + PERS + '</span>').join('')).join('');
    // a comet runs from a random friend up the branch to you, then the next one starts
    const fx = el.querySelector('.fx'), NS = 'http://www.w3.org/2000/svg';
    const pathTo = (i, j) => { const parts = []; for (let k = i, m = j; k >= 0; m >>= 1, k--) parts.push(edges.find((x) => x.i === k && x.j === m).d); return parts; };
    const run = () => {
      if (!el.isConnected) return;
      const i = Math.random() < .6 ? 2 : 1, j = Math.floor(Math.random() * lv[i].length);
      const tmp = document.createElementNS(NS, 'path'), parts = pathTo(i, j);
      // reverse each segment so the comet climbs leaf → root
      const pts = parts.map((d) => d.replace(/[MLQ]/g, ' ').trim().split(/\s+/).map(Number));
      let d = '';
      pts.forEach((a, k) => { const P = []; for (let q = 0; q < a.length; q += 2) P.push([a[q], a[q + 1]]); P.reverse(); d += (k ? ' L' : 'M') + P[0].join(' ') + ' L' + P[1].join(' ') + ' Q' + P[2].join(' ') + ' ' + P[3].join(' ') + ' L' + P[4].join(' ') + ' Q' + P[5].join(' ') + ' ' + P[6].join(' ') + ' L' + P[7].join(' '); });
      tmp.setAttribute('d', d); fx.appendChild(tmp);
      const len = tmp.getTotalLength(); tmp.remove();
      fx.innerHTML = '<path class="cm-glow" filter="url(#rwglow)" d="' + d + '"/><path class="cm-core" d="' + d + '"/>';
      const node = el.querySelector('[data-k="' + i + '-' + j + '"]'); node.classList.add('hot');
      const dur = 900 + len * 1.6;
      fx.querySelectorAll('path').forEach((p) => { p.style.strokeDasharray = '34 ' + (len + 40); p.animate([{ strokeDashoffset: 34 }, { strokeDashoffset: -len }], { duration: dur, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }); });
      setTimeout(() => { node.classList.remove('hot'); const you = el.querySelector('.rw-you'); you && you.classList.add('ping'); setTimeout(() => you && you.classList.remove('ping'), 600); }, dur - 120);
      el._t = setTimeout(run, dur + 650);
    };
    clearTimeout(el._t); el._t = setTimeout(run, 500);
  }
  function rwSim(st) {
    const fee = st.vol * RW.fee * (1 - RW.disc), n1 = st.n, n2 = st.n * st.k, n3 = st.n * st.k * st.k;
    const v = [n1 * fee * RW.l[0], n2 * fee * RW.l[1], n3 * fee * RW.l[2]], tot = v[0] + v[1] + v[2];
    const m = (x) => x >= 100 ? U.usd(x) : '$' + (x >= 10 ? Math.round(x) : x.toFixed(2));
    return '<div class="lab">you’d earn, per month</div><div class="big num">' + m(tot) + '</div><div class="sub">every month, for as long as they trade · ' + m(tot * 12) + ' a year</div>' +
      '<div class="rw-bar">' + v.map((x, i) => '<i class="b' + (i + 1) + '" style="flex-grow:' + (x || .0001) + '"></i>').join('') + '</div><ul class="rw-bl">' +
      v.map((x, i) => '<li class="' + (x ? '' : 'off') + '"><i class="sw b' + (i + 1) + '"></i><span>level ' + (i + 1) + ' · ' + U.int([n1, n2, n3][i]) + ' people at ' + Math.round(RW.l[i] * 100) + '%</span><b class="num">' + m(x) + '</b></li>').join('') + '</ul>';
  }
  P.invite = {
    title: 'invite', nav: 'invite',
    render() {
      const u = UI.user, ref = U.load('ref', null), st = S.rw || (S.rw = { n: 10, vol: 500, k: 1 });
      const linkCard = u
        ? '<div class="lab">your invite link</div><div class="rw-lk"><span class="ell num" id="rwLink">' + e(rwLink(u).replace(/^https?:\/\//, '')) + '</span><button type="button" class="btn pri" data-h="rwCopy">copy link</button></div>' +
          '<div class="rw-share"><a class="btn ghost" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent('i copy the best traders on fomo+. start with my link and pay 10% less on every trade: ' + rwLink(u)) + '">share on x</a><a class="btn ghost" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(rwLink(u)) + '&text=' + encodeURIComponent('copy the best traders, 10% cheaper') + '">telegram</a><span class="rw-code">code <b>' + e(rwCode(u)) + '</b></span></div>' +
          '<div class="rw-stats"><div><span>friends</span><b class="num">0</b></div><div><span>earned</span><b class="num">$0.00</b></div><div><span>claimable</span><b class="num">$0.00</b></div></div><p class="note">rewards start accruing when the fomo+ copy engine switches on. friends who join with your link now are already yours.</p>'
        : '<div class="lab">your invite link</div><p class="note">sign in to get your link. it’s yours for good: every friend who starts with it is yours, for life.</p><button type="button" class="rw-cta" data-h="signin">sign in to get my link</button>';
      return '<div class="page rewards"><div class="rw-back"><a href="/terminal" data-link class="backarrow" aria-label="back"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 3-5 5 5 5"/></svg></a></div>' +
        '<section class="rw-hero"><div class="rw-hero-tx"><span class="rw-kicker">' + GIFT + ' rewards</span><h1>invite friends.<br><em>earn on every trade.</em></h1><ul class="rw-points"><li><b class="num">−10%</b><span>on your friends’ trading fees, for life</span></li><li><b class="num">15%</b><span>of every fee they pay goes to you, for as long as they trade</span></li><li><b class="num">10%</b><span>on the people they invite</span></li><li><b class="num">5%</b><span>one level below</span></li></ul>' +
        (ref && !u ? '<p class="rw-ref">you arrived with a friend’s link (' + e(ref) + '): sign in and your 10% discount is locked in.</p>' : '') + '</div><div class="rw-link">' + linkCard + '</div></section>' +
        '<section><h2>3 levels, one link</h2><div class="rw-tree" id="rwTree" role="img" aria-label="you, then your friends at 15%, their friends at 10%, one level below at 5% of the fees they pay"></div></section>' +
        '<section><div class="rw-head"><h2>what your link can earn</h2><span class="hint">an estimate, not a promise</span></div><div class="rw-sim"><div class="rw-sim-in">' +
        '<div class="rw-field"><label class="fl" for="rwN">friends who trade with your link</label><div class="rw-range"><input type="range" id="rwN" min="1" max="50" step="1" value="' + st.n + '"><output class="num" id="rwNo">' + st.n + '</output></div></div>' +
        '<div class="rw-field"><span class="fl">each of them trades, per month</span>' + UI.seg('rwVol', [['200', '$200'], ['500', '$500 · average'], ['10000', '$10k']], String(st.vol)) + '</div>' +
        '<div class="rw-field"><span class="fl">each of them brings</span>' + UI.seg('rwK', [['0', 'nobody'], ['1', '1 friend'], ['2', '2 friends'], ['3', '3 friends']], String(st.k)) + '</div></div>' +
        '<div class="rw-sim-out" id="rwOut" aria-live="polite">' + rwSim(st) + '</div></div><p class="rw-foot">assumes a 2% fee per trade, 10% less for your friends. $500 a month is a typical copier.</p></section>' +
        '<section><h2>how it works</h2><div class="rw-steps"><div class="rw-step"><span class="n">1</span><b>share your link</b><p>on x, telegram, anywhere. your friends start copying with it.</p></div><div class="rw-step"><span class="n">2</span><b>they trade, 10% cheaper</b><p>every copy and every manual trade pays a fee, 10% lower for them, for life.</p></div><div class="rw-step"><span class="n">3</span><b>you earn, you claim</b><p>your cut of every fee lands in your balance. claim from $5, paid in usdc to your wallet.</p></div></div></section>' +
        '<section class="rw-faq"><h2>questions</h2><div class="rw-qs">' + RWFAQ.map((f) => '<details class="rw-q"><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>').join('') + '</div></section></div>';
    },
    mount(root) {
      const tree = root.querySelector('#rwTree'); rwTree(tree);
      let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(() => tree.isConnected ? rwTree(tree) : removeEventListener('resize', onR), 150); }; addEventListener('resize', onR);
      const st = S.rw, out = root.querySelector('#rwOut'), upd = () => { out.innerHTML = rwSim(st); };
      const rng = root.querySelector('#rwN'), paint = () => { rng.style.setProperty('--p', ((rng.value - 1) / 49 * 100) + '%'); root.querySelector('#rwNo').textContent = rng.value; };
      paint(); rng.addEventListener('input', () => { st.n = +rng.value; paint(); upd(); });
      const segH = (k, name) => (v) => { st[k] = +v; root.querySelectorAll('[data-h=' + name + ']').forEach((b) => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-selected', b.dataset.v === v); }); upd(); };
      UI.h.rwVol = segH('vol', 'rwVol'); UI.h.rwK = segH('k', 'rwK');
      UI.h.rwCopy = () => UI.h.copyText(rwLink(UI.user));
    }
  };

  // ------------------------------------------------------------------ login (full page)
  P.login = {
    title: 'log in', nav: '',
    render() { return '<div class="loginpage"><div class="lp-card"><div class="lstep" id="lpBox"></div></div><p class="lp-fine">fomo+ · copy the best traders. crypto is risky, you can lose money.</p></div>'; },
    mount(root) {
      const next = new URLSearchParams(location.search).get('next');
      const dest = next && /^\/terminal(\/|$)/.test(next) ? next : '/terminal';
      if (UI.user) { UI.nav(dest); return; }
      U.save('authNext', dest);
      UI.loginCard(root.querySelector('#lpBox'), () => UI.nav(dest), { page: true, next: dest, onSkip: () => UI.nav('/terminal') });
    }
  };

  P.help = {
    title: 'help', nav: 'help',
    render() {
      const chev = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 4 4 4-4 4"/></svg>';
      return '<div class="page hp"><div class="hp-top"><h1>help <span>where things are, and the answers</span></h1><a class="hp-tg" href="' + TG + '" target="_blank" rel="noopener">telegram: @copyfomo_bot →</a></div>' +
        '<h2 class="hp-h">where is what</h2><div class="hp-where">' + WHERE.map((w) => '<a class="hp-w" href="' + w[0] + '" data-link><span class="hp-wi">' + w[1] + '</span><span class="hp-wt"><b>' + w[2] + '</b><span>' + w[3] + '</span></span><span class="hp-wc">' + chev + '</span></a>').join('') + '</div>' +
        '<h2 class="hp-h">faq</h2><div class="hp-faq">' + FAQ.map((f) => '<details class="hp-q"><summary>' + f[0] + CHEV + '</summary><p>' + f[1] + '</p></details>').join('') + '</div>' +
        '<div class="hp-sup"><span>stuck? a human answers.</span><a class="btn sm" href="/terminal/support" data-link>contact support</a></div>' +
        '<p class="dim hp-fine">crypto is risky, you can lose money. nothing in the terminal is financial advice.</p></div>';
    }
  };
  const rc = (href, ic, t, s, ext) => '<a class="rcard" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : ' data-link') + '><span class="ic">' + ic + '</span><b>' + t + '</b><span>' + s + '</span></a>';
  const TIC = { calculator: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15v2.5"/></svg>',
    'live data': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6 5 12L17 12h4"/></svg>',
    'in the terminal': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7.5 10 3 2.5-3 2.5M13 15h3.5"/></svg>' };
  P.resources = { title: 'resources', nav: 'resources', render() {
    const T = window.FOMO_TOOLS || [];
    const tool = (t) => { const inT = /^\/terminal/.test(t.href); return '<a class="rcard rtool" href="' + e(t.href) + '"' + (inT ? ' data-link' : '') + '><span class="ic">' + (TIC[t.tag] || '✦') + '</span><small class="rtag">' + e(t.tag) + '</small><b>' + e(t.title) + '</b><span>' + e(t.desc) + '</span></a>'; };
    const sec = (h, s, body) => '<section class="rsec"><div class="rhd"><h2>' + h + '</h2>' + (s ? '<span class="dim">' + s + '</span>' : '') + '</div>' + body + '</section>';
    return '<div class="page"><div class="ph"><h1>resources.</h1><p>free calculators, live trackers and guides. every tool also has its own page on <a class="lnk" href="/resources" style="text-decoration:underline">fomo+ resources</a>.</p></div>' +
      sec('free tools', 'no sign in needed', '<div class="rgrid">' + T.filter((t) => !/^\/terminal/.test(t.href)).map(tool).join('') + '</div>') +
      sec('learn', '', '<div class="rgrid">' + rc('/research', '◎', 'research', 'what actually happens when you copy a trader, measured by venue.', true).replace(' target="_blank" rel="noopener"', '') + rc('/compare', '⇄', 'compare', 'fomo+ next to terminals, bots and wallet trackers, fact by fact.', true).replace(' target="_blank" rel="noopener"', '') + rc('/blog', '✎', 'blog', 'guides on picking traders, sizing trades and funding.', true).replace(' target="_blank" rel="noopener"', '') + rc('/terminal/help', '?', 'terminal faq', 'how copying, heat, deposits and the inbox work.') + rc('/features.html', '✦', 'fomo+ features', 'everything fomo+ does, in one page.', true).replace(' target="_blank" rel="noopener"', '') + rc('/results.html', '★', 'members’ wall', 'results from the fomo+ community.', true).replace(' target="_blank" rel="noopener"', '') + '</div>') +
      sec('where the data comes from', '', '<div class="rgrid">' + rc('https://dexscreener.com', U.zapSvg, 'dexscreener', 'live coin prices, market caps and liquidity.', true) + rc('https://app.hyperliquid.xyz', '≈', 'hyperliquid', 'the perps venue behind the perps board.', true) + rc('https://pump.fun', '⬭', 'pump.fun', 'the launchpad half the trenches trade on.', true) + '</div>') + '</div>';
  } };
  P.support = { title: 'support', nav: 'support', render() { return '<div class="page"><div class="ph"><h1>support.</h1><p>something broken or a question we didn’t answer?</p></div><div class="rgrid">' + rc('/terminal/help', '?', 'read the faq', 'most questions are answered here.') + '<button type="button" class="rcard" data-h="ask" style="text-align:left"><span class="ic"><img src="/logo/mark.svg" alt="" style="width:22px;border-radius:6px"></span><b>ask fomo+</b><span>the assistant knows the board and every live coin.</span></button>' + rc('/', '←', 'fomo+ home', 'back to the main fomo+ site.').replace(' data-link', '') + '</div><p class="note" style="margin-top:18px">we will never dm you first or ask for your seed phrase. anyone who does is a scammer.</p></div>'; } };
  P.notFound = { title: 'not found', nav: '', render() { return '<div class="page">' + P.empty('page not found', '<a class="lnk" href="/terminal" data-link style="text-decoration:underline">back to the terminal</a>') + '</div>'; } };
})();
