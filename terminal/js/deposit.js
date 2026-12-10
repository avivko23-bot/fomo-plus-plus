/* Fomo+ terminal · onboarding after sign-in and the deposit flow.
   Deposits go to fomo+ company custody (secure storage), configured in deposit-config.js:
   either a per-user address from the custody backend, or shared company addresses confirmed by transaction hash.
   With nothing configured the window shows no address at all, so no one can send funds that can't be credited. */
(function () {
  'use strict';
  const e = U.e, $ = UI.$;

  // ---------------------------------------------------------------- logos
  const LG = {
    solana: '<svg viewBox="0 0 24 24"><defs><linearGradient id="dpsol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs><rect width="24" height="24" rx="12" fill="#101119"/><path fill="url(#dpsol)" d="M8 6.5h11l-2.8 2.8H5.2zM5.2 10.6h11l2.8 2.8H8zM8 14.7h11l-2.8 2.8H5.2z"/></svg>',
    base: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#0052ff"/><path fill="#fff" d="M11.98 19.5a7.5 7.5 0 1 0-7.46-8.25h9.9v1.5h-9.9a7.5 7.5 0 0 0 7.46 6.75z"/></svg>',
    hyperevm: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#0f2a27"/><path fill="#97fce4" d="M4 13c1.8-4.3 4.2-4.3 6-1.7 1.6 2.2 2.8 2.3 4.1.1 1.4-2.3 3.4-3.8 6-1.1-.7 3.7-3.5 5.1-5.7 2.8-1.5-1.6-2.6-1.9-4.1.1C8.1 16 5.3 15.9 4 13z"/></svg>',
    robinhood: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#ccff00"/><path fill="#0b0c0a" d="M16.9 5.2c-3.6.3-6.6 2.6-8.4 6.3L6.4 16c-.2.5.3.9.7.6l2.6-1.9c.2-.1.4-.1.5.1l.9 1.6c.2.3.6.3.7 0l1.4-3.4c1.6-3.6 3.4-5.9 4.5-7.1.3-.4 0-.8-.8-.7z"/></svg>',
    ethereum: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#627eea"/><path fill="#fff" fill-opacity=".6" d="M12 3.8v6.1l5.1 2.3z"/><path fill="#fff" d="M12 3.8 6.9 12.2l5.1-2.3z"/><path fill="#fff" fill-opacity=".6" d="M12 16.2v4l5.1-7.1z"/><path fill="#fff" d="M12 20.2v-4l-5.1-3.1z"/><path fill="#fff" fill-opacity=".2" d="m12 15.2 5.1-3-5.1-2.3z"/><path fill="#fff" fill-opacity=".6" d="m6.9 12.2 5.1 3V9.9z"/></svg>',
    arbitrum: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#213147"/><path fill="#12aaff" d="m13.3 7.1 4.6 7.5-1.6 1-3.9-6.4zM10.3 9.3l4.3 7.1-1.7 1-3.4-5.6z"/><path fill="#9dcced" d="M12 4.2 18.8 8v8L12 19.8 5.2 16V8z" fill-opacity="0" stroke="#fff" stroke-width="1.2"/><path fill="#fff" d="m7.2 15.6 3.2-5.3 1 .6-3 5z"/></svg>',
    polygon: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#7b3fe4"/><path fill="#fff" d="M15.4 9.5c-.3-.2-.6-.2-.9 0l-2 1.2-1.4.8-2 1.2c-.3.2-.6.2-.9 0l-1.6-.9c-.3-.2-.5-.5-.5-.8V9.2c0-.3.2-.6.5-.8l1.6-.9c.3-.2.6-.2.9 0l1.6.9c.3.2.5.5.5.8v1.2l1.4-.8V8.4c0-.3-.2-.6-.5-.8l-2.9-1.7c-.3-.2-.6-.2-.9 0L5.4 7.6c-.3.2-.5.5-.5.8v3.4c0 .3.2.6.5.8l2.9 1.7c.3.2.6.2.9 0l2-1.1 1.4-.8 2-1.1c.3-.2.6-.2.9 0l1.6.9c.3.2.5.5.5.8v1.8c0 .3-.2.6-.5.8l-1.6.9c-.3.2-.6.2-.9 0l-1.6-.9c-.3-.2-.5-.5-.5-.8v-1.2l-1.4.8v1.2c0 .3.2.6.5.8l2.9 1.7c.3.2.6.2.9 0l2.9-1.7c.3-.2.5-.5.5-.8v-3.4c0-.3-.2-.6-.5-.8z"/></svg>',
    bnb: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#f3ba2f"/><path fill="#fff" d="m8.5 10.7 3.5-3.5 3.5 3.5 2-2L12 3.2 6.5 8.7zM3.2 12l2-2 2 2-2 2zM8.5 13.3l3.5 3.5 3.5-3.5 2 2-5.5 5.5-5.5-5.5zM16.8 12l2-2 2 2-2 2zM14 12l-2-2-2 2 2 2z"/></svg>'
  };
  const TK = {
    usdc: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2775ca"/><path d="M8.45 18.15A7.1 7.1 0 0 1 8.45 5.85M15.55 5.85A7.1 7.1 0 0 1 15.55 18.15" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><path d="M12.6 7.3v1.1c1.15.18 1.95.9 2.05 1.95h-1.25c-.1-.52-.55-.88-1.35-.88-.88 0-1.33.36-1.33.9 0 .45.36.7 1.42.97 1.5.36 2.58.8 2.58 2.13 0 1.06-.8 1.78-2.12 1.95v1.13h-1.07v-1.14c-1.33-.18-2.22-.88-2.3-2.04h1.25c.09.62.62.97 1.6.97.89 0 1.42-.36 1.42-.88 0-.45-.36-.71-1.5-.98-1.43-.36-2.5-.8-2.5-2.13 0-.97.8-1.7 2.04-1.86V7.3z" fill="#fff"/></svg>',
    usdt: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#26a17b"/><path fill="#fff" d="M13.2 10.4V8.9h3.3V6.7H7.5v2.2h3.3v1.5c-2.7.1-4.7.7-4.7 1.3s2 1.2 4.7 1.3v4.7h2.4V13c2.7-.1 4.7-.7 4.7-1.3s-2-1.2-4.7-1.3zm0 2.2c-.1 0-.5 0-1.2 0-.6 0-1 0-1.2 0-2.3-.1-4-.5-4-.9s1.7-.8 4-.9v1.6h2.4V10.8c2.3.1 4 .5 4 .9s-1.7.8-4 .9z"/></svg>',
    eth: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#627eea"/><path fill="#fff" fill-opacity=".6" d="M12 4v6l5 2.3z"/><path fill="#fff" d="M12 4 7 12.3l5-2.3z"/><path fill="#fff" fill-opacity=".6" d="M12 16.1V20l5-7z"/><path fill="#fff" d="M12 20v-3.9L7 13z"/></svg>',
    sol: LG.solana, hype: LG.hyperevm, pol: LG.polygon, bnb: LG.bnb
  };
  const ic = (svg, s) => '<span class="dpi" style="width:' + s + 'px;height:' + s + 'px">' + svg + '</span>';

  // ---------------------------------------------------------------- chains + coins
  // rpc: a public endpoint that answers browsers (CORS). caip: CAIP-2 id for the card checkout.
  const CH = [
    { id: 'solana', n: 'solana', vm: 'sol', caip: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', rpc: 'https://solana-rpc.publicnode.com', coins: [{ s: 'usdc', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', d: 6 }, { s: 'sol', d: 9 }] },
    { id: 'base', n: 'base', vm: 'evm', caip: 'eip155:8453', rpc: 'https://base-rpc.publicnode.com', coins: [{ s: 'usdc', ca: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', d: 6 }, { s: 'eth', d: 18 }] },
    { id: 'hyperevm', n: 'hyperevm', vm: 'evm', caip: 'eip155:999', rpc: 'https://rpc.hyperliquid.xyz/evm', coins: [{ s: 'usdc', ca: '0xb88339CB7199b77E23DB6E890353E22632Ba630f', d: 6 }, { s: 'hype', d: 18 }] },
    { id: 'robinhood', n: 'robinhood chain', vm: 'evm', caip: null, rpc: null, coins: [{ s: 'eth', d: 18 }] },
    { id: 'ethereum', n: 'ethereum', vm: 'evm', caip: 'eip155:1', rpc: 'https://ethereum-rpc.publicnode.com', coins: [{ s: 'usdc', ca: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', d: 6 }, { s: 'usdt', ca: '0xdAC17F958D2ee523a2206206994597C13D831ec7', d: 6 }, { s: 'eth', d: 18 }] },
    { id: 'arbitrum', n: 'arbitrum', vm: 'evm', caip: 'eip155:42161', rpc: 'https://arbitrum-one-rpc.publicnode.com', coins: [{ s: 'usdc', ca: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', d: 6 }, { s: 'eth', d: 18 }] },
    { id: 'polygon', n: 'polygon', vm: 'evm', caip: 'eip155:137', rpc: 'https://polygon-bor-rpc.publicnode.com', coins: [{ s: 'usdc', ca: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', d: 6 }, { s: 'pol', d: 18 }] },
    { id: 'bnb', n: 'bnb chain', vm: 'evm', caip: 'eip155:56', rpc: 'https://bsc-rpc.publicnode.com', coins: [{ s: 'usdt', ca: '0x55d398326f99059fF775485246999027B3197955', d: 18 }, { s: 'usdc', ca: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', d: 18 }, { s: 'bnb', d: 18 }] }
  ];
  const chain = (id) => CH.find((c) => c.id === id) || CH[0];
  const coin = (c, s) => c.coins.find((x) => x.s === s) || c.coins[0];
  const STABLE = { usdc: 1, usdt: 1 };

  // ---------------------------------------------------------------- balances (public rpc, no keys)
  async function rpc(url, method, params) {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    const j = await r.json(); if (j.error) throw new Error(j.error.message || 'rpc error'); return j.result;
  }
  const big = (hex, d) => { const v = BigInt(hex && hex !== '0x' ? hex : '0x0'); const b = 10n ** BigInt(d); return Number(v / b) + Number(v % b) / Number(b); };
  async function balanceOf(c, k, addr) {
    if (!c.rpc || !addr) return null;
    if (c.vm === 'sol') {
      if (!k.mint) return (await rpc(c.rpc, 'getBalance', [addr, { commitment: 'confirmed' }])).value / 1e9;
      const r = await rpc(c.rpc, 'getTokenAccountsByOwner', [addr, { mint: k.mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
      return (r.value || []).reduce((s, a) => s + (+a.account.data.parsed.info.tokenAmount.uiAmountString || 0), 0);
    }
    if (!k.ca) return big(await rpc(c.rpc, 'eth_getBalance', [addr, 'latest']), k.d);
    const data = '0x70a08231' + addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
    return big(await rpc(c.rpc, 'eth_call', [{ to: k.ca, data }, 'latest']), k.d);
  }
  const fmtAmt = (v, s) => (STABLE[s] ? '$' + (v >= 1000 ? U.usd(v).slice(1) : v.toFixed(2)) : (+v.toPrecision(4)).toString() + ' ' + s.toUpperCase());

  // a watch survives reloads for 6 hours: { chain, coin, addr, base, until }
  let watchT = null;
  function watchLoop() {
    clearTimeout(watchT);
    const w = U.load('depWatch', null);
    if (!w || Date.now() > w.until) { U.save('depWatch', null); paintWatch(); return; }
    const c = chain(w.chain), k = coin(c, w.coin);
    balanceOf(c, k, w.addr).then((v) => {
      if (v != null && v > w.base + (STABLE[w.coin] ? .009 : 0)) {
        const got = v - w.base; U.save('depWatch', null);
        UI.toast('deposit landed: +' + fmtAmt(got, w.coin) + ' on ' + c.n, 'ok', 8000);
        paintWatch(fmtAmt(got, w.coin) + ' arrived on ' + c.n);
        window.dispatchEvent(new CustomEvent('fomo:deposit', { detail: { chain: c.id, coin: w.coin, amount: got } }));
        return;
      }
      watchT = setTimeout(watchLoop, document.hidden ? 45e3 : 12e3);
    }).catch(() => { watchT = setTimeout(watchLoop, 30e3); });
    paintWatch();
  }
  function paintWatch(done) {
    const el = $('#depWatch'); if (!el) return;
    const w = U.load('depWatch', null);
    if (done) { el.className = 'dp-watch ok'; el.innerHTML = '<i></i>' + e(done); return; }
    if (!w) { el.className = 'dp-watch'; el.innerHTML = ''; return; }
    el.className = 'dp-watch on'; el.innerHTML = '<i></i>watching for ' + e(w.coin.toUpperCase()) + ' on ' + e(chain(w.chain).n) + '… we’ll tell you the moment it lands';
  }
  if (U.load('depWatch', null)) setTimeout(watchLoop, 3000);

  // ---------------------------------------------------------------- qr
  function qr(text, logo) {
    try {
      const q = qrcode(0, 'H'); q.addData(text); q.make();
      const n = q.getModuleCount(); let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
      const hole = n * .26, o = (n - hole) / 2;
      return '<div class="dp-qr" role="img" aria-label="deposit address qr code"><svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + d + '" fill="#0b0d13"/><rect x="' + o + '" y="' + o + '" width="' + hole + '" height="' + hole + '" rx="' + hole / 4 + '" fill="#fff"/></svg><span class="dp-qrlogo">' + logo + '</span></div>';
    } catch (_) { return '<div class="dp-qr"></div>'; }
  }


  // ---------------------------------------------------------------- custody addresses (deposit-config.js)
  const CFG = () => window.FOMO_DEPOSIT || {};
  const mode = () => { const c = CFG(); if (c.addressEndpoint) return 'personal'; const a = c.addresses || {}; return (a.solana || a.evm || Object.keys(a).some((k) => a[k])) && c.claimEndpoint ? 'shared' : 'off'; };
  const tokenP = () => (UI.user && UI.user.privy ? UI.authLoad().then((A) => A.token()).catch(() => null) : Promise.resolve(null));
  const hdrs = (t, json) => Object.assign(json ? { 'content-type': 'application/json' } : {}, t ? { authorization: 'Bearer ' + t } : {});
  const AD = {}; // `${user}:${chain}` → { address, memo } | Promise
  function depositAddr(c, k) {
    const m = mode(), uid = UI.user ? UI.user.id : 'anon', key = uid + ':' + c.id;
    if (m === 'off') return Promise.resolve(null);
    if (m === 'shared') { const a = CFG().addresses; const address = a[c.id] || a[c.vm === 'sol' ? 'solana' : 'evm'] || null; return Promise.resolve(address ? { address, shared: true } : null); }
    if (AD[key]) return Promise.resolve(AD[key]);
    return tokenP().then((t) => fetch(CFG().addressEndpoint + (CFG().addressEndpoint.includes('?') ? '&' : '?') + 'chain=' + encodeURIComponent(c.id) + '&coin=' + encodeURIComponent(k.s) + '&user=' + encodeURIComponent(uid), { headers: hdrs(t) }))
      .then((r) => { if (!r.ok) throw new Error('address service answered ' + r.status); return r.json(); })
      .then((j) => { if (!j || !j.address) throw new Error('no address returned'); return (AD[key] = { address: String(j.address), memo: j.memo ? String(j.memo) : '' }); });
  }
  const claim = (body) => {
    const url = CFG().claimEndpoint; if (!url) return Promise.resolve(null);
    return tokenP().then((t) => fetch(url, { method: 'POST', headers: hdrs(t, true), body: JSON.stringify(Object.assign({ user: UI.user ? UI.user.id : null, email: UI.user && UI.user.email || null }, body)) }))
      .then((r) => { if (!r.ok) throw new Error('deposit service answered ' + r.status); return r.json().catch(() => ({})); });
  };

  // check a transaction hash on-chain: how much of this coin reached the deposit address in it
  const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
  async function verifyTx(c, k, addr, tx) {
    if (!c.rpc) return null;
    if (c.vm === 'sol') {
      const t = await rpc(c.rpc, 'getTransaction', [tx, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }]);
      if (!t || !t.meta || t.meta.err) return 0;
      if (k.mint) {
        const sum = (arr) => (arr || []).filter((b) => b.owner === addr && b.mint === k.mint).reduce((s, b) => s + (+b.uiTokenAmount.uiAmountString || 0), 0);
        return sum(t.meta.postTokenBalances) - sum(t.meta.preTokenBalances);
      }
      const i = t.transaction.message.accountKeys.findIndex((a) => (a.pubkey || a) === addr);
      return i < 0 ? 0 : (t.meta.postBalances[i] - t.meta.preBalances[i]) / 1e9;
    }
    const to = addr.toLowerCase();
    if (k.ca) {
      const r = await rpc(c.rpc, 'eth_getTransactionReceipt', [tx]);
      if (!r || r.status !== '0x1') return 0;
      return r.logs.filter((l) => l.address.toLowerCase() === k.ca.toLowerCase() && l.topics[0] === TRANSFER && l.topics[2] && '0x' + l.topics[2].slice(26).toLowerCase() === to)
        .reduce((s, l) => s + big(l.data, k.d), 0);
    }
    const [t, r] = await Promise.all([rpc(c.rpc, 'eth_getTransactionByHash', [tx]), rpc(c.rpc, 'eth_getTransactionReceipt', [tx])]);
    return t && r && r.status === '0x1' && (t.to || '').toLowerCase() === to ? big(t.value, k.d) : 0;
  }
  const txOk = (c, tx) => (c.vm === 'sol' ? /^[1-9A-HJ-NP-Za-km-z]{64,90}$/ : /^0x[0-9a-fA-F]{64}$/).test(tx);

  // ---------------------------------------------------------------- the modal
  const st = { tab: 'crypto', chain: 'solana', coin: 'usdc', amt: 100, src: null, sentForm: false };
  const dots = (i, n) => '<span class="ob-dots" aria-label="step ' + (i + 1) + ' of ' + n + '">' + Array.from({ length: n }, (_, k) => '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"></i>').join('') + '</span>';
  const dd = (name, cur, opts) => '<div class="dp-drop"><span class="dim">' + name + '</span><button type="button" class="dp-dtrig" data-dd="' + name + '" aria-haspopup="listbox" aria-expanded="false"><span class="row">' + cur + '</span>' + U.chev + '</button><div class="dp-menu" role="listbox" hidden>' + opts + '</div></div>';
  const soon = (what) => '<div class="dp-addr dp-load"><span class="dp-big">' + ic(TK.usdc, 48) + '</span><b>' + what + ' open soon</b><span class="dim">we’re connecting fomo+ secure storage. once it’s live your deposit address shows up right here.</span></div>';

  function cryptoBody(A) {
    const c = chain(st.chain), k = coin(c, st.coin);
    const chOpts = CH.map((x) => '<button type="button" role="option" data-ch="' + x.id + '" class="' + (x.id === c.id ? 'on' : '') + '">' + ic(LG[x.id], 18) + x.n + '</button>').join('');
    const kOpts = c.coins.map((x) => '<button type="button" role="option" data-coin="' + x.s + '" class="' + (x.s === k.s ? 'on' : '') + '">' + ic(TK[x.s], 18) + x.s + '</button>').join('');
    const pick = '<div class="dp-pick">' + dd('chain', ic(LG[c.id], 16) + '<b>' + c.n + '</b>', chOpts) + dd('coin', ic(TK[k.s], 16) + '<b>' + k.s + '</b>', kOpts) + '</div>';
    if (mode() === 'off') return pick + soon('deposits');
    if (A === 'create') return '<div class="dp-addr dp-make"><b>your wallet is created when you deposit</b><span class="dim">one balance, every chain. your deposit addresses appear right after.</span></div><button type="button" class="btn lg dp-block dp-white" data-create>create my wallet</button>';
    if (A === undefined) return pick + '<div class="dp-addr dp-load"><div class="spin"></div><b>getting your deposit address…</b><span class="dim">from fomo+ secure storage</span></div>';
    if (!A || A.err) return pick + '<div class="dp-addr dp-load"><b>' + (A && A.err ? 'couldn’t load your deposit address' : 'no ' + e(c.n) + ' deposits yet') + '</b><span class="dim">' + (A && A.err ? e(A.err) + ' · close this window and try again.' : 'pick another network for now.') + '</span></div>';
    const addr = A.address, shared = !!A.shared;
    const sent = !st.sentForm ? '<button type="button" class="btn ghost lg dp-block" data-sent>i’ve sent the funds</button><span class="dim dp-center">' + (shared ? 'tell us once sent · you’ll paste the transaction hash so we can credit you' : 'tell us once sent · arrivals are announced for the next 6 hours') + '</span>'
      : '<form class="dp-txf" data-txf><label class="dim" for="dpTx">paste the transaction hash</label><input id="dpTx" autocomplete="off" spellcheck="false" placeholder="' + (c.vm === 'sol' ? 'e.g. 5hY…k3Q' : '0x…') + '"><button type="submit" class="btn lg dp-block dp-white">confirm deposit</button><span class="dim dp-center" id="dpTxMsg">your wallet or exchange shows it after sending</span></form>';
    return pick + '<div class="dp-addr"><div class="row dp-top">' + qr(addr, LG[c.id]) + '<div class="dp-t"><span class="dp-big">' + ic(TK[k.s], 46) + '<span class="dp-bigb">' + ic(LG[c.id], 20) + '</span></span><b>send ' + k.s + ' on ' + c.n + '</b><span class="dim">to the address below · ' + c.n + ' network only</span></div></div>' +
      '<div class="dp-line"></div><span class="dim">to</span><span class="dp-mono">' + e(addr) + '</span>' + (A.memo ? '<span class="dim">memo / tag (required)</span><span class="dp-mono">' + e(A.memo) + '</span>' : '') +
      '<button type="button" class="btn ghost dp-block" data-copyaddr="' + e(addr) + '">' + U.copyIc + 'copy address</button>' +
      '<span class="dim dp-warn">only ' + c.coins.map((x) => x.s).join(' or ') + ' on ' + c.n + ' is credited. funds are held in fomo+ secure storage.</span></div>' + sent + '<div id="depWatch" class="dp-watch"></div>';
  }
  const MP = { solana: 'usdc_sol', base: 'usdc_base', ethereum: 'usdc', arbitrum: 'usdc_arbitrum', polygon: 'usdc_polygon' };
  const mpOn = () => !!(CFG().moonpay && CFG().moonpay.apiKey) && mode() !== 'off';
  function cardBody() {
    const cardCh = MP[st.chain] ? chain(st.chain) : chain('solana');
    return '<b class="dp-h">buy usdc with a card</b><span class="dim dp-sub">debit or credit, apple pay or google pay · lands in your fomo+ balance as usdc on ' + cardCh.n + '</span>' +
      '<ol class="dp-steps"><li><span>1</span>log in with the same account you use on fomo+</li><li><span>2</span>pay on moonpay, the first time they may verify your identity</li><li><span>3</span>usdc lands in your balance in a few minutes</li></ol>' +
      '<button type="button" class="btn lg dp-block dp-white" data-card="' + cardCh.id + '">pay by card</button><span class="dim dp-center">opens our secure checkout in a new tab</span>';
  }
  // cash app pays a lightning invoice; the invoice service swaps it to usdc and sends it to the deposit address
  const CA = { inv: null, view: 'camera', t: null };
  const caOn = () => !!(CFG().cashapp && CFG().cashapp.invoiceEndpoint) && mode() !== 'off';
  const caLink = (inv) => 'https://cash.app/launch/lightning/' + inv;
  const CASH = '<svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="#00d54b"/><path d="M13.4 7.4l.4-1.4h-1.6l-.3 1.2c-1.9.2-3.1 1.2-3.1 2.5 0 1.6 1.5 2.1 3 2.5 1.3.3 1.9.6 1.9 1.2 0 .6-.7 1-1.8 1-1 0-2-.4-2.6-1.1l-1.1 1.1c.7.8 1.7 1.3 2.8 1.4l-.3 1.2h1.6l.3-1.2c2-.2 3.2-1.3 3.2-2.7 0-1.6-1.4-2.2-3-2.5-1.3-.3-1.9-.5-1.9-1.1 0-.5.6-.9 1.6-.9.8 0 1.6.3 2.1.8l1-1.1c-.6-.5-1.3-.9-2.2-1z" fill="#fff"/></svg>';
  const left = (ms) => { const sec = Math.max(0, Math.floor(ms / 1000)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  function cashBody() {
    const v = CA.inv;
    if (v && v.expiresAt > Date.now()) {
      return '<div class="dp-addr"><div class="row dp-top">' + qr(CA.view === 'camera' ? caLink(v.invoice) : 'lightning:' + v.invoice, CASH) + '<div class="dp-t"><b>pay $' + e(String(v.amount)) + ' with cash app</b>' +
        '<div class="seg ca-view">' + [['camera', 'camera'], ['app', 'in cash app']].map((x) => '<button type="button" data-caview="' + x[0] + '" class="' + (CA.view === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' +
        '<span class="dim">' + (CA.view === 'camera' ? 'on a computer: point your phone’s camera at the code. on your phone: tap the button.' : 'open cash app, tap the scanner and scan the code.') + '</span></div></div><div class="dp-line"></div>' +
        (v.receive != null ? '<span class="ca-l">you receive about <b>$' + (+v.receive).toFixed(2) + '</b> in usdc.</span>' : '') +
        '<span class="ca-l">expires in <b id="caLeft">' + left(v.expiresAt - Date.now()) + '</b></span><div id="depWatch" class="dp-watch"></div></div>' +
        '<a class="btn lg dp-block dp-white" href="' + e(caLink(v.invoice)) + '" target="_blank" rel="noopener">open cash app</a><button type="button" class="cp-alt" data-cachange>change the amount</button>';
    }
    return '<span class="dim dp-sub">$5 to $500 per payment · lands as usdc about a minute after you pay</span><div class="dp-amt"><span>$</span><input inputmode="decimal" id="dpAmt" value="' + st.amt + '" aria-label="amount in usd"><em>usd</em></div>' +
      '<div class="dp-presets">' + [20, 50, 100, 250].map((x) => '<button type="button" data-amt="' + x + '" class="' + (+st.amt === x ? 'on' : '') + '">$' + x + '</button>').join('') + '</div>' +
      '<button type="button" class="btn lg dp-block dp-white" data-cash>continue to cash app</button><span class="dim dp-center">cash app limits lightning payments to about $999 per week</span>';
  }

  // "not in your region yet" sheet over the deposit window, and the how-to-buy-sol video
  const CLOCK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function sheet(m, html) {
    const old = m.querySelector('.dp-sheet'); if (old) old.remove();
    const d = document.createElement('div'); d.className = 'dp-sheet'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<button type="button" class="mx" data-sheetx aria-label="close">' + U.closeIc + '</button>' + html;
    m.appendChild(d); return d;
  }
  function region(m, what) {
    sheet(m, '<div class="rg"><span class="rg-ic">' + CLOCK + '</span><b>coming soon to your region!</b><p>' + what + ' isn’t available in your region yet. we’re working on adding more options. you can deposit sol right now from any wallet or exchange.</p>' +
      '<button type="button" class="btn lg dp-block dp-white" data-gosol>deposit sol instead</button><button type="button" class="btn lg ghost dp-block" data-howsol>how to buy solana</button></div>');
  }
  function howSol(m) {
    const url = (CFG().howToBuySolVideo || '').trim();
    const vid = !url ? '<div class="hv-ph"><span class="hv-play"><svg width="22" height="22" viewBox="0 0 24 24" fill="#0b0c18"><path d="M8 5v14l11-7z"/></svg></span><span>video coming soon</span></div>'
      : /youtube\.com|youtu\.be|vimeo\.com|loom\.com/.test(url) ? '<iframe src="' + e(url) + '" title="how to buy solana" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'
      : '<video src="' + e(url) + '" controls playsinline preload="metadata"></video>';
    sheet(m, '<div class="hv"><span class="tag ob-tag">2 minute guide</span><b class="hv-t">how to buy solana</b><div class="hv-v">' + vid + '</div>' +
      '<ol class="dp-steps"><li><span>1</span>get an exchange app (coinbase, kraken, robinhood) or a wallet like phantom</li><li><span>2</span>buy sol there with your card or bank</li><li><span>3</span>send it to your fomo+ solana deposit address</li></ol>' +
      '<button type="button" class="btn lg dp-block dp-white" data-gosol>show my sol address</button></div>');
  }

  // names: 3–32 of a-z 0-9 _ . "taken" covers handles on the board; real uniqueness needs the accounts backend.
  const taken = (v) => (D.traders || []).some((t) => String(t.name || '').toLowerCase() === v);
  const nameHint = (v) => v.length < 3 ? 'lowercase letters, numbers and _ · 3 to 32' : taken(v) ? '@' + e(v) + ' is taken' : '@' + e(v) + ' looks good';

  // how copy works · 3 short cards before the profile and deposit steps
  function intro(i) {
    const card = (tag, title, sub, art) => '<div class="ob-head">' + dots(i, 6) + '<button type="button" class="mx" data-x aria-label="close">' + U.closeIc + '</button></div><div class="ob-body"><span class="tag ob-tag">how copy works · ' + (i + 1) + ' of 3</span>' +
      '<div class="ob-t"><b>' + title + '</b><span>' + sub + '</span></div><div class="ob-art">' + art + '</div></div>' +
      '<div class="ob-foot">' + (i ? '<button type="button" class="btn ghost ob-back" data-back>back</button>' : '<span></span>') + '<button type="button" class="btn lg ob-next" data-inext>next</button></div>';
    const tr = (D.traders || []).filter((t) => t.kind !== 'perps' && t.pnl && t.pnl[30] > 0).sort((a, b) => b.pnl[30] - a.pnl[30]);
    const t0 = tr[0] || (D.traders || [])[0], coins = (D.tokens || []).slice(0, 3), c0 = coins[0];
    if (i === 0) {
      const S = CFG().stats || {};
      const tiles = S.exec ? [['execution rate', S.exec, 'up'], ['avg slippage', S.slip], ['detection rate', S.detect]] : [['chains', String(CH.length), 'up'], ['deposit coins', '7'], ['balance', 'one']];
      return card('', 'buy instantly, across all chains.', 'one click, any chain. one balance covers solana, base, bnb, ethereum and more, so you never bridge or juggle wallets to get in.',
        '<div class="ob-chips2">' + ['solana', 'bnb', 'base', 'robinhood'].map((id) => '<span>' + ic(LG[id], 18) + ({ robinhood: 'robinhood', bnb: 'bnb' }[id] || chain(id).n) + '</span>').join('') + '<em>+ ' + (CH.length - 4) + ' more</em></div>' +
        '<div class="ob-tiles">' + tiles.map((x) => '<div><span>' + x[0] + '</span><b class="' + (x[2] || '') + '">' + e(x[1] || '—') + '</b></div>').join('') + '</div>');
    }
    if (i === 1) {
      const nm = t0 ? UI.tName(t0) : 'ninety', sym = c0 ? c0.sym : 'SCAT', now = new Date(), hh = (d) => d.toTimeString().slice(0, 8), t2 = new Date(now.getTime() + 6000);
      return card('', 'copy traders. set and forget.', 'deposit once, pick who to copy and how much per buy. the moment your favourite traders enter a coin, you’re in too, seconds later.',
        '<div class="ob-pair"><div class="ob-who">' + (t0 ? U.av(t0.id, 34) : '') + '<div><b>' + e(nm) + '</b><span>@' + e(String(nm).toLowerCase()) + '</span></div><em class="ok">copying</em></div><span class="ob-arrow">→</span>' +
        '<div class="ob-who">' + UI.uAv(UI.user, 34) + '<div><b>you</b><span>$25 per buy · sells with them</span></div></div></div>' +
        '<div class="ob-feed"><div class="l1"><time>' + hh(now) + '</time>' + (t0 ? U.av(t0.id, 18) : '') + '<span><b>' + e(nm) + '</b> buys <b>' + e(sym) + '</b> · $1.0k</span></div>' +
        '<div class="l2"><time>' + hh(t2) + '</time>' + UI.uAv(UI.user, 18) + '<span><b>you</b> are in · $25.00</span><em class="ok">seconds later</em></div></div>');
    }
    const fav = tr.slice(0, 2).map((t) => '<span class="ob-fv">' + U.av(t.id, 22) + '<b>' + e(UI.tName(t)) + '</b>' + UI.star('t', t.id, 13) + '</span>').join('') + (c0 ? '<span class="ob-fv">' + U.tl(c0, 22, true) + '<b>' + e(c0.sym) + '</b>' + UI.star('c', c0.id, 13) + '</span>' : '');
    return card('', 'favourite coins and traders. follow them in your inbox.', 'tap ★ on any coin or trader. every buy, sell and thesis they post lands in your inbox, with a one-tap buy right there.',
      '<div class="ob-chips2 fv">' + fav + '</div><div class="ob-inbox"><div class="row1"><span class="ib">inbox</span>' + (t0 ? U.av(t0.id, 20) : '') + '<b>' + e(t0 ? UI.tName(t0) : 'ninety') + '</b><em class="ok">buy</em></div>' +
      '<div class="row2">' + (c0 ? U.tl(c0, 20, true) + '<b>' + e(c0.sym) + '</b><span class="dim">' + U.usd(c0.mcap) + '</span>' : '') + '<span class="sp"></span><span class="zap">' + U.zapSvg + '</span><span class="buy">buy ' + e(c0 ? c0.sym : '') + '</span></div></div>');
  }

  UI.onboard = (then, opts) => {
    opts = opts || {};
    const u = UI.user; if (!u) return UI.login(() => UI.onboard(then, opts));
    let step = opts.step != null ? opts.step : opts.topup ? 1 : -3, done = false; // -3..-1 how copy works · 0 profile · 1 deposit · 2 all set
    // step 1 · make it yours: name (= invite code) and profile picture
    const defName = () => { let n = (String(u.handle || '').replace(/^@/, '') || String(u.email || '').split('@')[0] || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32); if (n.length < 3) n = 'trader' + (1000 + Math.floor(Math.random() * 9000)); return n; };
    const roll = (keep) => { const out = keep != null && typeof keep === 'number' ? [keep] : []; while (out.length < 6) { const i = Math.floor(Math.random() * U.AVBG.length); if (!out.includes(i)) out.push(i); } return out; };
    const pf = { name: u.name || defName(), pfp: u.pfp != null ? u.pfp : U.avIdx(UI.uSeed(u)) };
    pf.picks = roll(pf.pfp);
    const A = {}; // chain id → address result for this window
    const m = UI.modal('', 'ob');
    const finish = () => {
      if (done) return; done = true; U.save('ob:' + u.id, true); mo.disconnect(); window.removeEventListener('fomo:deposit', onDep);
      if (then) setTimeout(then, 0);
    };
    const mo = new MutationObserver(() => { if (!m.isConnected) finish(); });
    mo.observe(document.getElementById('layer'), { childList: true });
    const load = () => {
      const c = chain(st.chain), k = coin(c, st.coin);
      if (mode() === 'off' || A[c.id] !== undefined) return;
      A[c.id] = depositAddr(c, k).then((r) => { A[c.id] = r; }, (err) => { A[c.id] = { err: String(err && err.message || err).slice(0, 80) }; }).then(() => { if (!done && step === 1) render(); });
    };
    const addrNow = () => { const r = A[chain(st.chain).id]; return r && typeof r.then !== 'function' ? r : (r === null ? null : undefined); };
    const render = () => {
      if (step < 0) { m.innerHTML = intro(step + 3); return; }
      if (step === 0) {
        const opt = (v) => '<button type="button" class="pf-o' + (v === pf.pfp ? ' on' : '') + '" data-pfp="' + (typeof v === 'number' ? v : 'up') + '" aria-label="avatar">' + UI.pfpHtml(v, 40) + '</button>';
        m.innerHTML = '<div class="ob-head">' + dots(3, 6) + '<button type="button" class="mx" data-x aria-label="close">' + U.closeIc + '</button></div><div class="ob-body"><span class="tag ob-tag">step 1 · make it yours</span>' +
          '<div class="ob-t"><b>your name and your mark.</b><span>they show on your pnl cards, your invite link, everywhere you show up.</span></div>' +
          '<div class="pf-row"><span class="pf-big">' + UI.pfpHtml(pf.pfp, 84) + '</span><div class="pf-col"><span class="dim">profile picture</span><div class="pf-picks">' + (typeof pf.pfp === 'string' ? opt(pf.pfp) : '') + pf.picks.map(opt).join('') +
          '<label class="pf-up" title="upload your own" aria-label="upload a picture"><input type="file" accept="image/*" hidden data-up><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg></label><button type="button" class="pf-sh" data-shuffle>shuffle</button></div></div></div>' +
          '<label class="pf-name"><span class="dim">name · your invite code, <b id="pfCode">' + e(pf.name) + '</b></span><input id="pfName" value="' + e(pf.name) + '" maxlength="32" autocomplete="off" spellcheck="false" autocapitalize="off"></label><span class="dim pf-hint" id="pfHint">' + nameHint(pf.name) + '</span></div>' +
          '<div class="ob-foot"><button type="button" class="btn ghost ob-back" data-back>back</button><button type="button" class="btn lg ob-next" data-pnext>next</button></div>';
      } else if (step === 1) {
        const fresh = mode() === 'personal' && !U.load('depMade:' + u.id, false);
        if (!fresh) load();
        const a = fresh ? 'create' : addrNow();
        m.innerHTML = '<div class="ob-head">' + (opts.topup ? '<b class="ob-ht">deposit</b>' : dots(4, 6)) + '<button type="button" class="mx" data-x aria-label="close">' + U.closeIc + '</button></div><div class="ob-body">' +
          (opts.topup ? '' : '<span class="tag ob-tag">step 2 · fund your copy wallet</span>') +
          '<div class="ob-t"><b>deposit to start copying.</b><span>your deposit is the cash your copies and buys run on. start small, you can top up any time from the sidebar.</span></div>' +
          '<div class="seg dp-tabs" role="tablist">' + [['crypto', ic(TK.usdc, 15) + 'crypto'], ['card', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>card'], ['cash', '<svg viewBox="0 0 24 24" width="15" height="15"><rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="#00d54b"/><path d="M13.4 7.4l.4-1.4h-1.6l-.3 1.2c-1.9.2-3.1 1.2-3.1 2.5 0 1.6 1.5 2.1 3 2.5 1.3.3 1.9.6 1.9 1.2 0 .6-.7 1-1.8 1-1 0-2-.4-2.6-1.1l-1.1 1.1c.7.8 1.7 1.3 2.8 1.4l-.3 1.2h1.6l.3-1.2c2-.2 3.2-1.3 3.2-2.7 0-1.6-1.4-2.2-3-2.5-1.3-.3-1.9-.5-1.9-1.1 0-.5.6-.9 1.6-.9.8 0 1.6.3 2.1.8l1-1.1c-.6-.5-1.3-.9-2.2-1z" fill="#fff"/></svg>cash app']].map((t) => '<button type="button" role="tab" data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '" aria-selected="' + (st.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>' +
          '<div class="dp-body">' + (st.tab === 'crypto' ? cryptoBody(a) : st.tab === 'card' ? cardBody() : cashBody()) + '</div></div>' +
          '<div class="ob-foot">' + (opts.topup ? '<span></span>' : '<button type="button" class="btn ghost ob-back" data-back>back</button>') + '<button type="button" class="btn lg ob-next" data-next>' + (opts.topup ? 'done' : 'skip for now') + '</button></div>';
        paintWatch();
        if (st.tab === 'crypto' && a && a.address && !a.shared) baseline(a.address);
      } else {
        m.innerHTML = '<div class="ob-head">' + dots(5, 6) + '<button type="button" class="mx" data-x aria-label="close">' + U.closeIc + '</button></div><div class="ob-body"><span class="tag ob-tag">you’re in</span>' +
          '<div class="ob-t"><b>you’re all set.</b><span>pick a trader to copy, or look around first: deposits and copies are one tap away in the sidebar.</span></div>' +
          '<span class="dim ob-q">how did you find fomo+?</span><div class="ob-chips">' + ['x (twitter)', 'youtube', 'tiktok', 'instagram', 'telegram', 'discord', 'reddit', 'friend / referral', 'other'].map((x) => '<button type="button" data-src="' + x + '" class="' + (st.src === x ? 'on' : '') + '">' + x + '</button>').join('') + '</div></div>' +
          '<div class="ob-foot"><button type="button" class="btn ghost ob-back" data-back>back</button><button type="button" class="btn lg ob-next" data-done>let’s go</button></div>';
      }
    };
    // with a personal address, remember the balance as soon as it's shown, so a deposit sent before "i've sent" still counts
    const BL = {};
    const baseline = (addr) => {
      const c = chain(st.chain), k = coin(c, st.coin), key = c.id + ':' + k.s;
      if (!c.rpc || BL[key] !== undefined) return;
      BL[key] = -1; balanceOf(c, k, addr).then((v) => { BL[key] = v; }).catch(() => { BL[key] = undefined; });
    };
    const onDep = () => { if (step === 1 && !opts.topup) setTimeout(() => { if (!done) { step = 2; render(); } }, 1600); };
    window.addEventListener('fomo:deposit', onDep);
    const tick = setInterval(() => { if (done) return clearInterval(tick); const el = m.querySelector('#caLeft'); if (el && CA.inv) { const ms = CA.inv.expiresAt - Date.now(); el.textContent = left(ms); if (ms <= 0) { CA.inv = null; render(); } } }, 1000);
    render();

    m.addEventListener('click', (ev) => {
      const t = ev.target;
      const tab = t.closest('[data-tab]'); if (tab) { st.tab = tab.dataset.tab; st.sentForm = false; render(); return; }
      const trig = t.closest('[data-dd]');
      if (trig) { const menu = trig.nextElementSibling, open = menu.hidden; m.querySelectorAll('.dp-menu').forEach((x) => { x.hidden = true; x.previousElementSibling.setAttribute('aria-expanded', 'false'); }); menu.hidden = !open; trig.setAttribute('aria-expanded', open); return; }
      const ch = t.closest('[data-ch]'); if (ch) { st.chain = ch.dataset.ch; st.sentForm = false; const c = chain(st.chain); if (!c.coins.some((x) => x.s === st.coin)) st.coin = c.coins[0].s; render(); return; }
      const cn = t.closest('[data-coin]'); if (cn) { st.coin = cn.dataset.coin; render(); return; }
      if (!t.closest('.dp-drop')) m.querySelectorAll('.dp-menu').forEach((x) => { x.hidden = true; });
      const cp = t.closest('[data-copyaddr]');
      if (cp) { navigator.clipboard && navigator.clipboard.writeText(cp.dataset.copyaddr).then(() => { cp.innerHTML = '✓ copied'; setTimeout(() => { if (cp.isConnected) cp.innerHTML = U.copyIc + 'copy address'; }, 1600); }); return; }
      if (t.closest('[data-sent]')) {
        const c = chain(st.chain), k = coin(c, st.coin), a = addrNow(), key = c.id + ':' + k.s;
        if (!a || !a.address) return;
        if (a.shared) { st.sentForm = true; render(); const i = m.querySelector('#dpTx'); if (i) i.focus(); return; }
        if (!c.rpc) { UI.toast('thanks, it shows in your balance once fomo+ secure storage confirms it', 'ok', 5000); return; }
        const go = (base) => { U.save('depWatch', { chain: c.id, coin: k.s, addr: a.address, base: base || 0, until: Date.now() + 6 * 36e5 }); watchLoop(); UI.toast('got it, watching for your deposit', 'ok'); };
        if (BL[key] != null && BL[key] >= 0) go(BL[key]); else balanceOf(c, k, a.address).then((v) => go(v || 0)).catch(() => go(0));
        return;
      }
      const card = t.closest('[data-card]');
      if (card && !mpOn()) { region(m, 'paying by card'); return; }
      if (card) { window.open('/terminal/card?chain=' + encodeURIComponent(card.dataset.card) + '&amt=' + encodeURIComponent(st.amt), '_blank', 'noopener'); return; }
      const am = t.closest('[data-amt]'); if (am) { st.amt = +am.dataset.amt; render(); return; }
      if (t.closest('[data-sheetx]')) { t.closest('.dp-sheet').remove(); return; }
      if (t.closest('[data-howsol]')) { howSol(m); return; }
      if (t.closest('[data-gosol]')) { st.tab = 'crypto'; st.chain = 'solana'; st.coin = 'sol'; st.sentForm = false; if (mode() === 'personal') U.save('depMade:' + u.id, true); render(); return; }
      const cv = t.closest('[data-caview]'); if (cv) { CA.view = cv.dataset.caview; render(); return; }
      if (t.closest('[data-cachange]')) { CA.inv = null; render(); return; }
      const cb = t.closest('[data-cash]');
      if (cb) {
        if (!caOn()) { region(m, 'cash app'); return; }
        if (!(st.amt >= 5 && st.amt <= 500)) { UI.toast('cash app payments are $5 to $500', 'bad'); return; }
        const c = chain('solana'), k = coin(c, 'usdc'); cb.disabled = true; cb.textContent = 'creating your invoice…';
        depositAddr(c, k).then((a) => { if (!a || !a.address) throw new Error('no deposit address');
          return tokenP().then((tk) => fetch(CFG().cashapp.invoiceEndpoint, { method: 'POST', headers: hdrs(tk, true), body: JSON.stringify({ amount: st.amt, chain: 'solana', coin: 'usdc', address: a.address, user: u.id }) }))
            .then((r) => { if (!r.ok) throw new Error('invoice service answered ' + r.status); return r.json(); })
            .then((j) => { if (!j.invoice) throw new Error('no invoice returned'); CA.inv = { invoice: String(j.invoice).replace(/^lightning:/i, ''), amount: st.amt, receive: j.receive, expiresAt: j.expiresAt ? +new Date(j.expiresAt) : Date.now() + 864e5 };
              if (!a.shared && c.rpc) balanceOf(c, k, a.address).catch(() => 0).then((base) => { U.save('depWatch', { chain: 'solana', coin: 'usdc', addr: a.address, base: base || 0, until: Date.now() + 6 * 36e5 }); watchLoop(); });
              render(); }); })
          .catch((err) => { UI.toast('cash app isn’t available right now: ' + e(String(err && err.message || err).slice(0, 70)), 'bad'); if (cb.isConnected) { cb.disabled = false; cb.textContent = 'continue to cash app'; } });
        return;
      }
      const src = t.closest('[data-src]'); if (src) { st.src = src.dataset.src; U.save('foundVia', st.src); m.querySelectorAll('[data-src]').forEach((b) => b.classList.toggle('on', b === src)); return; }
      if (t.closest('[data-next]')) { if (opts.topup) UI.closeModal(); else { step = 2; render(); } return; }
      if (t.closest('[data-create]')) { U.save('depMade:' + u.id, true); render(); return; }
      if (t.closest('[data-inext]')) { step++; render(); return; }
      if (t.closest('[data-back]')) { step = Math.max(-3, step - 1); st.sentForm = false; render(); return; }
      const pk = t.closest('[data-pfp]'); if (pk) { if (pk.dataset.pfp !== 'up') pf.pfp = +pk.dataset.pfp; render(); return; }
      if (t.closest('[data-shuffle]')) { pf.picks = roll(); pf.pfp = pf.picks[0]; render(); return; }
      if (t.closest('[data-pnext]')) {
        if (!/^[a-z0-9_]{3,32}$/.test(pf.name) || taken(pf.name)) { const h = m.querySelector('#pfHint'); h.classList.add('down'); m.querySelector('#pfName').focus(); return; }
        const prof = { name: pf.name, pfp: pf.pfp }; U.save('prof:' + u.id, prof);
        UI.user = Object.assign({}, UI.user, prof); U.save('user', UI.user); UI.renderAccount();
        step = 1; render(); return;
      }
      if (t.closest('[data-done]')) { UI.closeModal(); return; }
    });
    // shared address: verify the pasted transaction on-chain, then report it so the deposit is credited to this account
    m.addEventListener('submit', (ev) => {
      if (!ev.target.matches('[data-txf]')) return;
      ev.preventDefault();
      const c = chain(st.chain), k = coin(c, st.coin), a = addrNow(), tx = m.querySelector('#dpTx').value.trim(), msg = m.querySelector('#dpTxMsg'), btn = ev.target.querySelector('button');
      const say = (s, cls) => { msg.textContent = s; msg.className = 'dim dp-center ' + (cls || ''); };
      if (!txOk(c, tx)) return say('that doesn’t look like a ' + c.n + ' transaction hash', 'down');
      const used = U.load('depTx', []); if (used.includes(tx)) return say('this deposit was already reported', 'down');
      btn.disabled = true; say('checking ' + c.n + '…');
      verifyTx(c, k, a.address, tx).catch(() => undefined).then((amt) => {
        if (amt === 0) throw new Error('no ' + k.s + ' to the fomo+ address in that transaction yet. if it’s still confirming, try again in a minute.');
        say('found it, crediting your account…');
        return claim({ chain: c.id, coin: k.s, amount: amt == null ? null : amt, tx, address: a.address }).then(() => amt);
      }).then((amt) => {
        U.save('depTx', used.concat(tx).slice(-50));
        const s = amt ? fmtAmt(amt, k.s) : k.s.toUpperCase();
        say('deposit confirmed · ' + s + ' on ' + c.n, 'up'); UI.toast('deposit confirmed: ' + s + ' on ' + c.n, 'ok', 7000);
        window.dispatchEvent(new CustomEvent('fomo:deposit', { detail: { chain: c.id, coin: k.s, amount: amt, tx } }));
      }).catch((err) => { btn.disabled = false; say(String(err && err.message || err).slice(0, 140), 'down'); });
    });
    m.addEventListener('input', (ev) => {
      if (ev.target.id !== 'pfName') return;
      const v = ev.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32); if (v !== ev.target.value) ev.target.value = v;
      pf.name = v; m.querySelector('#pfCode').textContent = v || '…'; const h = m.querySelector('#pfHint'); h.innerHTML = nameHint(v); h.className = 'dim pf-hint ' + (v.length < 3 ? (v.length ? 'down' : '') : taken(v) ? 'down' : 'up');
    });
    m.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'pfName') m.querySelector('[data-pnext]').click(); });
    // upload your own picture: cropped square and shrunk in the browser, kept with the profile
    m.addEventListener('change', (ev) => {
      if (!ev.target.matches('[data-up]') || !ev.target.files[0]) return;
      const f = ev.target.files[0]; if (!/^image\//.test(f.type)) return UI.toast('pick an image file', 'bad');
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => { const S = 160, c = document.createElement('canvas'); c.width = c.height = S; const k = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S); URL.revokeObjectURL(url); pf.pfp = c.toDataURL('image/jpeg', .85); render(); };
      img.onerror = () => { URL.revokeObjectURL(url); UI.toast('couldn’t read that image', 'bad'); };
      img.src = url;
    });
    m.addEventListener('input', (ev) => { if (ev.target.id === 'dpAmt') { st.amt = Math.max(0, +ev.target.value.replace(/[^0-9.]/g, '') || 0); m.querySelectorAll('[data-amt]').forEach((b) => b.classList.toggle('on', +b.dataset.amt === st.amt)); } });
  };
  // ---------------------------------------------------------------- /terminal/card · pay by card on moonpay
  // opened in a new tab from the deposit window. moonpay sends usdc straight to the user's fomo+ deposit address;
  // externalCustomerId carries the fomo+ account id so the backend can match moonpay's webhook to the account.
  UI.cardPage = {
    title: 'pay by card', nav: '',
    render() { return '<div class="loginpage"><div class="lp-card cp-card" id="cpBox"></div><p class="lp-fine">card payments are processed by moonpay. fomo+ never sees your card details.</p></div>'; },
    mount(root) {
      const box = root.querySelector('#cpBox'), q = new URLSearchParams(location.search);
      const cs = { chain: MP[q.get('chain')] ? q.get('chain') : 'solana', amt: Math.max(20, Math.min(10000, +q.get('amt') || 100)) };
      const head = '<div class="cp-k"><b>fomo+</b> · pay by card</div><h2 class="cp-h">pay by card on moonpay</h2>';
      const paint = () => {
        if (!box.isConnected) return;
        const u = UI.user;
        if (!u) {
          box.innerHTML = head + '<p class="cp-s">log in with the same account you use on fomo+.</p><button type="button" class="btn lg dp-block dp-white" data-cptg>log in with telegram</button><button type="button" class="cp-alt" data-cpother>other ways to log in</button>';
          return;
        }
        if (!mpOn()) { box.innerHTML = '<div class="rg"><span class="rg-ic">' + CLOCK + '</span><b>coming soon to your region!</b><p>paying by card isn’t available in your region yet. we’re working on adding more options. you can deposit sol right now from any wallet or exchange.</p><a class="btn lg dp-block dp-white" href="/terminal?deposit=sol">deposit sol instead</a></div>'; return; }
        box.innerHTML = head + '<p class="cp-s">signed in as <b>' + e(UI.uName(u)) + '</b> · usdc lands in your fomo+ balance a few minutes after you pay.</p>' +
          '<div class="dp-amt"><span>$</span><input inputmode="decimal" id="cpAmt" value="' + cs.amt + '" aria-label="amount in usd"><em>usd</em></div>' +
          '<div class="dp-presets">' + [50, 100, 250, 500].map((v) => '<button type="button" data-cpamt="' + v + '" class="' + (cs.amt === v ? 'on' : '') + '">$' + v + '</button>').join('') + '</div>' +
          '<div class="cp-net"><span class="dim">receive usdc on</span><div class="cp-nets">' + Object.keys(MP).map((id) => '<button type="button" data-cpch="' + id + '" class="' + (cs.chain === id ? 'on' : '') + '">' + ic(LG[id], 16) + chain(id).n + '</button>').join('') + '</div></div>' +
          '<button type="button" class="btn lg dp-block dp-white" data-cpgo>continue to moonpay</button><span class="dim dp-center" id="cpMsg">minimum $20 · you’ll confirm the final amount on moonpay</span>' +
          '<button type="button" class="cp-alt" data-cpout>not you? switch account</button>';
      };
      const go = (btn) => {
        const c = chain(cs.chain), k = coin(c, 'usdc'), msg = box.querySelector('#cpMsg'), M = CFG().moonpay;
        if (!(cs.amt >= 20)) { msg.textContent = 'the minimum card payment is $20'; msg.className = 'dim dp-center down'; return; }
        btn.disabled = true; btn.textContent = 'opening moonpay…';
        depositAddr(c, k).then((a) => {
          if (!a || !a.address) throw new Error('no deposit address for ' + c.n);
          const qs = new URLSearchParams({ apiKey: M.apiKey, currencyCode: MP[c.id], walletAddress: a.address, baseCurrencyCode: 'usd', baseCurrencyAmount: String(cs.amt), externalCustomerId: UI.user.id, colorCode: '#5b5df2', theme: 'dark', redirectURL: location.origin + '/terminal?deposit=card' });
          if (UI.user.email) qs.set('email', UI.user.email);
          const url = (M.base || 'https://buy.moonpay.com') + '?' + qs.toString();
          // live moonpay keys need the url signed with the moonpay secret key, which only your backend holds
          const signed = M.signEndpoint ? tokenP().then((t) => fetch(M.signEndpoint, { method: 'POST', headers: hdrs(t, true), body: JSON.stringify({ url }) })).then((r) => { if (!r.ok) throw new Error('signing service answered ' + r.status); return r.json(); }).then((j) => url + '&signature=' + encodeURIComponent(j.signature)) : Promise.resolve(url);
          return signed.then((href) => {
            if (!a.shared && c.rpc) balanceOf(c, k, a.address).catch(() => 0).then((base) => U.save('depWatch', { chain: c.id, coin: 'usdc', addr: a.address, base: base || 0, until: Date.now() + 6 * 36e5 }));
            setTimeout(() => { location.href = href; }, 150);
          });
        }).catch((err) => { btn.disabled = false; btn.textContent = 'continue to moonpay'; msg.textContent = 'couldn’t open moonpay: ' + String(err && err.message || err).slice(0, 90); msg.className = 'dim dp-center down'; });
      };
      box.addEventListener('click', (ev) => {
        const t = ev.target;
        if (t.closest('[data-cptg]')) { const b = t.closest('[data-cptg]'); b.disabled = true; b.textContent = 'opening telegram…'; UI.authLoad().then((A) => A.telegram()).catch(() => UI.login(paint)).finally(() => setTimeout(() => { if (b.isConnected) { b.disabled = false; b.textContent = 'log in with telegram'; } }, 4000)); return; }
        if (t.closest('[data-cpother]')) { UI.login(paint); return; }
        if (t.closest('[data-cpout]')) { UI.logout(); setTimeout(paint, 50); return; }
        const am = t.closest('[data-cpamt]'); if (am) { cs.amt = +am.dataset.cpamt; paint(); return; }
        const ch = t.closest('[data-cpch]'); if (ch) { cs.chain = ch.dataset.cpch; paint(); return; }
        const g = t.closest('[data-cpgo]'); if (g) go(g);
      });
      box.addEventListener('input', (ev) => { if (ev.target.id === 'cpAmt') { cs.amt = +ev.target.value.replace(/[^0-9.]/g, '') || 0; box.querySelectorAll('[data-cpamt]').forEach((b) => b.classList.toggle('on', +b.dataset.cpamt === cs.amt)); } });
      const onAuth = (ev) => { if (!box.isConnected) return window.removeEventListener('fomo:auth', onAuth); if (ev.detail.type === 'login' || ev.detail.type === 'state') setTimeout(paint, 30); };
      window.addEventListener('fomo:auth', onAuth);
      paint();
    }
  };
  UI.deposit = () => UI.onboard(null, { topup: true });
  setTimeout(() => { const q = new URLSearchParams(location.search).get('deposit'); if (q === 'sol' && UI.user) { st.chain = 'solana'; st.coin = 'sol'; st.tab = 'crypto'; UI.deposit(); history.replaceState(null, '', location.pathname); } }, 1200);
  UI.G.deposit = () => UI.deposit();
})();
