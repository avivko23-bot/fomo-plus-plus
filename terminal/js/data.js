/* Fomo+ terminal · data.
   Traders:  the public fomo.family leaderboard, saved as a snapshot in snapshot.js (names, pfps, 30-day stats, the coins
             they hold, their theses and the latest buys). Nothing about a trader is generated: a number the snapshot
             doesn't have shows as "—", and no trade or history is ever made up for a real person.
   Coins:    the snapshot's coins, kept fresh with live prices from the DexScreener public API every 30 s.
   Perps:    live from the Hyperliquid public info API every 15 s; the snapshot's perps rail if it can't be reached.
   Sample:   the "new wallets" tab and the $FOMO+ protocol page, both labelled "sample" in the UI. */
(function () {
  'use strict';
  const S = window.SNAP || { traders: [], hl: [], tokens: [], perps: [], theses: [], buys: [], rails: {}, board: [], asOfTs: Date.now() };
  const D = { traders: [], hl: [], newWallets: [], tokens: [], perps: [], activity: [], theses: [], live: { tokens: false, perps: false }, updated: { tokens: 0, perps: 0 },
    snap: S, asOf: S.asOfTs || Date.now(), PF: {} };
  window.D = D;
  const subs = {};
  D.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); return () => { subs[ev] = subs[ev].filter((f) => f !== fn); }; };
  D.emit = (ev, x) => (subs[ev] || []).forEach((f) => { try { f(x); } catch (e) { console.error(e); } });
  const NOW = Date.now();
  const DAY = 864e5;
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const sol = (r, n) => Array.from({ length: n || 44 }, () => B58[Math.floor(r() * 58)]).join('');
  const hex = (r, n) => '0x' + Array.from({ length: n || 40 }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('');
  D.sol = sol; D.hex = hex;
  const nz = (v) => (v == null ? null : v);

  // ------------------------------------------------------------------ traders (leaderboard snapshot)
  const INVIS = /[\s​-‏⁠﻿ㅤ]/g;
  // trader pictures: the copy saved in the repo (terminal/pf, tools/copytop/build.py) first, then copy.top and fomo.family
  // straight from the visitor's browser, then both through our netlify proxy. a picture that fails everywhere leaves the drawn pfp showing.
  D.avUrl = (t) => (t && t.pic ? '/terminal/pf/' + encodeURIComponent(t.id) + '.webp' : t && t.av ? 'https://copy.top/api/avatar/' + encodeURIComponent(t.av) + '?r=1' : null);
  D.avAlt = (t) => { if (!t || !t.av) return null; const a = encodeURIComponent(t.av);
    return (t.pic ? ['https://copy.top/api/avatar/' + a + '?r=1'] : []).concat(['https://fomo.family/api/avatar/' + a + '?s=lg&v=2', '/copy-av/' + a + '?r=1', '/fomo-av/' + a + '?s=lg&v=2']).join(' '); };
  S.traders.forEach((r) => {
    const venues = r.venues && r.venues.length ? r.venues : [/^pf_/.test(r.av || '') ? 'pumpfun' : 'fomo'];
    const t = {
      id: r.id, slug: r.slug, name: r.name && r.name.replace(INVIS, '') ? r.name : r.slug, handle: r.x || null, venues, chains: r.chains || [], kind: 'spot',
      pnl: { 7: null, 30: nz(r.pnl30), all: null }, roi: { 7: null, 30: nz(r.roi30), all: null }, upnl: nz(r.upnl), win: nz(r.win),
      holdMin: nz(r.holdMin), trades: nz(r.trades), bags: nz(r.bags), vol: nz(r.vol), copiers: nz(r.copyCopiers),
      rank: (S.board || []).indexOf(r.id), rails: r.rails || [], src: 'https://fomo.family/t/' + encodeURIComponent(r.slug), pfp: r.pfp, av: r.av, curve30: r.curve30 || null, glow: r.glow || null, snap: true, full: !!r.full, pic: !!r.pic
    };
    D.traders.push(t); D.PF[t.id] = t;
  });
  // board order first (as ranked on fomo.family), then everyone with a 30-day pnl, then the rest
  const ordKey = (t) => (t.rank >= 0 ? -1e15 + t.rank : t.pnl[30] != null ? -t.pnl[30] : 1e15);
  D.traders.sort((a, b) => ordKey(a) - ordKey(b) || a.name.localeCompare(b.name));
  (S.hl || []).forEach((r) => {
    // the copy.top hyperliquid board (tools/copytop/hl_build.py): score, tags, style and markets as copy.top shows them
    const t = { id: 'hl/' + r.addr, addr: r.addr, name: U.short(r.addr), venues: ['hyperliquid'], chains: ['hyperliquid'], kind: 'perps',
      pnl: { 7: nz(r.pnl7), 30: nz(r.pnl30), all: nz(r.pnlAll) }, roi: { 7: null, 30: nz(r.roi30), all: null }, win: nz(r.win), equity: nz(r.equity), score: nz(r.score), style: r.style || null,
      tags: r.tags || [], mk: r.mk || [], coins: (r.mk || []).map((x) => x[0]), spark: r.spark || null, hlRank: r.rank == null ? 1e9 : r.rank, master: r.master || null,
      copiers: null, upnl: null, trades: nz(r.trades), holdMin: nz(r.holdMin), pfp: r.pfp, src: 'https://app.hyperliquid.xyz/explorer/address/' + r.addr, snap: true, full: !!r.full };
    D.hl.push(t); D.PF[t.id] = t;
  });
  D.hl.sort((a, b) => a.hlRank - b.hlRank || (b.pnl[30] || 0) - (a.pnl[30] || 0));
  // a wallet's copy.top profile, saved in the repo (terminal/hl/<address>.json)
  const HF = {};
  D.hlFull = (addr) => HF[addr] || null;
  D.loadHl = (addr) => HF[addr] && !HF[addr].err ? Promise.resolve(HF[addr]) : fetch('/terminal/hl/' + addr + '.json', { cache: 'force-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => (HF[addr] = d), (err) => (HF[addr] = { err: String(err && err.message || err) }));
  // one hyperliquid wallet, live from the public info api: positions, fills, pnl history, deposits and withdrawals
  const HLC = {};
  D.hlTrader = (addr) => {
    if (HLC[addr] && Date.now() - HLC[addr].at < 60e3) return HLC[addr].p;
    const q = (body) => fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ user: addr }, body)) }).then((r) => { if (!r.ok) throw new Error('hyperliquid ' + r.status); return r.json(); });
    const p = Promise.all([q({ type: 'clearinghouseState' }), q({ type: 'userFills', aggregateByTime: true }), q({ type: 'portfolio' }).catch(() => null), q({ type: 'userNonFundingLedgerUpdates', startTime: Date.now() - 180 * 864e5 }).catch(() => [])])
      .then(([cs, fills, pf, ledger]) => {
        const hist = {}; (pf || []).forEach(([k, v]) => { hist[k] = v; });
        const ser = (k) => { const h = hist[k]; return h && h.pnlHistory && h.pnlHistory.length > 1 ? h.pnlHistory.map(([t, v]) => ({ t, v: +v })) : null; };
        return {
          value: +(cs.marginSummary || {}).accountValue || 0, free: +cs.withdrawable || 0,
          positions: (cs.assetPositions || []).map((x) => x.position).filter((x) => +x.szi).map((x) => ({ coin: x.coin, size: +x.szi, entry: +x.entryPx, value: +x.positionValue, upnl: +x.unrealizedPnl, roe: +x.returnOnEquity * 100, lev: x.leverage ? +x.leverage.value : null, liq: x.liquidationPx ? +x.liquidationPx : null })),
          fills: (fills || []).map((f) => ({ coin: f.coin, dir: f.dir || (f.side === 'B' ? 'buy' : 'sell'), buy: f.side === 'B', px: +f.px, sz: +f.sz, usd: +f.px * +f.sz, pnl: +f.closedPnl || 0, t: f.time })),
          series: { '24H': ser('day'), '7D': ser('week'), '30D': ser('month'), ALL: ser('allTime') },
          ledger: (ledger || []).map((x) => ({ t: x.time, type: x.delta && x.delta.type, usd: +(x.delta && (x.delta.usdc || x.delta.usdcValue)) || 0 })).filter((x) => x.type === 'deposit' || x.type === 'withdraw')
        };
      });
    HLC[addr] = { at: Date.now(), p }; p.catch(() => { delete HLC[addr]; });
    return p;
  };
  D.trackedTotal = S.trackedTotal || null;
  D.featured = S.featured || (D.traders[0] && D.traders[0].id);
  D.rail = (name) => ((S.rails || {})[name] || []);

  // new wallets (sample: random addresses, not real people)
  for (let i = 0; i < 40; i++) {
    const r = U.rng('nw' + i), ch = U.pick(r, ['solana', 'ethereum', 'bsc', 'bsc', 'ethereum', 'solana']);
    const addr = ch === 'solana' ? sol(r) : hex(r);
    const closed = Math.exp(U.range(r, 13.2, 15.5)) * (i < 3 ? 1.6 : 1);
    D.newWallets.push({ addr, chain: ch, closed, win: Math.round(U.range(r, 40, 100)), trades: Math.round(r() < .3 ? U.range(r, 800, 4200) : U.range(r, 15, 300)),
      onTokens: r() < .8 ? 1 : Math.round(U.range(r, 2, 6)), gains: closed * U.range(r, .2, 1), dev: r() < .1, funded: r() < .7 ? { by: ch === 'solana' ? sol(r) : hex(r), ago: Math.round(U.range(r, 3, 400)) } : null,
      seen: NOW - U.range(r, .3, 11) * DAY, bestTok: ch === 'solana' ? sol(r).slice(0, 4) + '…pump' : hex(r).slice(0, 6) + '…' + hex(r).slice(-4) });
  }
  D.newWallets.sort((a, b) => b.closed - a.closed);

  D.series = () => null; // the snapshot has no pnl history, and none is drawn
  D.trader = (id) => (id == null ? null : D.PF[id] || D.PF[String(id).toLowerCase()] || null);
  D.allTraders = () => D.traders.concat(D.hl);

  // ------------------------------------------------------------------ coins: snapshot + live prices
  const tid = (chain, addr) => chain + '/' + (/^0x/i.test(addr) ? addr.toLowerCase() : addr);
  const SNAPTOK = new Map((S.tokens || []).map((r, i) => [tid(r.chain, r.addr), Object.assign({ order: i }, r)]));
  const logoUrl = (u) => (u && u.indexOf('cdn.dexscreener.com') > 0 ? u + '?width=128&height=128&quality=90&format=auto' : u || null);
  function tokenFrom(o) { // attach the leader layer for coins in the snapshot (who holds it, since their entry); nothing for the rest
    const r = SNAPTOK.get(tid(o.chain, o.addr)) || {};
    o.id = tid(o.chain, o.addr);
    o.bg = o.bg || r.bg || null;
    o.logo = o.logo || logoUrl(r.logo);
    o.topTraders = (r.top || []).filter((x) => D.PF[x]);
    o.leaders = nz(r.leaders); o.leadersNew = nz(r.leadersNew); o.sinceEntry = nz(r.sinceEntry);
    o.theses = nz(r.theses); o.xAccounts = nz(r.xAccounts); o.attention = nz(r.attention); o.bought24 = nz(r.bought24);
    o.favAdds = nz(r.favAdds); o.paidAgo = r.paidAgo || null; o.order = r.order == null ? 1e6 : r.order; o.inSnap = r.order != null;
    o.series = seriesFrom(o);
    return o;
  }
  function seriesFrom(o) { // only real points: DexScreener's change windows (-24h, -6h, -1h, -5m, now) when we have them
    const p = o.price, c = o.ch || {};
    if (!p) return null;
    const at = (pc) => (pc == null ? null : p / (1 + pc / 100));
    const pts = [at(c.h24), at(c.h6), at(c.h1), at(c.m5), p].filter((x) => x != null);
    return pts.length >= 2 ? pts : null;
  }
  function snapTokens() {
    return (S.tokens || []).map((r) => tokenFrom({ sym: r.sym, name: r.name || r.sym, chain: r.chain, addr: r.addr, logo: logoUrl(r.logo), price: nz(r.price), mcap: nz(r.mcap), liq: nz(r.liq),
      ch: { m5: null, h1: nz(r.ch1h), h6: null, h24: null }, vol: { h24: nz(r.vol24), h6: null, h1: null }, buys1h: nz(r.buys1h), sells1h: null, pair: null, url: null, created: null, boosts: 0, paid: !!r.paidAgo }));
  }

  // DexScreener (live)
  const DS = 'https://api.dexscreener.com';
  const DSCHAIN = { solana: 'solana', ethereum: 'ethereum', bsc: 'bsc', base: 'base', robinhood: 'robinhood' };
  const j = (url, opt) => fetch(url, Object.assign({ cache: 'no-store' }, opt)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  function pairToToken(p, meta) {
    return tokenFrom({
      sym: p.baseToken.symbol, name: p.baseToken.name, chain: p.chainId, addr: p.baseToken.address,
      logo: (p.info && p.info.imageUrl) || (meta && meta.icon) || null,
      price: +p.priceUsd || 0, mcap: p.marketCap || p.fdv || 0, liq: (p.liquidity && p.liquidity.usd) || 0,
      ch: { m5: (p.priceChange || {}).m5 || 0, h1: (p.priceChange || {}).h1 || 0, h6: (p.priceChange || {}).h6 || 0, h24: (p.priceChange || {}).h24 || 0 },
      vol: { h24: (p.volume || {}).h24 || 0, h6: (p.volume || {}).h6 || 0, h1: (p.volume || {}).h1 || 0 },
      buys1h: ((p.txns || {}).h1 || {}).buys || 0, sells1h: ((p.txns || {}).h1 || {}).sells || 0,
      buys24: ((p.txns || {}).h24 || {}).buys || 0,
      pair: p.pairAddress, url: p.url, dex: p.dexId, created: p.pairCreatedAt || null,
      boosts: (meta && meta.boosts) || ((p.boosts || {}).active) || 0, paid: !!(meta && meta.paid),
      links: ((p.info || {}).socials || []).concat(((p.info || {}).websites || []).map((w) => ({ type: 'website', url: w.url }))),
      desc: meta && meta.description
    });
  }
  async function fetchTokens() {
    const byChain = {};
    SNAPTOK.forEach((r) => { const ch = DSCHAIN[r.chain]; if (ch) (byChain[ch] = byChain[ch] || []).push(r.addr); });
    const calls = [];
    Object.keys(byChain).forEach((ch) => { const a = byChain[ch]; for (let i = 0; i < a.length; i += 30) calls.push(j(DS + '/tokens/v1/' + ch + '/' + a.slice(i, i + 30).join(','))); });
    const res = await Promise.allSettled(calls);
    const best = new Map();
    res.forEach((r) => { if (r.status !== 'fulfilled' || !Array.isArray(r.value)) return; r.value.forEach((p) => { if (!p || !p.baseToken) return; const k = tid(p.chainId, p.baseToken.address); const cur = best.get(k); if (!cur || ((p.liquidity || {}).usd || 0) > ((cur.liquidity || {}).usd || 0)) best.set(k, p); }); });
    if (best.size < 5) throw new Error('dexscreener returned too little');
    const live = new Map();
    best.forEach((p, k) => { if (+p.priceUsd > 0) live.set(k, pairToToken(p)); });
    // every snapshot coin stays on the list: live numbers where dexscreener has them, the snapshot's otherwise
    return snapTokens().map((t) => (live.has(t.id) ? Object.assign(live.get(t.id), { sym: t.sym, name: live.get(t.id).name || t.name }) : t));
  }
  D.fetchToken = async (chain, addr) => { // one coin, live (token page for coins outside the list)
    const res = await withTimeout(j(DS + '/tokens/v1/' + (DSCHAIN[chain] || chain) + '/' + addr), 8000);
    if (!Array.isArray(res) || !res.length) throw new Error('not found');
    res.sort((a, b) => ((b.liquidity || {}).usd || 0) - ((a.liquidity || {}).usd || 0));
    const t = pairToToken(res[0]);
    const i = D.tokens.findIndex((x) => x.id === t.id); if (i >= 0) D.tokens[i] = t; else D.tokens.push(t);
    return t;
  };
  D.searchTokens = async (q) => {
    const res = await withTimeout(j(DS + '/latest/dex/search?q=' + encodeURIComponent(q)), 6000);
    const seenT = new Set(), out = [];
    (res.pairs || []).forEach((p) => { const k = p.chainId + '/' + p.baseToken.address; if (seenT.has(k) || !(+p.priceUsd > 0)) return; seenT.add(k); out.push(pairToToken(p)); });
    return out.slice(0, 8);
  };
  D.token = (chain, addr) => D.tokenById(tid(chain, String(addr)));
  // every coin a trader is linked to on the fomo.family pages: listed as one of its top traders, a thesis they posted, a buy of theirs
  D.coinsOf = (id) => {
    const m = new Map(), add = (c, why) => { if (!c) return; const x = m.get(c.id) || { c, why: [] }; if (!x.why.includes(why)) x.why.push(why); m.set(c.id, x); };
    D.tokens.forEach((c) => { if (c.topTraders && c.topTraders.includes(id)) add(c, 'top trader'); });
    (D.theses || []).forEach((x) => { if (x.trader === id && x.token) add(D.tokenById(x.token), 'thesis'); });
    (D.activity || []).forEach((x) => { if (x.trader === id && x.token) add(D.tokenById(x.token), 'bought'); });
    return Array.from(m.values());
  };
  D.tokenById = (id) => D.tokens.find((t) => t.id === id) || D.tokens.find((t) => t.id.toLowerCase() === String(id).toLowerCase()) || null;
  D.tokens = snapTokens();

  D.refreshTokens = async () => {
    try {
      D.tokens = await withTimeout(fetchTokens(), 14000); D.live.tokens = true;
    } catch (e) {
      if (!D.tokens.length) D.tokens = snapTokens();
      D.live.tokens = false;
      console.info('[fomo+] live coin prices unavailable, showing the snapshot:', e.message);
    }
    D.updated.tokens = Date.now();
    D.emit('tokens');
  };

  // ------------------------------------------------------------------ perps (Hyperliquid)
  const PSNAP = (S.perps || []).map((p) => ({ sym: p.sym, price: p.price, ch: p.ch, vol: p.vol, lev: p.lev, oi: null, funding: null }));
  D.refreshPerps = async () => {
    try {
      const res = await withTimeout(j('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'metaAndAssetCtxs' }) }), 9000);
      const uni = res[0].universe, ctx = res[1];
      const out = uni.map((u, i) => ({ u, c: ctx[i] })).filter((x) => x.c && !x.u.isDelisted && +x.c.markPx > 0).map((x) => {
        const px = +x.c.markPx, prev = +x.c.prevDayPx || px;
        return { sym: x.u.name, price: px, ch: (px - prev) / prev * 100, vol: +x.c.dayNtlVlm || 0, lev: x.u.maxLeverage, oi: (+x.c.openInterest || 0) * px, funding: +x.c.funding || 0 };
      }).sort((a, b) => b.vol - a.vol);
      D.perps = out; D.live.perps = true;
    } catch (e) {
      if (!D.perps.length) D.perps = PSNAP.slice();
      D.live.perps = false;
    }
    D.updated.perps = Date.now();
    D.emit('perps');
  };
  D.perpLogo = (sym) => 'https://app.hyperliquid.xyz/coins/' + encodeURIComponent(sym) + '.svg';

  // ------------------------------------------------------------------ activity: the real buys in the snapshot, never generated ones
  const agoMs = (s) => { const m = /([\d.]+)\s*(s|m|h|d)/.exec(s || ''); return m ? +m[1] * { s: 1e3, m: 6e4, h: 36e5, d: DAY }[m[2]] : 0; };
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const whenMs = (w) => { // "20m ago" or "sep 30", relative to when the snapshot was saved
    if (/ago/.test(w)) return D.asOf - agoMs(w);
    const m = /([a-z]{3})\s+(\d+)/.exec(w || ''); if (!m) return D.asOf;
    const a = new Date(D.asOf); let y = a.getUTCFullYear(); const mo = MON.indexOf(m[1]);
    if (mo > a.getUTCMonth()) y -= 1;
    return Date.UTC(y, mo, +m[2], 12);
  };
  D.seedActivity = () => {
    D.activity = (S.buys || []).map((b, i) => ({ id: 'b' + i, t: D.asOf - agoMs(b.ago), trader: b.trader, token: b.token, side: 'buy', usd: b.usd, mcap: null })).filter((x) => D.trader(x.trader));
  };
  D.tick = () => {}; // no made-up trades: the feed only grows when a fresh snapshot is published

  // ------------------------------------------------------------------ theses (snapshot)
  D.seedTheses = () => {
    D.theses = (S.theses || []).map((x, i) => ({ id: 'th' + i, text: x.text, trader: x.trader, token: x.token, t: whenMs(x.when), venue: x.venue || 'fomo', featured: !!x.featured,
      pnlUsd: nz(x.pnlUsd), pnlPct: nz(x.pnlPct), since: x.since || 'post', entryMcap: nz(x.entryMcap), nowMcap: nz(x.nowMcap) })).filter((x) => D.trader(x.trader));
  };
  D.seedActivity(); D.seedTheses();

  // ------------------------------------------------------------------ $FOMO+ protocol (sample figures)
  D.protocol = (() => {
    const r = U.rng('proto'), days = 107, tvl = [], fees = [];
    let v = 2200;
    for (let i = 0; i < days; i++) {
      const d = NOW - (days - i) * DAY;
      if (i === 14) v += 290000; else v += i < 14 ? U.range(r, -200, 600) : Math.max(0, (1 - i / days) * 26000 * U.range(r, .1, 1.6));
      tvl.push({ t: d, v: Math.round(v) });
      fees.push({ t: d, v: Math.round(Math.max(40, (i < 14 ? 120 : 2600 * Math.pow(1 - i / days, 1.4) + 260) * U.range(r, .45, 1.6))) });
    }
    const k = 1.49e6 / tvl[days - 1].v; tvl.forEach((x) => { x.v = Math.round(x.v * k); });
    return { tvl, fees, price: .000415, mcap: 387300, ch24: 10.3, burned: 6.74, depositors: 5191, dep7: 15400,
      chains: [['solana', '#9b8cfa', 60.2], ['bnb chain', '#f0b90b', 12.2], ['base', '#3b7bff', 9.4], ['robinhood', '#ccff00', 7.1], ['ethereum', '#8c93c9', 6.3], ['hyperliquid', '#50d2c1', 4.8]],
      tokenFees: 92000, coinClaimed: 731.9, referral: 14400, buyback: 48000, burnedAmt: 67.45e6, tg: 412, dc: 61 };
  })();
})();
