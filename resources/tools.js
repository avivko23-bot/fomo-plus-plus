/* Fomo+ resources · the calculators and live tools. Each <section class="tool" data-tool="kind"> gets the block below with that kind. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const num = (id) => { const el = $(id); if (!el) return NaN; const v = parseFloat(String(el.value).replace(/[, $%]/g, '')); return isFinite(v) ? v : NaN; };
  const ok = (...v) => v.every((x) => isFinite(x));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // number formatting: small prices keep their significant digits
  function usd(v, o) {
    o = o || {};
    if (!isFinite(v)) return '—';
    const s = v < 0 ? '−' : (o.sign && v > 0 ? '+' : ''), a = Math.abs(v);
    let t;
    if (a >= 1e9 && o.short !== false) t = (a / 1e9).toFixed(2) + 'b';
    else if (a >= 1e6 && o.short !== false) t = (a / 1e6).toFixed(2) + 'm';
    else if (a >= 1000) t = a.toLocaleString('en-US', { maximumFractionDigits: 0 });
    else if (a >= 1) t = a.toFixed(2);
    else if (a === 0) t = '0.00';
    else t = a.toPrecision(4).replace(/0+$/, '').replace(/\.$/, '');
    return s + '$' + t;
  }
  const pct = (v, d, sign) => isFinite(v) ? ((v < 0 ? '−' : (sign !== false && v > 0 ? '+' : '')) + Math.abs(v).toFixed(d == null ? 2 : d) + '%') : '—';
  const qty = (v) => !isFinite(v) ? '—' : v >= 1e9 ? (v / 1e9).toFixed(2) + 'b' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'm' : v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
  function set(id, text, tone) { const el = $(id); if (!el) return; el.textContent = text; el.classList.toggle('up', tone > 0); el.classList.toggle('dn', tone < 0); }
  function live(root, ids, fn) { ids.forEach((id) => { const el = $(id); if (el) { el.addEventListener('input', fn); el.addEventListener('change', fn); } }); fn(); }

  async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }
  const HL = 'https://api.hyperliquid.xyz/info', DX = 'https://api.dexscreener.com';

  const K = {};

  K.profit = (root) => live(root, ['pAmt', 'pBuy', 'pSell', 'pFee'], () => {
    const amt = num('pAmt'), buy = num('pBuy'), sell = num('pSell'), fee = (num('pFee') || 0) / 100;
    if (!ok(amt, buy, sell) || buy <= 0 || amt <= 0 || fee >= 1) { ['oProfit', 'oRet', 'oVal', 'oCoins', 'oBe'].forEach((i) => set(i, '—')); return; }
    const coins = amt * (1 - fee) / buy, back = coins * sell * (1 - fee), p = back - amt;
    set('oProfit', usd(p, { sign: true, short: false }), Math.sign(p)); set('oRet', pct(p / amt * 100), Math.sign(p));
    set('oVal', usd(back, { short: false })); set('oCoins', qty(coins)); set('oBe', usd(buy / Math.pow(1 - fee, 2)));
  });

  K.leverage = (root) => live(root, ['lMargin', 'lLev', 'lEntry', 'lSide', 'lExit', 'lMmr'], () => {
    const m = num('lMargin'), lev = num('lLev'), en = num('lEntry'), ex = num('lExit'), mmr = (num('lMmr') || 0) / 100, long = $('lSide').value === 'long';
    if (!ok(m, lev, en) || m <= 0 || lev <= 0 || en <= 0) { ['oSize', 'oQty', 'oLiq', 'oDist', 'oPnl', 'oRoe'].forEach((i) => set(i, '—')); return; }
    const size = m * lev, q = size / en;
    const liq = long ? en * (1 - 1 / lev + mmr) : en * (1 + 1 / lev - mmr);
    set('oSize', usd(size, { short: false })); set('oQty', qty(q));
    if (long && liq <= 0) { set('oLiq', 'none at this leverage'); set('oDist', '—'); }
    else { set('oLiq', usd(liq)); set('oDist', pct(Math.abs(liq - en) / en * 100, 2, false)); }
    if (isFinite(ex) && ex > 0) {
      const p = (long ? ex - en : en - ex) * q;
      const capped = Math.max(p, -m);
      set('oPnl', usd(capped, { sign: true, short: false }) + (p < -m ? ' (liquidated)' : ''), Math.sign(capped)); set('oRoe', pct(capped / m * 100), Math.sign(capped));
    } else { set('oPnl', '—'); set('oRoe', '—'); }
  });

  K.size = (root) => live(root, ['sAcct', 'sRisk', 'sEntry', 'sStop'], () => {
    const a = num('sAcct'), r = num('sRisk') / 100, en = num('sEntry'), st = num('sStop');
    if (!ok(a, r, en, st) || a <= 0 || en <= 0 || st <= 0 || st === en) { ['oRisk', 'oStop', 'oPos', 'oQty', 'oLev'].forEach((i) => set(i, '—')); if (ok(a, r)) set('oRisk', usd(a * r, { short: false })); return; }
    const risk = a * r, dist = Math.abs(en - st) / en, pos = risk / dist;
    set('oRisk', usd(risk, { short: false })); set('oStop', pct(dist * 100, 2, false) + (st < en ? ' below (long)' : ' above (short)'));
    set('oPos', usd(pos, { short: false })); set('oQty', qty(pos / en)); set('oLev', pos > a ? (pos / a).toFixed(1) + 'x' : 'none (1x)');
  });

  K.dca = (root) => {
    const rows = $('dRows'); let n = 0;
    const add = (amt, price) => {
      n++;
      const d = document.createElement('div'); d.className = 'drow';
      d.innerHTML = '<span class="n">#' + n + '</span><div class="f"><label>spent ($)</label><input type="number" inputmode="decimal" step="any" class="da" value="' + (amt || '') + '"></div>' +
        '<div class="f"><label>price ($)</label><input type="number" inputmode="decimal" step="any" class="dp" value="' + (price || '') + '"></div><button type="button" class="x" aria-label="remove this buy">×</button>';
      d.querySelector('.x').addEventListener('click', () => { if (rows.children.length > 1) { d.remove(); renum(); calc(); } });
      d.querySelectorAll('input').forEach((i) => i.addEventListener('input', calc));
      rows.appendChild(d);
    };
    const renum = () => { [...rows.children].forEach((r, i) => { r.querySelector('.n').textContent = '#' + (i + 1); }); n = rows.children.length; };
    const calc = () => {
      let spent = 0, coins = 0;
      rows.querySelectorAll('.drow').forEach((r) => { const a = parseFloat(r.querySelector('.da').value), p = parseFloat(r.querySelector('.dp').value); if (a > 0 && p > 0) { spent += a; coins += a / p; } });
      const now = num('dNow');
      set('oSpent', spent ? usd(spent, { short: false }) : '—'); set('oCoins', coins ? qty(coins) : '—'); set('oAvg', coins ? usd(spent / coins) : '—');
      if (coins && now > 0) { const v = coins * now, p = v - spent; set('oVal', usd(v, { short: false })); set('oPnl', usd(p, { sign: true, short: false }) + ' (' + pct(p / spent * 100) + ')', Math.sign(p)); }
      else { set('oVal', '—'); set('oPnl', '—'); }
    };
    add(500, 0.012); add(300, 0.0075); add(200, 0.0051);
    $('dAdd').addEventListener('click', () => { add(); calc(); rows.lastElementChild.querySelector('input').focus(); });
    $('dNow').addEventListener('input', calc); calc();
  };

  K.mcap = (root) => live(root, ['mBag', 'mNow', 'mTo'], () => {
    const bag = num('mBag'), now = num('mNow'), to = num('mTo'), tb = $('mTbl').tBodies[0];
    if (!ok(bag, now) || now <= 0) { set('oMult', '—'); set('oBag', '—'); tb.innerHTML = ''; return; }
    if (to > 0) { const x = to / now; set('oMult', (x >= 10 ? Math.round(x).toLocaleString('en-US') : x.toFixed(2)) + 'x', Math.sign(x - 1)); set('oBag', usd(bag * x, { short: false }), Math.sign(x - 1)); }
    else { set('oMult', '—'); set('oBag', '—'); }
    const caps = [1e6, 5e6, 1e7, 5e7, 1e8, 5e8, 1e9, 1e10].filter((c) => c > now * 1.05).slice(0, 7);
    tb.innerHTML = caps.map((c) => { const x = c / now; return '<tr><td><b>' + usd(c) + '</b></td><td class="r">' + (x >= 10 ? Math.round(x).toLocaleString('en-US') : x.toFixed(1)) + 'x</td><td class="r">' + usd(bag * x, { short: false }) + '</td></tr>'; }).join('');
  });

  K.copy = (root) => live(root, ['cSize', 'cTrades', 'cWin', 'cAw', 'cAl', 'cFee'], () => {
    const s = num('cSize'), n = num('cTrades'), w = num('cWin') / 100, aw = num('cAw') / 100, al = num('cAl') / 100, fee = (num('cFee') || 0) / 100;
    if (!ok(s, n, w, aw, al) || s <= 0 || n <= 0 || w < 0 || w > 1) { ['oRes', 'oPer', 'oBe', 'oPf'].forEach((i) => set(i, '—')); return; }
    const per = s * (w * aw - (1 - w) * al - fee), tot = per * n;
    set('oRes', usd(tot, { sign: true, short: false }), Math.sign(tot)); set('oPer', usd(per, { sign: true, short: false }), Math.sign(per));
    const be = (aw + al) > 0 ? (al + fee) / (aw + al) : NaN;
    set('oBe', !isFinite(be) ? '—' : be > 1 ? 'not reachable' : pct(be * 100, 1, false), isFinite(be) ? (w >= be ? 1 : -1) : 0);
    const gl = (1 - w) * al + fee, pf = gl > 0 ? (w * aw) / gl : NaN;
    set('oPf', isFinite(pf) ? pf.toFixed(2) : '∞', isFinite(pf) ? Math.sign(pf - 1) : 1);
  });

  K.funding = (root) => {
    const calc = () => {
      const r = num('fRate') / 100, size = num('fSize'), h = num('fHours'), long = $('fSide').value === 'long';
      if (!ok(r, size, h)) { ['oPay', 'oDay', 'oApr'].forEach((i) => set(i, '—')); return; }
      const pay = size * r * h * (long ? -1 : 1), day = size * r * 24 * (long ? -1 : 1);
      set('oPay', (pay < 0 ? 'you pay ' : 'you receive ') + usd(Math.abs(pay), { short: false }), Math.sign(pay));
      set('oDay', usd(day, { sign: true, short: false }), Math.sign(day)); set('oApr', pct(r * 24 * 365 * 100, 1));
    };
    live(root, ['fRate', 'fSize', 'fHours', 'fSide'], calc);
    let all = [];
    const tb = $('fTbl').tBodies[0], find = $('fFind'), stat = $('fStat');
    const paint = () => {
      const q = find.value.trim().toUpperCase();
      const l = all.filter((x) => !q || x.n.includes(q));
      tb.innerHTML = l.slice(0, q ? 60 : 40).map((x) => '<tr data-pick="' + esc(x.n) + '"><td><b>' + esc(x.n) + '</b></td><td class="r">' + usd(x.px) + '</td><td class="r ' + (x.f > 0 ? 'up' : x.f < 0 ? 'dn' : '') + '">' + (x.f * 100).toFixed(4) + '%</td><td class="r">' + pct(x.f * 24 * 365 * 100, 1) + '</td><td class="r">' + usd(x.oi) + '</td></tr>').join('') ||
        '<tr><td colspan="5" class="note">no market matches “' + esc(q) + '”.</td></tr>';
    };
    tb.addEventListener('click', (ev) => {
      const tr = ev.target.closest('tr[data-pick]'); if (!tr) return;
      const x = all.find((m) => m.n === tr.dataset.pick); if (!x) return;
      $('fRate').value = +(x.f * 100).toFixed(6); calc(); $('fRate').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    find.addEventListener('input', paint);
    const load = async () => {
      try {
        const [meta, ctx] = await post(HL, { type: 'metaAndAssetCtxs' });
        all = meta.universe.map((u, i) => ({ n: u.name, f: +ctx[i].funding, px: +ctx[i].markPx, oi: +ctx[i].openInterest * +ctx[i].markPx, dead: u.isDelisted }))
          .filter((x) => !x.dead && isFinite(x.f)).sort((a, b) => b.oi - a.oi);
        stat.textContent = all.length + ' markets · updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        paint();
      } catch (e) { stat.textContent = 'could not reach hyperliquid right now. the calculator above still works.'; }
    };
    load(); setInterval(() => { if (!document.hidden) load(); }, 60000);
  };

  K.hlwallet = (root) => {
    const form = $('hForm'), inp = $('hAddr'), stat = $('hStat'), out = $('hOut');
    const look = async (addr) => {
      addr = addr.trim();
      if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) { stat.textContent = 'that is not a hyperliquid address: it starts with 0x and has 40 characters after it.'; out.innerHTML = ''; return; }
      stat.textContent = 'reading ' + addr.slice(0, 6) + '…' + addr.slice(-4) + '…'; out.innerHTML = '';
      const u = new URL(location.href); u.searchParams.set('address', addr); history.replaceState(null, '', u);
      try {
        const s = await post(HL, { type: 'clearinghouseState', user: addr });
        const ms = s.marginSummary || {}, ps = (s.assetPositions || []).map((p) => p.position).filter(Boolean);
        const upnl = ps.reduce((a, p) => a + (+p.unrealizedPnl || 0), 0);
        stat.textContent = ps.length ? ps.length + ' open position' + (ps.length === 1 ? '' : 's') + '.' : 'no open perp positions right now.';
        out.innerHTML = '<div class="out"><div class="o"><small>account value</small><b>' + usd(+ms.accountValue, { short: false }) + '</b></div><div class="o"><small>open notional</small><b>' + usd(+ms.totalNtlPos, { short: false }) + '</b></div>' +
          '<div class="o"><small>unrealized pnl</small><b class="' + (upnl > 0 ? 'up' : upnl < 0 ? 'dn' : '') + '">' + usd(upnl, { sign: true, short: false }) + '</b></div><div class="o"><small>withdrawable</small><b>' + usd(+s.withdrawable, { short: false }) + '</b></div></div>' +
          (ps.length ? '<div class="tblw"><table class="tbl"><thead><tr><th>market</th><th>side</th><th class="r">size</th><th class="r">entry</th><th class="r">value</th><th class="r">pnl</th><th class="r">roe</th><th class="r">leverage</th><th class="r">liq. price</th></tr></thead><tbody>' +
            ps.sort((a, b) => Math.abs(+b.positionValue) - Math.abs(+a.positionValue)).map((p) => {
              const sz = +p.szi, pn = +p.unrealizedPnl, roe = +p.returnOnEquity * 100;
              return '<tr><td><b>' + esc(p.coin) + '</b></td><td class="' + (sz > 0 ? 'up' : 'dn') + '">' + (sz > 0 ? 'long' : 'short') + '</td><td class="r">' + qty(Math.abs(sz)) + '</td><td class="r">' + usd(+p.entryPx) + '</td><td class="r">' + usd(+p.positionValue) +
                '</td><td class="r ' + (pn > 0 ? 'up' : pn < 0 ? 'dn' : '') + '">' + usd(pn, { sign: true }) + '</td><td class="r ' + (roe > 0 ? 'up' : roe < 0 ? 'dn' : '') + '">' + pct(roe, 1) + '</td><td class="r">' + (p.leverage ? p.leverage.value + 'x ' + (p.leverage.type === 'cross' ? 'cross' : 'iso') : '—') + '</td><td class="r">' + (p.liquidationPx ? usd(+p.liquidationPx) : '—') + '</td></tr>';
            }).join('') + '</tbody></table></div>' : '');
      } catch (e) { stat.textContent = 'could not reach hyperliquid right now. try again in a moment.'; }
    };
    form.addEventListener('submit', (ev) => { ev.preventDefault(); look(inp.value); });
    const q = new URLSearchParams(location.search).get('address');
    if (q) { inp.value = q; look(q); }
  };

  K.dexpaid = (root) => {
    const form = $('xForm'), q = $('xQ'), ch = $('xChain'), out = $('xOut'), list = $('xList');
    const tok = (icon, name) => '<span class="tok">' + (icon ? '<img src="' + esc(icon) + '" alt="" loading="lazy">' : '<i></i>') + '<b>' + esc(name) + '</b></span>';
    const check = async (chain, addr, label) => {
      out.innerHTML = '<div class="res">checking…</div>';
      try {
        const r = await get(DX + '/orders/v1/' + encodeURIComponent(chain) + '/' + encodeURIComponent(addr));
        const orders = Array.isArray(r) ? r : (r && r.orders) || [];
        const prof = orders.filter((o) => o.type === 'tokenProfile');
        const paid = prof.some((o) => o.status === 'approved');
        const when = paid ? prof.find((o) => o.status === 'approved').paymentTimestamp : null;
        const other = orders.filter((o) => o.type !== 'tokenProfile' && o.status === 'approved').map((o) => o.type.replace(/([A-Z])/g, ' $1').toLowerCase());
        out.innerHTML = '<div class="res ' + (paid ? 'ok' : 'no') + '"><span class="big">' + (paid ? 'dex paid ✓' : prof.length ? 'profile ' + esc(prof[0].status) : 'not dex paid') + '</span><span>' + esc(label || addr) +
          (when ? ' · paid ' + new Date(when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '') + (other.length ? ' · also: ' + esc(other.join(', ')) : '') +
          '</span><a href="https://dexscreener.com/' + encodeURIComponent(chain) + '/' + encodeURIComponent(addr) + '" target="_blank" rel="noopener">open on dexscreener ↗</a></div>';
      } catch (e) { out.innerHTML = '<div class="res no">could not reach dexscreener right now. try again in a moment.</div>'; }
    };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const v = q.value.trim(); if (!v) return;
      const isAddr = /^0x[0-9a-fA-F]{40}$/.test(v) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
      if (isAddr) { if (v.startsWith('0x') && ch.value === 'solana') ch.value = 'base'; return check(ch.value, v); }
      out.innerHTML = '<div class="res">looking for “' + esc(v) + '”…</div>';
      try {
        const r = await get(DX + '/latest/dex/search?q=' + encodeURIComponent(v));
        const seen = new Set(), c = (r.pairs || []).filter((p) => { const k = p.chainId + ':' + p.baseToken.address; if (seen.has(k)) return false; seen.add(k); return true; })
          .sort((a, b) => ((b.liquidity || {}).usd || 0) - ((a.liquidity || {}).usd || 0)).slice(0, 6);
        if (!c.length) { out.innerHTML = '<div class="res no">no coin found for “' + esc(v) + '”. try pasting its address.</div>'; return; }
        out.innerHTML = '<div class="pick">' + c.map((p) => '<button type="button" data-c="' + esc(p.chainId) + '" data-a="' + esc(p.baseToken.address) + '" data-l="' + esc(p.baseToken.symbol) + '">' + tok(p.info && p.info.imageUrl, p.baseToken.symbol + ' · ' + p.baseToken.name) + '<small>' + esc(p.chainId) + ' · liq ' + usd((p.liquidity || {}).usd || 0) + '</small></button>').join('') + '</div>';
        out.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => check(b.dataset.c, b.dataset.a, b.dataset.l)));
      } catch (e) { out.innerHTML = '<div class="res no">could not reach dexscreener right now.</div>'; }
    });
    let kind = 'profiles';
    const load = async () => {
      try {
        const l = await get(DX + (kind === 'profiles' ? '/token-profiles/latest/v1' : '/token-boosts/latest/v1'));
        const rows = (Array.isArray(l) ? l : []).slice(0, 15);
        list.className = '';
        list.innerHTML = rows.length ? '<div class="tblw" style="margin:0"><table class="tbl"><thead><tr><th>coin</th><th>chain</th><th class="r">' + (kind === 'boosts' ? 'boost' : '') + '</th></tr></thead><tbody>' +
          rows.map((t) => '<tr data-pick data-c="' + esc(t.chainId) + '" data-a="' + esc(t.tokenAddress) + '"><td>' + tok(t.icon, (t.description || t.tokenAddress).split('\n')[0].slice(0, 42)) + '</td><td>' + esc(t.chainId) + '</td><td class="r">' + (kind === 'boosts' ? '+' + esc(t.amount || t.totalAmount || '') : '<a href="' + esc(t.url) + '" target="_blank" rel="noopener">view ↗</a>') + '</td></tr>').join('') +
          '</tbody></table></div>' : '<p class="note">nothing new right now.</p>';
        list.querySelectorAll('tr[data-c]').forEach((tr) => tr.addEventListener('click', (ev) => { if (ev.target.closest('a')) return; q.value = tr.dataset.a; check(tr.dataset.c, tr.dataset.a); out.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
      } catch (e) { list.className = 'note'; list.textContent = 'could not reach dexscreener right now.'; }
    };
    root.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.x; root.querySelectorAll('[data-x]').forEach((x) => x.classList.toggle('on', x === b)); list.className = 'note'; list.textContent = 'loading…'; load();
    }));
    load();
    const pre = new URLSearchParams(location.search);
    if (pre.get('address')) { q.value = pre.get('address'); if (pre.get('chain')) ch.value = pre.get('chain'); check(ch.value, q.value); }
  };

  document.querySelectorAll('section.tool[data-tool]').forEach((s) => { const k = K[s.dataset.tool]; if (k) try { k(s); } catch (e) { console.error(e); } });
})();
