/* Fomo+ terminal · data.
   Live:   coins (DexScreener public API) and perps (Hyperliquid public info API), refreshed every 30 s.
   Sample: the tracked-trader set, their trades, theses and the $FOMO+ protocol figures are generated from a fixed
           seed until the Fomo+ indexer is wired in. Everything generated is labelled "sample" in the UI.
   If the live APIs can't be reached, a snapshot of real coins is used so the terminal still renders. */
(function () {
  'use strict';
  const D = { traders: [], hl: [], newWallets: [], tokens: [], perps: [], activity: [], theses: [], live: { tokens: false, perps: false }, updated: { tokens: 0, perps: 0 } };
  window.D = D;
  const subs = {};
  D.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); return () => { subs[ev] = subs[ev].filter((f) => f !== fn); }; };
  D.emit = (ev, x) => (subs[ev] || []).forEach((f) => { try { f(x); } catch (e) { console.error(e); } });
  const r0 = U.rng('fomo+terminal');
  const NOW = Date.now();
  const DAY = 864e5;

  // ------------------------------------------------------------------ traders (sample)
  const HANDLES = ['trenchwitch', 'solsurfer', 'bagwatcher', 'degenkai', 'mintmaxi', 'lowcapluna', 'rugdodger', 'apebrain', 'chartgoblin', 'nightshiftnate',
    'jeetslayer', 'bondingcurve', 'pumpprophet', 'quietape', 'sniperella', 'kolhunter', 'gaslessgabe', 'moonmuse', 'dipbuyerdan', 'liqlord',
    'tickertape', 'zerotohero', 'fadetheking', 'sendoor', 'bigbagbella', 'onchainollie', 'memeologist', 'runnerrick', 'exitliqx', 'cupandhandle',
    'whalewatcher', 'slippagesam', 'printerbrr', 'greencandle', 'paperhandpete', 'frogfarmer', 'catcoinclara', 'devdoxxed', 'trenchmonk', 'pnlpoet',
    'microcapmia', 'raydiumrex', 'jupjunkie', 'basedbarry', 'bnbbandit', 'hoodhopper', 'scalpsauce', 'holdhodl', 'ladderlarry', 'bottomtick'];
  const ADJ = ['Quiet', 'Lucky', 'Salty', 'Midnight', 'Neon', 'Cosmic', 'Silent', 'Rapid', 'Golden', 'Frosty', 'Lazy', 'Wild', 'Crimson', 'Velvet', 'Hazy', 'Sunny', 'Rusty', 'Atomic', 'Mellow', 'Brave'];
  const NOUN = ['Otter', 'Falcon', 'Mango', 'Comet', 'Pickle', 'Raven', 'Tiger', 'Walrus', 'Panda', 'Ghost', 'Wizard', 'Cactus', 'Badger', 'Lotus', 'Pixel', 'Viper', 'Moose', 'Koala', 'Jester', 'Harbor'];
  const NOUN2 = ['Banjo', 'Kettle', 'Lantern', 'Saddle', 'Marble', 'Teacup', 'Anchor', 'Ribbon', 'Pebble', 'Compass', 'Thimble', 'Feather'];
  const pumpName = (r) => U.pick(r, ADJ) + U.pick(r, ['Warm', 'Bold', 'Swift', 'Calm', 'Keen', 'Sly']) + U.pick(r, NOUN2);
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const sol = (r, n) => Array.from({ length: n || 44 }, () => B58[Math.floor(r() * 58)]).join('');
  const hex = (r, n) => '0x' + Array.from({ length: n || 40 }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('');
  D.sol = sol; D.hex = hex;

  function mkTrader(i) {
    const r = U.rng('tr' + i);
    let name, handle, id;
    if (i < HANDLES.length) { handle = HANDLES[i]; name = r() < .5 ? handle : handle.replace(/^./, (c) => c.toUpperCase()); id = handle; }
    else if (r() < .55) { name = U.pick(r, ADJ) + U.pick(r, NOUN) + (r() < .5 ? Math.floor(r() * 99) : ''); handle = name.toLowerCase(); id = handle; }
    else { name = pumpName(r); handle = null; id = name.toLowerCase(); }
    const vr = r();
    const venues = vr < .5 ? ['fomo'] : vr < .78 ? ['fomo', 'pumpfun'] : ['pumpfun'];
    const cr = r();
    const chains = cr < .45 ? ['solana'] : cr < .62 ? ['ethereum', 'solana'] : cr < .72 ? ['robinhood', 'solana'] : ['solana', 'bsc', 'base', 'ethereum', 'robinhood'].slice(0, 3 + Math.floor(r() * 3));
    const tier = Math.pow(r(), 2.2);
    let p30 = Math.exp(7 + tier * 5.8) * (r() < .2 ? -.35 : 1);
    if (i === 3) p30 = 294100;
    const roi30 = r() < .12 ? null : (p30 > 0 ? U.range(r, -15, 140) * (r() < .12 ? 12 : 1) : U.range(r, -60, -5));
    const holdMin = r() < .55 ? U.range(r, .03, .2) : r() < .6 ? U.range(r, 3, 90) : U.range(r, 90, 1300);
    const trades = Math.round(holdMin < 1 ? U.range(r, 200, 1100) : U.range(r, 2, 300));
    return {
      id, name, handle, venues, chains, kind: 'spot',
      verified: r() < .45,
      pnl: { 7: p30 * U.range(r, -.15, .55), 30: p30, all: Math.abs(p30) * U.range(r, 1.4, 5) * (p30 < 0 && r() < .5 ? -1 : 1) },
      roi: { 7: roi30 == null ? null : roi30 * U.range(r, .1, .6), 30: roi30, all: roi30 == null ? null : roi30 * U.range(r, .8, 2.4) },
      upnl: (r() < .35 ? -1 : 1) * Math.exp(U.range(r, 5, 13)) * (tier + .1),
      win: Math.round(U.range(r, 25, 90)),
      holdMin, trades,
      bags: holdMin < 1 ? Math.round(U.range(r, 0, 140)) : r() < .6 ? 0 : Math.round(U.range(r, 1, 14)),
      vol: Math.abs(p30) * U.range(r, 2, 12) + 5000,
      copiers: Math.round(Math.pow(r(), 3) * 2800),
      joined: NOW - U.range(r, 20, 500) * DAY,
      wallet: chains.includes('solana') ? sol(r) : hex(r),
      shape: U.pick(r, ['jump', null, null, 'flat']),
      bio: U.pick(r, ['trenches only. no calls, just receipts.', 'low caps, quick hands, small sizes.', 'i buy the dip and the dip of the dip.', 'swing trader. patience is a position.', 'cto enjoyer, community over everything.', 'size small, sleep well.', 'narratives first, charts second.', 'early or not at all.'])
    };
  }
  for (let i = 0; i < 160; i++) D.traders.push(mkTrader(i));
  const seen = new Set(); D.traders = D.traders.filter((t) => !seen.has(t.id) && seen.add(t.id));

  // hyperliquid perps traders (sample)
  for (let i = 0; i < 48; i++) {
    const r = U.rng('hl' + i), addr = hex(r);
    const p30 = Math.exp(U.range(r, 12.4, 16.2)) * (r() < .1 ? -.3 : 1);
    D.hl.push({
      id: 'hl/' + addr, addr, name: U.short(addr), venues: ['hyperliquid'], chains: ['hyperliquid'], kind: 'perps',
      pnl: { 7: p30 * U.range(r, -.2, .5), 30: p30, all: p30 * U.range(r, 1.5, 4) },
      roi: { 7: U.range(r, -10, 60), 30: r() < .1 ? U.range(r, 300, 2000) : U.range(r, -12, 140), all: U.range(r, 20, 400) },
      win: r() < .15 ? null : Math.round(U.range(r, 28, 68)),
      equity: Math.abs(p30) * U.range(r, .6, 4),
      style: r() < .55 ? 'swing' : 'intraday',
      tags: [r() < .7 ? 'whale' : null, r() < .35 ? 'mostly short' : null, r() < .2 ? 'steady' : null].filter(Boolean),
      coins: ['BTC', 'ETH', 'HYPE', 'SOL', 'ZEC', 'XRP'].filter(() => r() < .5).slice(0, 3),
      copiers: Math.round(Math.pow(r(), 3) * 600), upnl: (r() < .4 ? -1 : 1) * Math.exp(U.range(r, 9, 13.5)),
      shape: U.pick(r, ['jump', null, 'jump']), trades: Math.round(U.range(r, 20, 900)), holdMin: U.range(r, 30, 3000)
    });
  }
  D.hl.sort((a, b) => b.pnl[30] - a.pnl[30]);
  // new wallets (sample)
  for (let i = 0; i < 40; i++) {
    const r = U.rng('nw' + i), ch = U.pick(r, ['solana', 'ethereum', 'bsc', 'bsc', 'ethereum', 'solana']);
    const addr = ch === 'solana' ? sol(r) : hex(r);
    const closed = Math.exp(U.range(r, 13.2, 15.5)) * (i < 3 ? 1.6 : 1);
    D.newWallets.push({ addr, chain: ch, closed, win: Math.round(U.range(r, 40, 100)), trades: Math.round(r() < .3 ? U.range(r, 800, 4200) : U.range(r, 15, 300)),
      onTokens: r() < .8 ? 1 : Math.round(U.range(r, 2, 6)), gains: closed * U.range(r, .2, 1), dev: r() < .1, funded: r() < .7 ? { by: ch === 'solana' ? sol(r) : hex(r), ago: Math.round(U.range(r, 3, 400)) } : null,
      seen: NOW - U.range(r, .3, 11) * DAY, bestTok: ch === 'solana' ? sol(r).slice(0, 4) + '…pump' : hex(r).slice(0, 6) + '…' + hex(r).slice(-4) });
  }
  D.newWallets.sort((a, b) => b.closed - a.closed);

  D.series = (t, period) => { // pnl curve for a trader & period
    const n = period === 7 ? 28 : period === 30 ? 60 : 90;
    return U.walk(t.id + period, n, t.pnl[period], Math.abs(t.pnl[period]) * .09 + 1, t.shape).map((v) => v);
  };
  D.trader = (id) => D.traders.find((t) => t.id === id) || D.hl.find((t) => t.id === id) || null;
  D.allTraders = () => D.traders.concat(D.hl);

  // ------------------------------------------------------------------ coins: snapshot fallback
  const C = (id) => 'https://cdn.dexscreener.com/cms/images/' + id + '?width=128&height=128&quality=90&format=auto';
  const SNAP = [ // [sym, name, chain, addr, logoId, price, mcap, liq, ch1h, ch24h, vol24, buys1h]
    ['TWO', 'TWO', 'solana', '7jHGjfwer6d7eMjvPuHJdxpRxsQk7TDZ7BxVyHEFpump', '7G_3DUZ22W9k5ZRU', .000822, 822400, 71700, 43.6, 211, 3.1e6, 4466],
    ['CLAWDE', 'Clawde', 'robinhood', '0x9fae5c14252275bea63cb5bcaac9793cd87c1e18', '8z1uvIaITjWXEdhC', .00168, 1.7e6, 372400, 15.3, 140, 3.6e6, 642],
    ['MEMECOIN', 'Memecoin', 'ethereum', '0x498eba8d81f2f9b144a836570f9b4621b0f11e7c', '9kSec_cnFqt58KNz', .000194, 193500, 61000, 17.7, 64, 3.4e6, 380],
    ['CAT', 'CAT', 'solana', '9NAv8tZNvRPaPCREh6ajAoXEMK9cXrgjFkVob82hZcat', 'fLzc9nmZSxF4vzwx', .000102, 102300, 28000, 292, 410, 1.1e6, 1210],
    ['QNTS', 'Quants', 'solana', 'BBMpZ9mse6hiG2SyWVBSgZFwNqRQSoZ8PaarMzvZpump', 'NmUk1G3q6QB8I0Lo', .000709, 708600, 88000, 83, 520, 1.5e6, 2210],
    ['STONK', 'Stonk', 'solana', '6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx', 'bJ1wrZe7IYIknT9a', .0647, 64.7e6, 2.9e6, 3.0, 12, 8.6e6, 610],
    ['bob', 'bob', 'solana', '7JzJtTcUwwaWChZ1FUSGqdjKiFRnPbz8fBr5yrGSpump', 'zcvbzlNiRPTaLZ-a', .0000332, 33200, 14000, -9, 35, 410000, 190],
    ['Liang Rip.', 'Liang Rip.', 'bsc', '0x925d057b69324412c34f2a1ad000aa2ee7adee0a', 'FlvcrgI_8y3cRec9', .0027, 2.7e6, 410000, -58.2, -40, 43.9e6, 5200],
    ['Clownflare', 'Clownflare', 'solana', '8Tb6GxQByqYfq9R4rh2F5hYPVkNtrsDERMmWXBtFpump', '50CUkFD_GdMT-pJo', .0000284, 28400, 12000, -16.8, 80, 2.8e6, 940],
    ['RUMORS', 'Rumors', 'robinhood', '0x622baa89260a6c4a76f77a82e33bea427c3dfe46', 'dgRzGyWMHcj10EZv', .000105, 104700, 30000, 5.0, -20, 2.5e6, 520],
    ['UBF', 'UBF', 'solana', 'GqnGXHfVyQWvCSEmqzAEMyHe8XdPmYJzNMxCYcqFpump', '_6qUC08QK1uMqDyQ', .1566, 156.6e6, 4.1e6, 107, 160, 2.0e6, 330],
    ['ALM', 'ALM', 'robinhood', '0xc11995e4a6f22be6f48824cf9646c7cdb0c10000', 'ehaybiWPycUGdaQb', .0000384, 38400, 15000, 0, 569, 1.5e6, 80],
    ['Xanai', 'Xanai', 'bsc', '0x1576f3999113abc1b45ce0c4417a06f625456402', 'f5Z6ykws-zogyzge', .000895, 895100, 120000, 44.9, 90, 2.2e6, 760],
    ['onboard', 'onboard', 'solana', 'onboqtUB19az3ofmXMoxf6vbAdjCoDZbYrcKhvWYYUP', '7FDQBepfr10WIozE', .0000043, 4300, 3900, 38.3, 12, 42000, 40],
    ['Pois', 'Pois', 'solana', 'CM65K38bqGePYkNQBjGRRDYMhyxgh9xTQg2HPQTFpump', '76gegTCbmdJXfe0P', .0014, 1.4e6, 160000, 1.2, -22, 900000, 210],
    ['chomik', 'chomik', 'solana', 'EngayhhahJGPZ4mqbnDQtVRnhjjf1uoEmbpevBVFJdLM', 'haMRc1AghRdlgrw5', .000168, 167500, 35800, 26.3, 55.3, 650000, 139],
    ['mihao', 'mihao', 'solana', '4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump', 'CN2GXn9xCwxqB6AH', .0026, 2.6e6, 240000, -1.8, -12, 1.8e6, 300],
    ['SI', 'Super Inu', 'solana', 'DEW9dSN6QpWyNthphCpMmAbZP1Q4cEKR9xQXAri98WDP', 'ZrYeLBHVyK_v6fGQ', .0181, 18.2e6, 521400, 2.1, 9.2, 4.2e6, 46],
    ['ZCAT', 'ZCAT', 'solana', 'HcRLc9VDgjLeK154xDawfb1dmVJ98DoSqcwTHGqiDeJR', '-DNNIYh0wlMsd_v4', .0169, 16.9e6, 980000, -3.1, -8, 3.3e6, 260],
    ['MASK', 'Mask', 'solana', 'HuAXPyDWDaMYFKuwQHpqL1oPnj93zdzWmtvFGzCeCUa7', 'PB5UxIQwiLEbEuxL', .0086, 8.6e6, 700000, 1.4, 26, 2.1e6, 330],
    ['CATE', 'Cate', 'solana', 'Ai66LHZG9MCzg1WKdawwqduVAXpNDUuV8M3uyq5ppump', '_aILGflqFiJQJ4A-', .0196, 19.6e6, 1.2e6, 4.2, 57, 5.5e6, 720],
    ['SPRING', 'Spring', 'robinhood', '0x440e339a46eaa3be8d723c2cbed2a30af74536d5', 'UrlztLn7pHD1Cfp6', .000486, 486200, 140000, -2.4, -31, 240000, 60],
    ['SCOOPS', 'Scoops', 'solana', 'BnSiNQxikda3qpEpJ2D4jbo4cBpPC9isDcmDtXWgpump', 'ROM11_zI_VywxS7f', .0000628, 62800, 21000, 12, 87, 310000, 150],
    ['GP', 'GP', 'solana', 'HTmQz7My6MehV7bjhJ6jde8nDND1yvsz68d24LP7YgUQ', 'iYM3IIlbtqLNEJxy', .000915, 915500, 150000, -4, -18, 520000, 90],
    ['MarsCoin', 'MarsCoin', 'bsc', '0xfe189e97832da1573e4e4ff034f4ffc3a15c7777', 'u4Cazq0Q1QaUwZ1Z', .0387, 38.7e6, 2.2e6, 1.1, -6, 6.1e6, 410],
    ['PHILCOIN', 'Philcoin', 'solana', 'Ea5dBrJZN58yV1nm1Q4DybJNYKeTvwpb2GEkXyW64bUH', '9FstbbsBTXFISYhP', .0000431, 43100, 16000, 9, 72, 120000, 70],
    ['VRAX', 'Vrax', 'robinhood', '0x94641b97010608c3827fb058074889f19868ff33', 'tUo1cSwJqfca2-Hh', .0019, 1.9e6, 230000, -2, -31, 640000, 110],
    ['AMC', 'AMC', 'robinhood', '0x385f4f8ae47651ce5f58f5265395a669f8281e18', 'pPWqEwHoGm1tbUMt', .0059, 5.9e6, 600000, -1, -15, 1.2e6, 140],
    ['PUMP', 'Pump', 'solana', 'pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn', null, .00245, 862.7e6, 18e6, .8, 2.1, 48e6, 2600],
    ['TOYS', 'Toys', 'solana', 'CmzZ8S8E5j6CQHb6kqHHdaV8dLvA2zwjMhDMfMbZpump', null, .0000722, 72200, 18400, -6, -39, 140000, 20],
    ['MADDENGIFS', 'Maddengifs', 'solana', 'Fz3sY2ZkS8dWDQpVtHbRz9fUu8KkZ2rFvZB6rYfDpump', null, .0000414, 41400, 12800, 18, 90.7, 90000, 16]
  ];
  function snapTokens() {
    return SNAP.map((s, i) => tokenFrom({ sym: s[0], name: s[1], chain: s[2], addr: s[3], logo: s[4] ? C(s[4]) : null, price: s[5], mcap: s[6], liq: s[7], ch: { m5: s[8] / 6, h1: s[8], h6: s[9] * .5, h24: s[9] }, vol: { h24: s[10], h1: s[10] / 18 }, buys1h: s[11], sells1h: Math.round(s[11] * .7), pair: null, url: null, created: NOW - (3 + i * 7) * 36e5, boosts: i % 4 === 0 ? 30 + i * 10 : 0, paid: i % 3 === 0 }));
  }

  // enrich a token with the leader layer (sample: which tracked traders hold it)
  function tokenFrom(o) {
    const r = U.rng('tk' + o.addr);
    const heat = Math.log10((o.vol && o.vol.h24 || 1e4) + 1) * 8 + Math.log10((o.buys1h || 1) + 1) * 9 + (o.boosts ? 6 : 0) + Math.min(40, Math.max(0, (o.ch.h1 || 0) / 4));
    const attention = U.clamp(Math.round(heat - 40 + r() * 12), 8, 97);
    const leaders = Math.max(1, Math.round(attention / 9 + r() * 6));
    const pool = D.traders.slice().sort(() => r() - .5);
    o.topTraders = pool.slice(0, Math.min(6, leaders)).map((t) => t.id);
    o.leaders = leaders;
    o.leadersNew = Math.round(leaders * U.range(r, .5, 6));
    o.sinceEntry = (o.ch.h6 || 0) * U.range(r, .6, 1.8) + U.range(r, -20, 40);
    o.theses = Math.round(Math.pow(r(), 2) * attention * 1.6);
    o.xAccounts = Math.round(r() * attention / 2.5);
    o.attention = attention;
    o.favAdds = Math.round(Math.pow(r(), 4) * 30);
    o.bought24 = Math.round(leaders * U.range(r, 3, 9));
    o.id = o.chain + '/' + o.addr;
    o.series = seriesFrom(o);
    return o;
  }
  function seriesFrom(o) { // real points from DexScreener's change windows: -24h, -6h, -1h, -5m, now
    const p = o.price || 1, c = o.ch, at = (pc) => p / (1 + (pc || 0) / 100);
    const pts = [at(c.h24), at(c.h6), at(c.h1), at(c.m5), p];
    const r = U.rng('sp' + o.addr), out = [];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = i === 0 ? 8 : i === 1 ? 6 : 4; for (let k = 0; k < n; k++) out.push(a + (b - a) * (k / n) + (b - a) * (r() - .5) * .35); }
    out.push(p); return out;
  }

  // ------------------------------------------------------------------ coins: live (DexScreener)
  const DS = 'https://api.dexscreener.com';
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
    const lists = await Promise.allSettled([j(DS + '/token-boosts/top/v1'), j(DS + '/token-boosts/latest/v1'), j(DS + '/token-profiles/latest/v1')]);
    const meta = new Map();
    const add = (x, extra) => { if (!x || !x.tokenAddress || !x.chainId) return; const k = x.chainId + '/' + x.tokenAddress; const m = meta.get(k) || { chain: x.chainId, addr: x.tokenAddress }; Object.assign(m, { icon: m.icon || x.icon, description: m.description || x.description }, extra(m)); meta.set(k, m); };
    if (lists[0].status === 'fulfilled') lists[0].value.forEach((x) => add(x, (m) => ({ boosts: Math.max(m.boosts || 0, x.totalAmount || x.amount || 0) })));
    if (lists[1].status === 'fulfilled') lists[1].value.forEach((x) => add(x, (m) => ({ boosts: Math.max(m.boosts || 0, x.totalAmount || x.amount || 0) })));
    if (lists[2].status === 'fulfilled') lists[2].value.forEach((x) => add(x, () => ({ paid: true })));
    SNAP.forEach((s) => { const k = s[2] + '/' + s[3]; if (!meta.has(k)) meta.set(k, { chain: s[2], addr: s[3] }); });
    const byChain = {};
    meta.forEach((m) => { (byChain[m.chain] = byChain[m.chain] || []).push(m.addr); });
    const calls = [];
    Object.keys(byChain).forEach((ch) => { const a = byChain[ch]; for (let i = 0; i < a.length; i += 30) calls.push(j(DS + '/tokens/v1/' + ch + '/' + a.slice(i, i + 30).join(','))); });
    const res = await Promise.allSettled(calls);
    const best = new Map();
    res.forEach((r) => { if (r.status !== 'fulfilled' || !Array.isArray(r.value)) return; r.value.forEach((p) => { if (!p || !p.baseToken) return; const k = p.chainId + '/' + p.baseToken.address; const cur = best.get(k); if (!cur || ((p.liquidity || {}).usd || 0) > ((cur.liquidity || {}).usd || 0)) best.set(k, p); }); });
    if (best.size < 5) throw new Error('dexscreener returned too little');
    const out = [];
    best.forEach((p, k) => { if (+p.priceUsd > 0) out.push(pairToToken(p, meta.get(k))); });
    return out;
  }
  D.fetchToken = async (chain, addr) => { // one coin, live (token page for coins outside the list)
    const res = await withTimeout(j(DS + '/tokens/v1/' + chain + '/' + addr), 8000);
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
  D.token = (chain, addr) => D.tokens.find((t) => t.chain === chain && t.addr.toLowerCase() === String(addr).toLowerCase()) || null;
  D.tokenById = (id) => D.tokens.find((t) => t.id === id) || null;

  D.refreshTokens = async () => {
    try {
      const list = await withTimeout(fetchTokens(), 14000);
      D.tokens = list; D.live.tokens = true;
    } catch (e) {
      if (!D.tokens.length) D.tokens = snapTokens();
      D.live.tokens = false;
      console.info('[fomo+] live coins unavailable, using snapshot:', e.message);
    }
    D.updated.tokens = Date.now();
    D.emit('tokens');
  };

  // ------------------------------------------------------------------ perps (Hyperliquid)
  const PSNAP = [['BTC', 50347, 6.0, 4.87e9, 40], ['ETH', 1509.7, 5.3, 1.2e9, 25], ['HYPE', 64.082, 7.2, 449.9e6, 10], ['SOL', 62.198, 3.8, 215.1e6, 20],
    ['ZEC', 790.68, 1.5, 191.4e6, 10], ['NEAR', 2.8137, -4.8, 93.1e6, 10], ['XRP', .81649, 2.8, 49e6, 20], ['ENA', .10042, -8.9, 38e6, 10], ['DOGE', .1042, 3.1, 31e6, 20], ['SUI', 1.284, -1.6, 28e6, 10]];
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
      if (!D.perps.length) D.perps = PSNAP.map((p) => ({ sym: p[0], price: p[1], ch: p[2], vol: p[3], lev: p[4], oi: p[3] * .3, funding: .0000125 }));
      D.live.perps = false;
    }
    D.updated.perps = Date.now();
    D.emit('perps');
  };
  D.perpLogo = (sym) => 'https://app.hyperliquid.xyz/coins/' + encodeURIComponent(sym) + '.svg';

  // ------------------------------------------------------------------ activity (sample trades on live coins)
  const rA = U.rng('act');
  function mkEvent(t, when, r) {
    r = r || rA;
    const tok = D.tokens.length ? D.tokens[Math.floor(Math.pow(r(), 1.6) * Math.min(D.tokens.length, 30))] : null;
    if (!tok) return null;
    const tr = D.traders[Math.floor(Math.pow(r(), 1.3) * D.traders.length)];
    const side = r() < .78 ? 'buy' : 'sell';
    const usd = Math.round(U.pick(r, [200, 250, 250, 300, 438, 499, 500, 519, 750, 923, 937, 1200, 1500, 2000]) * U.range(r, .9, 1.1));
    return { id: U.uid('ev'), t: when, trader: tr.id, token: tok.id, side, usd, mcap: tok.mcap * U.range(r, .7, 1.3) };
  }
  D.seedActivity = () => {
    const r = U.rng('seed-act'); D.activity = [];
    for (let i = 0; i < 70; i++) { const e = mkEvent(null, NOW - Math.pow(i / 70, 1.4) * 6 * 36e5 - r() * 50e3, r); if (e) D.activity.push(e); }
    D.activity.sort((a, b) => b.t - a.t);
  };
  D.tick = () => { const e = mkEvent(null, Date.now()); if (!e) return; D.activity.unshift(e); D.activity.length = Math.min(D.activity.length, 200); D.emit('activity', e); };

  // ------------------------------------------------------------------ theses (sample)
  const TH = [
    ['revenue is real and the market cap still prices it like a meme. sized in, holding through the noise.', 0],
    ['dev shipped three updates this week while the chart bled. that is the opposite of a rug.', 1],
    ['community took this over after the dev walked. raids are organised, holders are not selling.', 2],
    ['cleanest chart on the chain right now. higher lows for six hours straight, volume rising into every push.', 3],
    ['this is the cat coin with an actual narrative. small bag, long fuse.', 4],
    ['if it reclaims the morning high i add. if it loses the daily open i am out. simple.', 5],
    ['top wallets have been scaling in quietly since yesterday. watching the holders count, not the candles.', 6],
    ['first buyback lands this week and nobody is positioned for it.', 7],
    ['lp is locked, mint is revoked, supply is spread. the boring checks all pass.', 8],
    ['everyone faded the first leg. second legs on this kind of chart are where the money is.', 9],
    ['size small. this is a lottery ticket with good odds, not a thesis to bet the farm on.', 10],
    ['volume on a red day is the tell. sellers are running out.', 11],
    ['the mascot is everywhere on the timeline today. attention is the product.', 12],
    ['bridged liquidity just went live. new buyers can finally get in without three hops.', 13],
    ['i caught the bottom by luck, i am holding it on purpose.', 14],
    ['a lesson from last week: i should have trusted the alert instead of second-guessing it.', 15],
    ['buy or watch it from the sidelines, those are the only two options here.', 16],
    ['market makers are defending the same level for the third time. that level holds, we go.', 17],
    ['narrative + clean distribution + a dev who answers questions. three for three.', 18],
    ['taking profits into strength, keeping a moon bag for the meme.', 19],
    ['not financial advice, just a chart i like and a community i trust.', 20],
    ['the timeline is asleep on this one. good. i like buying quiet.', 21]
  ];
  D.seedTheses = () => {
    const r = U.rng('theses'); D.theses = [];
    TH.forEach((x, i) => {
      const tok = D.tokens[Math.floor(r() * Math.min(D.tokens.length, 24))]; if (!tok) return;
      const tr = D.traders[Math.floor(Math.pow(r(), 1.2) * 80)];
      const pnlAt = U.range(r, -.6, 1.4);
      D.theses.push({ id: 'th' + i, text: x[0], trader: tr.id, token: tok.id, t: NOW - (i === 0 ? 70 * DAY : (25 + i * 3.5 + r() * 4) * 60e3), venue: r() < .75 ? 'fomo' : 'pumpfun',
        bag: Math.exp(U.range(r, 7, 10)), pnlPct: pnlAt * 100, entryMcap: tok.mcap / (1 + pnlAt), featured: i === 0 });
    });
  };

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
