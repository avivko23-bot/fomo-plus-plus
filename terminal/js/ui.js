/* Fomo+ terminal · shared ui: handlers, favourites, account + wallet connect, modals, copy/buy flows,
   search palette, hover cards, toasts and the "ask fomo+" assistant. */
(function () {
  'use strict';
  const UI = {};
  window.UI = UI;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  UI.$ = $; UI.$$ = $$;
  const e = U.e;

  // ------------------------------------------------------------------ links to things
  UI.tHref = (t) => '/terminal/t/' + (typeof t === 'string' ? t : t.id);
  UI.cHref = (c) => '/terminal/c/' + c.chain + '/' + c.addr;
  UI.pHref = (p) => '/terminal/p/' + encodeURIComponent(p.sym || p);
  UI.go = (path) => UI.nav && UI.nav(path);
  UI.tName = (t) => t.kind === 'perps' ? U.short(t.addr) : t.name;

  // ------------------------------------------------------------------ click handlers by name: data-h="name" data-v="value"
  UI.h = {};
  UI.reset = () => { UI.h = {}; closeDD(); hideHC(); };
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-h]');
    if (el) { const fn = UI.h[el.dataset.h] || GLOBAL[el.dataset.h]; if (fn) { ev.preventDefault(); ev.stopPropagation(); fn(el.dataset.v, el, ev); return; } }
    const dd = ev.target.closest('.dd > button');
    if (dd) { ev.preventDefault(); const w = dd.parentElement, open = w.classList.contains('open'); closeDD(); if (!open) w.classList.add('open'); return; }
    if (!ev.target.closest('.dd-menu')) closeDD();
  });
  function closeDD() { $$('.dd.open').forEach((d) => d.classList.remove('open')); }
  UI.closeDD = closeDD;

  // controls
  UI.seg = (name, opts, cur) => '<div class="seg" role="tablist">' + opts.map((o) => '<button type="button" role="tab" aria-selected="' + (o[0] === cur) + '" class="' + (o[0] === cur ? 'on' : '') + '" data-h="' + name + '" data-v="' + e(o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
  UI.dd = (name, label, opts, cur, right) => {
    const curO = opts.find((o) => String(o[0]) === String(cur)) || opts[0];
    return '<div class="dd' + (right ? ' r' : '') + '"><button type="button">' + (label ? label + ' ' : '') + '<b>' + curO[1] + '</b>' + U.chev + '</button><div class="dd-menu">' +
      opts.map((o) => '<button type="button" class="' + (String(o[0]) === String(cur) ? 'on' : '') + '" data-h="' + name + '" data-v="' + e(o[0]) + '">' + o[1] + '</button>').join('') + '</div></div>';
  };
  UI.live = (on, what) => '<span class="livetag" title="' + (on ? 'live data, refreshing' : 'live feed unreachable, showing a recent snapshot') + '"><i class="dot' + (on ? '' : ' off') + '"></i>' + (on ? 'live' : 'snapshot') + (what ? ' · ' + what : '') + '</span>';
  UI.sample = (txt) => '<span class="tag demo" title="sample figures until the Fomo+ indexer goes live">' + (txt || 'sample') + '</span>';

  // ------------------------------------------------------------------ toasts
  UI.toast = (msg, kind, ms) => {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms || 2600);
  };

  // ------------------------------------------------------------------ favourites (traders 't', coins 'c')
  let favs = U.load('favs', { t: [], c: [] });
  UI.isFav = (k, id) => favs[k].includes(id);
  UI.star = (k, id, size, extra) => '<button type="button" class="star' + (UI.isFav(k, id) ? ' on' : '') + (extra ? ' ' + extra : '') + '" data-h="fav" data-v="' + k + '|' + e(id) + '" aria-label="favourite" aria-pressed="' + UI.isFav(k, id) + '">' + U.starSvg(size) + '</button>';
  UI.favList = (k) => favs[k].slice();
  const GLOBAL = {
    fav(v) {
      const i = v.indexOf('|'), k = v.slice(0, i), id = v.slice(i + 1);
      const on = !UI.isFav(k, id);
      favs[k] = on ? [id].concat(favs[k]) : favs[k].filter((x) => x !== id);
      U.save('favs', favs);
      $$('.star[data-v="' + CSS.escape(v) + '"]').forEach((s) => { s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
      UI.toast(on ? 'added to favourites' : 'removed from favourites', on ? 'ok' : '', 1600);
      if (UI.onFav) UI.onFav(k, id, on);
    },
    copy(v) { UI.copyModal(v); },
    buy(v) { UI.buyModal(v); },
    signin() { UI.login(); },
    copyText(v) { navigator.clipboard && navigator.clipboard.writeText(v).then(() => UI.toast('copied ' + e(U.short(v)), 'ok', 1500), () => UI.toast('could not copy', 'bad')); },
    ask(v) { UI.ask(v || ''); },
    search() { UI.search(); },
    link(v) { UI.go(v); }
  };
  UI.G = GLOBAL;

  // ------------------------------------------------------------------ modals
  UI.modal = (html, cls) => {
    UI.closeModal();
    const ov = document.createElement('div');
    ov.className = 'ov'; ov.id = 'ov';
    ov.innerHTML = '<div class="modal ' + (cls || '') + '" role="dialog" aria-modal="true"><button type="button" class="mx" aria-label="close" data-x>' + U.closeIc + '</button>' + html + '</div>';
    ov.addEventListener('mousedown', (ev) => { if (ev.target === ov || ev.target.closest('[data-x]')) UI.closeModal(); });
    $('#layer').appendChild(ov);
    const f = $('input,button:not(.mx)', ov.firstChild); if (f && f.tagName === 'INPUT') setTimeout(() => f.focus(), 30);
    return ov.firstChild;
  };
  UI.closeModal = () => { const o = $('#ov'); if (o) o.remove(); };
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if ($('#ov')) UI.closeModal(); else if ($('.srch')) closeSearch(); else if ($('.ask')) UI.closeAsk(); closeDD(); }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (!typing && ev.key === '/' && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); UI.search(); }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); UI.search(); }
  });

  // ------------------------------------------------------------------ account + wallets
  UI.user = U.load('user', null);
  const PH = '<svg viewBox="0 0 128 128"><rect width="128" height="128" fill="#ab9ff2"/><path fill="#fff" d="M55 84c-6 9-16 20-29 20-6 0-12-3-12-13 0-27 36-68 69-68 19 0 27 13 27 29 0 20-13 42-25 42-4 0-6-2-6-5l1-4c-4 7-12 13-19 13-6 0-8-4-8-8 0-2 0-4 2-6zm28-30c0 4 2 6 5 6s5-2 5-6-2-6-5-6-5 2-5 6zm-15 0c0 4 2 6 5 6s5-2 5-6-2-6-5-6-5 2-5 6z"/></svg>';
  const SF = '<svg viewBox="0 0 128 128"><rect width="128" height="128" fill="#fc7227"/><circle cx="64" cy="64" r="30" fill="#ffef46"/><path fill="#02050a" d="M64 40c4 9 13 13 22 13-8 4-12 12-11 21-6-7-15-9-24-6 6-7 8-16 6-25 2 1 5-1 7-3z"/></svg>';
  const BP = '<svg viewBox="0 0 128 128"><rect width="128" height="128" fill="#e33e3f"/><rect x="34" y="30" width="60" height="70" rx="16" fill="#fff"/><rect x="44" y="20" width="40" height="18" rx="9" fill="#fff"/><rect x="34" y="62" width="60" height="16" fill="#e33e3f"/></svg>';
  const MM = '<svg viewBox="0 0 128 128"><rect width="128" height="128" fill="#fff4e8"/><path fill="#e2761b" d="m102 24-32 24 6-14z"/><path fill="#e4761b" d="m26 24 31 24-6-14zM92 86l-9 13 18 5 5-17zM22 87l5 17 18-5-9-13z"/><path fill="#f6851b" d="m44 60-5 8 18 1-1-19zM84 60l-12-11-1 20 18-1zM45 99l11-5-9-8zM72 94l11 5-2-13z"/><path fill="#763d16" d="m57 69-18-1 13 6zM71 69l5 5 13-6z"/></svg>';
  const WALLETS = [
    { id: 'phantom', n: 'phantom', ic: PH, chain: 'solana', get: () => (window.phantom && window.phantom.solana) || (window.solana && window.solana.isPhantom ? window.solana : null), install: 'https://phantom.app/download' },
    { id: 'metamask', n: 'metamask', ic: MM, chain: 'ethereum', get: () => window.ethereum || null, install: 'https://metamask.io/download' },
    { id: 'solflare', n: 'solflare', ic: SF, chain: 'solana', get: () => window.solflare || null, install: 'https://solflare.com/download' }
  ];
  async function connectWallet(w) {
    const p = w.get();
    if (!p) return null;
    if (w.chain === 'ethereum') { const a = await p.request({ method: 'eth_requestAccounts' }); return a && a[0]; }
    const res = await p.connect();
    const pk = (res && res.publicKey) || p.publicKey;
    return pk && pk.toString();
  }
  const GO = '<svg viewBox="0 0 24 24"><path fill="#4285f4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34a853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#fbbc05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z"/><path fill="#ea4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
  const MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>';
  const TGI = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2aabee"/><path fill="#fff" d="m5.4 11.7 11.6-4.5c.5-.2 1 .1.8.9l-2 9.3c-.1.7-.5.8-1.1.5l-3-2.2-1.5 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5c.2-.2 0-.3-.4-.1l-6.9 4.3-3-.9c-.6-.2-.6-.7.3-.9z"/></svg>';
  const DC = '<svg viewBox="0 0 24 24"><path fill="#5865f2" d="M19.6 5.3A17 17 0 0 0 15.4 4l-.5 1.1a15.7 15.7 0 0 0-4.8 0L9.6 4a17 17 0 0 0-4.2 1.3C2.7 9.3 2 13.2 2.3 17a17 17 0 0 0 5.2 2.6l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a12.2 12.2 0 0 0 10.4 0l.4.3-1.7.8 1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-3.1-11.7zM8.7 14.7c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>';
  const PH_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>';
  const WIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16.5 14.5h.01"/><path d="M6 6V5.5A1.5 1.5 0 0 1 7.5 4H17"/></svg>';
  const BACK = (to) => '<button type="button" class="mback" data-step="' + (to || 'home') + '" aria-label="back"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg></button>';
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  // ---- privy bridge: loaded on demand (ES module chunks under /terminal/js/auth) ----
  let authP = null, authWait = null;
  UI.authLoad = () => {
    if (authP) return authP;
    authP = new Promise((res, rej) => {
      if (window.FomoAuth && window.FomoAuth.ready) return res(window.FomoAuth);
      const to = setTimeout(() => rej(new Error('auth timeout')), 8000);
      const on = (ev) => { if (ev.detail.type === 'state') { clearTimeout(to); window.removeEventListener('fomo:auth', on); res(window.FomoAuth); } };
      window.addEventListener('fomo:auth', on);
      const sc = document.createElement('script'); sc.type = 'module'; sc.src = '/terminal/js/auth/auth.js?v=1';
      sc.onerror = () => { clearTimeout(to); rej(new Error('auth failed to load')); };
      document.head.appendChild(sc);
    });
    authP.catch(() => { authP = null; });
    return authP;
  };
  const setUser = (u, quiet) => {
    const had = UI.user && UI.user.id;
    u = Object.assign({}, u, U.load('prof:' + u.id, {}));
    UI.user = u; U.save('user', u); UI.renderAccount();
    if (!quiet) UI.toast('signed in' + (u.email || u.handle ? ' as ' + e(u.email || u.handle) : u.addr ? ' · ' + e(U.short(u.addr)) : ''), 'ok');
    const after = () => { if (authWait) { const f = authWait; authWait = null; f(); } else if (!had && UI.onAuth) UI.onAuth(); };
    if (!quiet && UI.onboard && !U.load('ob:' + u.id, false)) { setTimeout(() => UI.onboard(after), 250); return; }
    after();
  };
  window.addEventListener('fomo:auth', (ev) => {
    const d = ev.detail;
    if (d.type === 'login' && d.user) { UI.closeModal(); setUser(d.user); }
    else if (d.type === 'state') {
      if (d.user && (!UI.user || UI.user.id !== d.user.id)) setUser(d.user, true);
      else if (!d.user && UI.user && UI.user.privy) { UI.user = null; U.save('user', null); UI.renderAccount(); if (UI.onAuth) UI.onAuth(); }
    } else if (d.type === 'logout') { /* handled by UI.logout */ }
    else if (d.type === 'error' && !/closed|cancel/i.test(d.error || '')) UI.toast('sign-in failed: ' + e(String(d.error).slice(0, 90)), 'bad');
  });
  UI.uName = (u) => u ? (u.name || (u.addr ? U.short(u.addr) : u.email || u.handle || 'your account')) : '';
  // profile picture: an avatar index from /terminal/av, or an uploaded picture (data url)
  UI.pfpHtml = (v, size) => {
    const st = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%';
    if (typeof v === 'string' && /^data:image\//.test(v)) return '<span class="av" style="' + st + '"><img src="' + v + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%"></span>';
    const i = (+v || 0) % U.AVBG.length, b = U.AVBG[i];
    return '<span class="av av-r" style="' + st + ';background:radial-gradient(120% 100% at 50% 0%,' + b[0] + ',' + b[1] + ')"><img src="/terminal/av/' + i + '.webp" alt="" decoding="async"></span>';
  };
  UI.uAv = (u, size) => u && u.pfp != null ? UI.pfpHtml(u.pfp, size) : U.av(UI.uSeed(u), size, true);
  UI.uSeed = (u) => u ? (u.addr || u.id || u.email || 'me') : 'me';
  UI.uVia = (u) => !u ? '' : u.addr ? (u.wallet || 'wallet') + ' · ' + U.chain(u.chain).n : 'signed in with ' + (u.method || 'email');

  // ---- the login card: shared by the modal and the /terminal/login page ----
  UI.loginCard = (box, then, opts) => {
    opts = opts || {};
    const wRow = (w) => '<button type="button" class="lopt wl" data-w="' + w.id + '"><span class="ic">' + w.ic + '</span>' + cap(w.n) + (w.get() ? '<em class="ok"><i></i>detected</em>' : '<em>install</em>') + '</button>';
    let email = '', phone = '', kind = 'email';
    const codeHead = () => kind === 'sms' ? PH_I : MAIL;
    const steps = {
      home: () => '<div class="mhead"><img class="mlogo-s" src="/logo/mark.svg" alt=""><b>fomo+</b></div><h2 class="lg-h">copy the best.<br><em>never miss out.</em></h2><p class="lead">the leaders you follow, copied to the second. discovery, copies and portfolio in one place.</p>' +
        '<div class="lopts wh"><button type="button" class="lopt" data-tg><span class="ic">' + TGI + '</span>continue with telegram</button>' +
        '<button type="button" class="lopt" data-oauth="google"><span class="ic">' + GO + '</span>continue with google</button>' +
        '<button type="button" class="lopt" data-wallet><span class="ic">' + WIC + '</span>continue with a wallet</button></div>' +
        '<div class="lor"><span>or</span></div><div class="lmini"><button type="button" data-step="email"><span class="ic">' + MAIL + '</span>email</button><button type="button" data-step="sms"><span class="ic">' + PH_I + '</span>phone</button><button type="button" data-oauth="discord"><span class="ic">' + DC + '</span>discord</button></div>' +
        '<button type="button" class="mskip" data-skip>← keep browsing without an account</button><p class="mfine">fomo+ never asks for your seed phrase. crypto is risky, you can lose money.</p>',
      email: () => BACK() + '<div class="mbig sm">' + MAIL + '</div><h3 class="mt">continue with email</h3><p class="lead c">we’ll send you a 6-digit code. no password.</p><form class="lform" data-f="send"><input type="email" required autocomplete="email" placeholder="you@email.com" value="' + e(email) + '" aria-label="email address"><button type="submit" class="lopt main">send code</button></form>',
      sms: () => BACK() + '<div class="mbig sm">' + PH_I + '</div><h3 class="mt">continue with phone</h3><p class="lead c">we’ll text you a 6-digit code. include your country code.</p><form class="lform" data-f="send-sms"><input type="tel" required autocomplete="tel" placeholder="+1 555 123 4567" value="' + e(phone || '+') + '" aria-label="phone number"><button type="submit" class="lopt main">text me a code</button></form>',
      code: () => BACK(kind) + '<div class="mbig sm">' + codeHead() + '</div><h3 class="mt">' + (kind === 'sms' ? 'check your texts' : 'check your inbox') + '</h3><p class="lead c">enter the code we sent to <b>' + e(kind === 'sms' ? phone : email) + '</b></p><form class="lform" data-f="verify"><input class="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required placeholder="••••••" aria-label="6-digit code"><button type="submit" class="lopt main">continue</button></form><button type="button" class="mskip" data-resend>resend code</button>',
      wallets: () => BACK() + '<div class="mbig"><img src="/logo/mark.svg" alt=""></div><h3 class="mt">log in or sign up</h3><div class="lopts">' + WALLETS.map(wRow).join('') + '</div><p class="mprot">your keys never leave your wallet</p>',
      wait: (w) => BACK('wallets') + '<div class="spin-w"><div class="spin"></div><span class="ic">' + w.ic + '</span></div><h3 class="mt">waiting for ' + w.n + '</h3><p class="lead c">to connect to ' + cap(w.n) + ', open the extension and confirm the connection when prompted.</p><div class="lopts">' + wRow(w) + '</div><p class="mprot">only your public address is shared</p>',
      busy: (t) => '<div class="spin-w"><div class="spin"></div><span class="ic"><img src="/logo/mark.svg" alt=""></span></div><h3 class="mt">' + t + '</h3><p class="lead c">one moment…</p>'
    };
    const go = (k, arg) => { box.innerHTML = steps[k](arg); box.dataset.s = k; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); const f = box.querySelector('input'); if (f) setTimeout(() => f.focus(), 40); };
    const busy = (b, on) => { if (b) { b.disabled = on; b.classList.toggle('busy', on); } };
    const withAuth = async (btn) => { busy(btn, true); try { return await UI.authLoad(); } catch (err) { UI.toast('sign-in service is unreachable right now, try a wallet', 'bad'); return null; } finally { busy(btn, false); } };
    go('home');
    box.addEventListener('click', async (ev) => {
      const st = ev.target.closest('[data-step]'); if (st) { go(st.dataset.step); return; }
      if (ev.target.closest('[data-skip]')) { if (opts.onSkip) opts.onSkip(); else UI.closeModal(); return; }
      const oa = ev.target.closest('[data-oauth]');
      if (oa) { const A = await withAuth(oa); if (!A) return; U.save('authNext', opts.next || location.pathname + location.search); go('busy', 'opening ' + oa.dataset.oauth); try { await A.oauth(oa.dataset.oauth); } catch (err) { go('home'); UI.toast(e(String(err.message || err).slice(0, 90)), 'bad'); } return; }
      if (ev.target.closest('[data-wallet]')) {
        const b = ev.target.closest('[data-wallet]'), A = await withAuth(b);
        if (A) { authWait = then || null; if (!opts.page) UI.closeModal(); A.wallet(); } else go('wallets');
        return;
      }
      const tgb = ev.target.closest('[data-tg]');
      if (tgb) { const A = await withAuth(tgb); if (!A) return; authWait = then || null; try { await A.telegram(); } catch (err) { authWait = null; if (!/clos|cancel/i.test(String(err && err.message))) UI.toast('telegram sign-in failed: ' + e(String(err.message || err).slice(0, 80)), 'bad'); } return; }
      if (ev.target.closest('[data-resend]')) { const A = await withAuth(); if (A) { try { await (kind === 'sms' ? A.smsSend(phone) : A.emailSend(email)); UI.toast('new code sent', 'ok'); } catch (err) { UI.toast(e(String(err.message || err).slice(0, 90)), 'bad'); } } return; }
      const b = ev.target.closest('button[data-w]'); if (!b) return;
      const w = WALLETS.find((x) => x.id === b.dataset.w);
      if (!w.get()) { window.open(w.install, '_blank', 'noopener'); UI.toast(w.n + ' not found in this browser, opening the download page'); return; }
      go('wait', w);
      try {
        const addr = await connectWallet(w);
        if (!addr) throw new Error('no address');
        authWait = then || null;
        if (!opts.page) UI.closeModal();
        setUser({ id: w.chain + ':' + addr, addr, wallet: w.id, chain: w.chain, method: 'wallet', t: Date.now() });
      } catch (err) { if (box.dataset.s === 'wait') go('wallets'); UI.toast('connection cancelled', 'bad'); }
    });
    box.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target, inp = f.querySelector('input'), btn = f.querySelector('button');
      const A = await withAuth(btn); if (!A) return;
      busy(btn, true);
      try {
        if (f.dataset.f === 'send') { kind = 'email'; email = inp.value.trim(); await A.emailSend(email); go('code'); }
        else if (f.dataset.f === 'send-sms') {
          kind = 'sms'; phone = '+' + inp.value.replace(/[^0-9]/g, '');
          if (phone.length < 9) { UI.toast('add your country code, like +1 or +44', 'bad'); return; }
          await A.smsSend(phone); go('code');
        }
        else { authWait = then || null; await (kind === 'sms' ? A.smsVerify(inp.value.trim()) : A.emailVerify(inp.value.trim())); }
      } catch (err) { UI.toast(f.dataset.f !== 'verify' ? 'could not send the code: ' + e(String(err.message || err).slice(0, 80)) : 'that code didn’t work, try again', 'bad'); }
      finally { busy(btn, false); }
    });
    UI.authLoad().catch(() => {}); // warm it up while they choose
  };
  UI.login = (then) => {
    const m = UI.modal('', 'login');
    const box = document.createElement('div'); box.className = 'lstep'; m.appendChild(box);
    UI.loginCard(box, then);
  };
  UI.logout = () => {
    const w = UI.user && WALLETS.find((x) => x.id === UI.user.wallet);
    try { const p = w && w.get(); if (p && p.disconnect) p.disconnect(); } catch (_) {}
    if (UI.user && UI.user.privy && window.FomoAuth && window.FomoAuth.logout) { try { window.FomoAuth.logout(); } catch (_) {} }
    UI.user = null; U.save('user', null); UI.renderAccount(); UI.toast('signed out'); if (UI.onAuth) UI.onAuth();
  };
  UI.accountMenu = () => {
    if (!UI.user) return UI.login();
    const u = UI.user;
    const m = UI.modal('<div style="text-align:center">' + UI.uAv(u, 64).replace('class="av"', 'class="av" style="margin:4px auto 12px;width:64px;height:64px;border-radius:50%"') + '<h2 class="ell">' + e(UI.uName(u)) + '</h2><p class="lead">' + e(UI.uVia(u)) + '</p></div>' +
      '<div class="lopts"><button type="button" class="lopt" data-a="dep">deposit</button><button type="button" class="lopt" data-a="pf">portfolio</button><a class="lopt" href="/terminal/invite" data-link data-a="inv">invite friends</a>' + (u.addr ? '<button type="button" class="lopt" data-a="cp">copy address</button>' : '') + '<button type="button" class="lopt" data-a="out" style="color:var(--down)">sign out</button></div>');
    m.addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-a]'); if (!a) return;
      UI.closeModal();
      if (a.dataset.a === 'dep') setTimeout(UI.deposit, 0);
      if (a.dataset.a === 'pf') UI.go('/terminal/portfolio');
      if (a.dataset.a === 'cp') GLOBAL.copyText(u.addr);
      if (a.dataset.a === 'out') UI.logout();
    });
  };
  UI.renderAccount = () => {
    const w = $('#sideWallet'), u = UI.user;
    if (u) w.innerHTML = '<div class="sw-user" data-h="acct" title="' + e(u.addr || u.email || '') + '">' + UI.uAv(u, 30) + '<div class="sw-meta" style="min-width:0"><div class="ell"><b>' + e(UI.uName(u)) + '</b></div><div class="dim ell" style="font-size:11px">' + e(u.addr ? u.wallet : u.method || 'account') + '</div></div></div>' +
      '<button type="button" class="sw-mini" data-h="deposit" aria-label="deposit"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg></button><button type="button" class="sw-btn sw-dep" data-h="deposit">deposit</button>';
    else w.innerHTML = '<p class="sw-txt">sign in to copy traders, save favourites and get alerts.</p><button type="button" class="sw-mini" data-h="signin" aria-label="sign in"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 3H3.5v10H6M10 5l3 3-3 3M13 8H6"/></svg></button><button type="button" class="sw-btn" data-h="signin">sign in</button>';
    $('#navAccountLbl').textContent = u ? 'account' : 'sign in';
    $('#navAccount').title = u ? 'account' : 'sign in';
  };
  GLOBAL.acct = () => UI.accountMenu();

  // ------------------------------------------------------------------ copies
  UI.copies = U.load('copies', []);
  UI.copyOf = (id) => UI.copies.find((c) => c.trader === id);
  UI.copyModal = (id) => {
    const t = D.trader(id); if (!t) return;
    if (!UI.user) return UI.login(() => UI.copyModal(id));
    const cur = UI.copyOf(id) || { amt: t.kind === 'perps' ? 100 : 25, maxDay: 250, sl: 40, tp: 150, sells: true };
    const m = UI.modal('<h2>copy ' + e(UI.tName(t)) + '</h2><p class="lead">every time they buy, fomo+ mirrors it at your size.</p>' +
      '<div class="cpw">' + U.av(t.id, 44) + '<div style="flex:1;min-width:0"><b>' + e(UI.tName(t)) + '</b><div class="dim" style="font-size:12px">' + U.usd(t.pnl[30], { sign: true }) + ' last 30d · ' + (t.win == null ? '—' : t.win + '% win') + '</div></div>' + U.marks(t.venues, 18) + '</div>' +
      '<form class="frm" id="cpf"><label>amount per trade<div class="amts">' + [10, 25, 50, 100].map((a) => '<button type="button" data-amt="' + a + '" class="' + (cur.amt === a ? 'on' : '') + '">$' + a + '</button>').join('') + '</div><div class="inp-w"><input class="inp" name="amt" type="number" min="1" step="1" value="' + cur.amt + '" required><span>usd</span></div></label>' +
      '<label>max spend per day<div class="inp-w"><input class="inp" name="maxDay" type="number" min="1" value="' + cur.maxDay + '" required><span>usd</span></div></label>' +
      '<div class="frm-2"><label>stop loss<div class="inp-w"><input class="inp" name="sl" type="number" min="1" max="100" value="' + cur.sl + '"><span>%</span></div></label><label>take profit<div class="inp-w"><input class="inp" name="tp" type="number" min="1" value="' + cur.tp + '"><span>%</span></div></label></div>' +
      '<label class="toggle">copy their sells too<input type="checkbox" name="sells"' + (cur.sells ? ' checked' : '') + '></label>' +
      '<button class="btn pri lg" type="submit">' + (UI.copyOf(id) ? 'save changes' : 'start copying') + '</button>' +
      (UI.copyOf(id) ? '<button class="btn red" type="button" data-stop>stop copying</button>' : '') +
      '<p class="risk">your settings are saved to this browser and their moves land in your inbox. automatic execution switches on with the fomo+ copy engine. past results don’t predict future ones, size small.</p></form>', 'wide');
    const f = $('#cpf', m);
    m.addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-amt]');
      if (a) { f.amt.value = a.dataset.amt; $$('[data-amt]', m).forEach((b) => b.classList.toggle('on', b === a)); }
      if (ev.target.closest('[data-stop]')) { UI.copies = UI.copies.filter((c) => c.trader !== id); U.save('copies', UI.copies); UI.closeModal(); UI.toast('stopped copying ' + e(UI.tName(t))); if (UI.onCopy) UI.onCopy(id); }
    });
    f.amt.addEventListener('input', () => $$('[data-amt]', m).forEach((b) => b.classList.toggle('on', +b.dataset.amt === +f.amt.value)));
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const c = { trader: id, amt: +f.amt.value, maxDay: +f.maxDay.value, sl: +f.sl.value, tp: +f.tp.value, sells: f.sells.checked, t: Date.now() };
      UI.copies = UI.copies.filter((x) => x.trader !== id).concat(c); U.save('copies', UI.copies);
      UI.closeModal(); UI.toast('copying ' + e(UI.tName(t)) + ' at $' + c.amt + ' a trade', 'ok');
      if (UI.onCopy) UI.onCopy(id);
    });
  };
  UI.copyBtn = (t, cls) => { const on = !!UI.copyOf(t.id); return '<button type="button" class="btn ' + (cls || 'sm') + (on ? ' ghost' : '') + '" data-h="copy" data-v="' + e(t.id) + '">' + (on ? 'copying' : 'copy') + '</button>'; };

  // ------------------------------------------------------------------ buy (hands off to a trading terminal)
  UI.tradeUrl = (c) => (c.chain === 'solana' && c.pair ? 'https://axiom.trade/meme/' + c.pair : c.url || ('https://dexscreener.com/' + c.chain + '/' + c.addr));
  UI.buyModal = (id) => {
    const c = D.tokenById(id); if (!c) return;
    const m = UI.modal('<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">' + U.tl(c, 46) + '<div><h2 style="text-align:left">buy ' + e(c.sym) + '</h2><div class="dim" style="font-size:12.5px">' + U.price(c.price) + ' · mcap ' + U.usd(c.mcap) + ' · <span class="' + U.cls(c.ch.h1) + '">' + U.pct(c.ch.h1) + ' 1h</span></div></div></div>' +
      '<div class="amts">' + [.1, .25, .5, 1].map((a, i) => '<button type="button" data-a="' + a + '" class="' + (i === 1 ? 'on' : '') + '">' + a + (c.chain === 'solana' ? ' sol' : c.chain === 'bsc' ? ' bnb' : ' eth') + '</button>').join('') + '</div>' +
      '<div class="cpw" style="margin:6px 0 14px"><div style="flex:1"><div class="dim" style="font-size:11.5px">liquidity</div><b>' + U.usd(c.liq) + '</b></div><div style="flex:1"><div class="dim" style="font-size:11.5px">1h buys</div><b>' + U.int(c.buys1h || 0) + '</b></div><div style="flex:1"><div class="dim" style="font-size:11.5px">24h vol</div><b>' + U.usd(c.vol.h24) + '</b></div></div>' +
      '<div class="lopts"><a class="btn pri lg" href="' + e(UI.tradeUrl(c)) + '" target="_blank" rel="noopener">trade on ' + (c.chain === 'solana' && c.pair ? 'axiom' : 'dexscreener') + ' ' + U.arrowR + '</a>' +
      '<button type="button" class="btn ghost" data-h="copyText" data-v="' + e(c.addr) + '">' + U.copyIc + ' copy contract</button></div>' +
      '<p class="mfine">fomo+ routes you to a trading terminal to execute; we never hold your funds.<br>memecoins are extremely risky, only use money you can lose.</p>');
    m.addEventListener('click', (ev) => { const a = ev.target.closest('[data-a]'); if (a) $$('[data-a]', m).forEach((b) => b.classList.toggle('on', b === a)); });
  };

  // ------------------------------------------------------------------ search palette
  let sIdx = 0;
  function closeSearch() { const s = $('.srch'); if (s) s.remove(); }
  UI.search = (q0) => {
    closeSearch(); UI.closeAsk && UI.closeAsk();
    const w = document.createElement('div');
    w.className = 'srch';
    w.innerHTML = '<div class="srch-b" role="dialog" aria-label="search"><div class="srch-i"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="7" cy="7" r="5"/><path d="m11 11 3 3"/></svg><input placeholder="search traders, coins, contract addresses…" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div><div class="srch-r"></div></div>';
    document.body.appendChild(w);
    const inp = $('input', w), res = $('.srch-r', w);
    let liveQ = 0;
    const draw = (q) => {
      q = q.trim().toLowerCase(); sIdx = 0;
      const trs = D.allTraders().filter((t) => !q || t.name.toLowerCase().includes(q) || (t.addr || t.wallet || '').toLowerCase().includes(q)).sort((a, b) => b.pnl[30] - a.pnl[30]).slice(0, q ? 6 : 4);
      const cs = D.tokens.filter((c) => !q || c.sym.toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q) || c.addr.toLowerCase() === q).sort((a, b) => b.attention - a.attention).slice(0, q ? 6 : 5);
      const ps = D.perps.filter((p) => q && p.sym.toLowerCase().startsWith(q)).slice(0, 3);
      const pages = [['home', '/terminal'], ['traders', '/terminal/traders'], ['coins', '/terminal/coins'], ['portfolio', '/terminal/portfolio'], ['inbox', '/terminal/inbox'], ['$FOMO+', '/terminal/token'], ['help', '/terminal/help']].filter((p) => q && p[0].toLowerCase().includes(q));
      let h = '';
      if (cs.length) h += '<div class="srch-g">coins</div>' + cs.map((c) => '<a class="srch-o" href="' + UI.cHref(c) + '" data-link>' + U.tl(c, 28) + '<div><b>' + e(c.sym) + '</b><div class="sub">' + e(c.name) + ' · ' + U.chain(c.chain).n + '</div></div><div class="r"><b>' + U.usd(c.mcap) + '</b><div class="' + U.cls(c.ch.h24) + '">' + U.pct(c.ch.h24) + '</div></div></a>').join('');
      if (ps.length) h += '<div class="srch-g">perps</div>' + ps.map((p) => '<a class="srch-o" href="' + UI.pHref(p) + '" data-link><span class="tl" style="width:28px;height:28px"><span class="tl-i" style="background:#0f2a27"><img src="' + D.perpLogo(p.sym) + '" alt="" onerror="this.remove()"></span></span><div><b>' + e(p.sym) + '-USD</b><div class="sub">' + p.lev + '× on hyperliquid</div></div><div class="r"><b>' + U.price(p.price) + '</b><div class="' + U.cls(p.ch) + '">' + U.pct(p.ch) + '</div></div></a>').join('');
      if (trs.length) h += '<div class="srch-g">traders</div>' + trs.map((t) => '<a class="srch-o" href="' + UI.tHref(t) + '" data-link>' + U.av(t.id, 28) + '<div><b>' + e(UI.tName(t)) + '</b><div class="sub">' + t.venues.map((v) => U.VENUES[v].n).join(' + ') + '</div></div><div class="r"><b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b><div class="sub">30d</div></div></a>').join('');
      if (pages.length) h += '<div class="srch-g">pages</div>' + pages.map((p) => '<a class="srch-o" href="' + p[1] + '" data-link><b>' + p[0] + '</b></a>').join('');
      if (!h && q.length < 2) h = '<div class="empty">type to search</div>';
      res.innerHTML = h || '<div class="empty" data-ld>searching dexscreener…</div>';
      mark();
      if (q.length >= 2 && cs.length < 3) {
        const my = ++liveQ;
        D.searchTokens(q).then((list) => {
          if (my !== liveQ || !$('.srch')) return;
          const known = new Set(D.tokens.map((c) => c.id));
          const extra = list.filter((c) => !known.has(c.id)); if (!extra.length) { const ld = $('[data-ld]', res); if (ld) ld.innerHTML = 'nothing found for “' + e(q) + '”'; return; }
          extra.forEach((c) => D.tokens.push(c));
          const ld = $('[data-ld]', res); if (ld) ld.remove();
          res.insertAdjacentHTML('beforeend', '<div class="srch-g">more coins · dexscreener</div>' + extra.map((c) => '<a class="srch-o" href="' + UI.cHref(c) + '" data-link>' + U.tl(c, 28) + '<div><b>' + e(c.sym) + '</b><div class="sub">' + e(c.name) + ' · ' + U.chain(c.chain).n + '</div></div><div class="r"><b>' + U.usd(c.mcap) + '</b><div class="' + U.cls(c.ch.h24) + '">' + U.pct(c.ch.h24) + '</div></div></a>').join(''));
          mark();
        }).catch(() => { const ld = $('[data-ld]', res); if (ld) ld.innerHTML = 'nothing found for “' + e(q) + '”'; });
      }
    };
    const mark = () => $$('.srch-o', res).forEach((o, i) => o.classList.toggle('on', i === sIdx));
    inp.addEventListener('input', () => draw(inp.value));
    inp.addEventListener('keydown', (ev) => {
      const os = $$('.srch-o', res);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sIdx = Math.min(os.length - 1, sIdx + 1); mark(); os[sIdx] && os[sIdx].scrollIntoView({ block: 'nearest' }); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); sIdx = Math.max(0, sIdx - 1); mark(); os[sIdx] && os[sIdx].scrollIntoView({ block: 'nearest' }); }
      if (ev.key === 'Enter' && os[sIdx]) { ev.preventDefault(); closeSearch(); UI.go(os[sIdx].getAttribute('href')); }
    });
    w.addEventListener('mousedown', (ev) => { if (ev.target === w) closeSearch(); });
    w.addEventListener('click', (ev) => { if (ev.target.closest('a')) closeSearch(); });
    if (q0) inp.value = q0;
    draw(q0 || ''); inp.focus();
  };

  // ------------------------------------------------------------------ hover cards (data-hc="t:id" | "c:id")
  let hcT = null, hcEl = null;
  function hideHC() { clearTimeout(hcT); if (hcEl) { hcEl.remove(); hcEl = null; } }
  document.addEventListener('mouseover', (ev) => {
    const el = ev.target.closest('[data-hc]');
    if (!el || matchMedia('(hover: none)').matches) return;
    if (el.contains(ev.relatedTarget)) return;
    clearTimeout(hcT);
    hcT = setTimeout(() => showHC(el), 380);
  });
  document.addEventListener('mouseout', (ev) => { const el = ev.target.closest('[data-hc]'); if (el && !el.contains(ev.relatedTarget)) hideHC(); });
  document.addEventListener('scroll', hideHC, true);
  function showHC(el) {
    hideHC();
    const v = el.dataset.hc, k = v[0], id = v.slice(2);
    let h = '';
    if (k === 'c') {
      const c = D.tokenById(id); if (!c) return;
      h = '<div class="hc-h">' + U.tl(c, 38) + '<div><b>' + e(c.sym) + '</b><small>' + e(c.name) + ' · ' + U.chain(c.chain).n + '</small></div><div style="margin-left:auto;text-align:right"><b>' + U.price(c.price) + '</b><small class="' + U.cls(c.ch.h24) + '">' + U.pct(c.ch.h24) + ' 24h</small></div></div>' + U.spark(c.series, { w: 260, h: 46 }) +
        '<div class="hc-g"><div class="st"><span>market cap</span><b>' + U.usd(c.mcap) + '</b></div><div class="st"><span>liquidity</span><b>' + U.usd(c.liq) + '</b></div><div class="st"><span>1h buys</span><b>' + U.int(c.buys1h || 0) + '</b></div><div class="st"><span>leaders in</span><b>' + c.leaders + '</b></div></div>';
    } else {
      const t = D.trader(id); if (!t) return;
      h = '<div class="hc-h">' + U.av(t.id, 38) + '<div style="min-width:0"><b class="ell" style="display:block">' + e(UI.tName(t)) + '</b><small>' + t.venues.map((x) => U.VENUES[x].n).join(' + ') + '</small></div><div style="margin-left:auto;text-align:right"><b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b><small>30d pnl</small></div></div>' +
        U.spark(D.series(t, 30), { w: 260, h: 46 }) +
        '<div class="hc-g"><div class="st"><span>roi 30d</span><b class="' + U.cls(t.roi[30]) + '">' + (t.roi[30] == null ? '—' : U.roi(t.roi[30])) + '</b></div><div class="st"><span>win rate</span><b>' + (t.win == null ? '—' : t.win + '%') + '</b></div><div class="st"><span>avg hold</span><b>' + U.hold(t.holdMin) + '</b></div><div class="st"><span>copiers</span><b>' + U.count(t.copiers) + '</b></div></div>';
    }
    hcEl = document.createElement('div'); hcEl.className = 'hc'; hcEl.innerHTML = h;
    document.body.appendChild(hcEl);
    const r = el.getBoundingClientRect(), W = 290, H = hcEl.offsetHeight;
    let x = Math.min(innerWidth - W - 10, Math.max(10, r.left)), y = r.bottom + 8;
    if (y + H > innerHeight - 10) y = r.top - H - 8;
    hcEl.style.left = x + 'px'; hcEl.style.top = Math.max(10, y) + 'px';
  }
  UI.hideHC = hideHC;

  // ------------------------------------------------------------------ ask fomo+ (answers from the terminal's own data)
  const QS = ['who should i copy this week?', 'what are top traders buying?', 'i have $50, low risk?', 'what’s hot right now?', 'best hyperliquid trader?'];
  UI.askQs = QS;
  let askLog = [];
  UI.closeAsk = () => { const a = $('.ask'); if (a) a.remove(); $('#askBtn').classList.remove('hide'); };
  UI.ask = (q) => {
    closeSearch();
    let a = $('.ask');
    if (!a) {
      a = document.createElement('div'); a.className = 'ask'; a.setAttribute('role', 'dialog'); a.setAttribute('aria-label', 'ask fomo+');
      a.innerHTML = '<div class="ask-h"><img src="/logo/mark.svg" alt=""><div><b>ask fomo+</b><small>answers from live coins + the trader board</small></div><button type="button" class="ibtn" data-x aria-label="close">' + U.closeIc + '</button></div>' +
        '<div class="ask-b"></div><div class="ask-qs">' + QS.map((x) => '<button type="button">' + e(x) + '</button>').join('') + '</div>' +
        '<form class="ask-f"><input placeholder="ask about a trader or a coin…" autocomplete="off" aria-label="your question"><button type="submit" aria-label="send">' + U.arrowR + '</button></form><p class="ask-fine">answers come from the board and live coins. not financial advice, check before you buy.</p>';
      document.body.appendChild(a);
      $('#askBtn').classList.add('hide');
      const b = $('.ask-b', a);
      b.innerHTML = '<div class="ask-hi"><h3 class="ask-hey">hey.</h3><p>ask who to copy, what the best traders are buying, or anything about a coin or trader on the board. trader stats are sample data until the indexer is live.</p></div>' + askLog.map((m) => '<div class="msg ' + m[0] + '">' + m[1] + '</div>').join('');
      if (askLog.length) $('.ask-qs', a).classList.add('row-qs');
      a.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-x]')) return UI.closeAsk();
        const qb = ev.target.closest('.ask-qs button'); if (qb) send(qb.textContent);
        const l = ev.target.closest('a[data-link]'); if (l && innerWidth < 760) UI.closeAsk();
      });
      $('form', a).addEventListener('submit', (ev) => { ev.preventDefault(); const i = $('input', a); if (i.value.trim()) send(i.value.trim()); i.value = ''; });
      b.scrollTop = b.scrollHeight;
    }
    $('input', a).focus();
    if (q) send(q);
    function send(text) {
      const b = $('.ask-b', a);
      askLog.push(['me', e(text)]);
      $('.ask-qs', a).classList.add('row-qs');
      b.insertAdjacentHTML('beforeend', '<div class="msg me">' + e(text) + '</div><div class="msg bot typing"><span></span><span></span><span></span></div>');
      b.scrollTop = b.scrollHeight;
      setTimeout(() => {
        const ans = answer(text); askLog.push(['bot', ans]);
        const ty = $('.typing', b); if (ty) { ty.classList.remove('typing'); ty.innerHTML = ans; }
        b.scrollTop = b.scrollHeight;
      }, 550 + Math.random() * 500);
    }
  };
  const trRow = (t, p) => '<a class="mrow" href="' + UI.tHref(t) + '" data-link>' + U.av(t.id, 26) + '<b class="ell">' + e(UI.tName(t)) + '</b><span class="r"><b class="' + U.cls(t.pnl[p || 30]) + '">' + U.usd(t.pnl[p || 30], { sign: true }) + '</b><br><span class="dim">' + (t.win == null ? '' : t.win + '% win · ') + U.hold(t.holdMin) + '</span></span></a>';
  const cRow = (c, note) => '<a class="mrow" href="' + UI.cHref(c) + '" data-link>' + U.tl(c, 26) + '<b>' + e(c.sym) + '</b><span class="r"><b>' + U.usd(c.mcap) + '</b><br><span class="' + U.cls(c.ch.h24) + '">' + (note || U.pct(c.ch.h24) + ' 24h') + '</span></span></a>';
  function answer(q) {
    const s = q.toLowerCase();
    const money = (s.match(/\$?\s?(\d[\d,.]*)\s?(k)?/) || [])[1];
    const trs = D.traders.slice();
    // direct lookup: a coin or trader by name
    const c = D.tokens.find((x) => x.sym.length > 1 && new RegExp('(^|[^a-z0-9])\\$?' + x.sym.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(s));
    const t = D.allTraders().find((x) => x.name.length > 3 && s.includes(x.name.toLowerCase()));
    if (t) return '<p><b>' + e(UI.tName(t)) + '</b> made <b class="' + U.cls(t.pnl[30]) + '">' + U.usd(t.pnl[30], { sign: true }) + '</b> over 30 days' + (t.roi[30] != null ? ' (' + U.roi(t.roi[30]) + ' roi)' : '') + ', ' + (t.win == null ? '' : t.win + '% of trades green, ') + 'average hold ' + U.hold(t.holdMin) + '.</p>' + trRow(t) + '<p>' + (t.holdMin < 1 ? 'they scalp in seconds. copying that needs fast fills, so keep size tiny.' : t.holdMin > 90 ? 'patient holder, easier to copy since you don’t need to be first in.' : 'mid-length holds, fine to copy at a small fixed size.') + '</p>';
    if (c) return '<p><b>' + e(c.sym) + '</b> is at ' + U.price(c.price) + ', ' + U.usd(c.mcap) + ' market cap, <span class="' + U.cls(c.ch.h1) + '">' + U.pct(c.ch.h1) + '</span> in the last hour and <span class="' + U.cls(c.ch.h24) + '">' + U.pct(c.ch.h24) + '</span> on the day. ' + U.int(c.buys1h || 0) + ' buys in the last hour, ' + U.usd(c.liq) + ' liquidity.</p>' + cRow(c) +
      '<p>' + (c.liq < 30000 ? 'liquidity is thin, big orders will move it a lot.' : c.ch.h1 > 50 ? 'it already ran hard this hour, chasing green candles is how people top-tick.' : 'liquidity is reasonable for its size.') + '</p>';
    if (/hyper|perp|leverage|long|short/.test(s)) {
      const top = D.hl.slice(0, 3);
      return '<p>top hyperliquid traders by 30-day pnl:</p>' + top.map((x) => trRow(x)).join('') + '<p>perps use leverage, so a copy can lose more than a spot buy. if you copy, cap the amount and set a stop.</p>';
    }
    if (/hot|trend|pump|moving|right now/.test(s)) {
      const hot = D.tokens.slice().sort((a, b) => b.attention - a.attention).slice(0, 4);
      return '<p>most attention right now (buys, volume and leader wallets combined):</p>' + hot.map((x) => cRow(x, 'heat ' + x.attention)).join('');
    }
    if (/buy|buying|holding|bag/.test(s)) {
      const hot = D.tokens.slice().sort((a, b) => b.leaders - a.leaders).slice(0, 4);
      return '<p>coins with the most leader wallets in them:</p>' + hot.map((x) => cRow(x, x.leaders + ' leaders in')).join('') + '<p>remember they got in earlier and cheaper than you would.</p>';
    }
    if (money || /low risk|safe|small|budget/.test(s)) {
      const amt = money ? +money.replace(/,/g, '') * (/\d\s?k/.test(s) ? 1000 : 1) : 50;
      const safe = trs.filter((x) => x.holdMin > 30 && x.win >= 55 && x.pnl[30] > 0).sort((a, b) => b.win - a.win).slice(0, 3);
      const per = Math.max(1, Math.round(amt / 10));
      return '<p>with $' + U.int(amt) + ', split it so one bad trade can’t sink you: about <b>$' + per + ' a trade</b> and a daily cap of <b>$' + Math.round(amt / 3) + '</b>. pick traders who hold for a while and win often:</p>' + safe.map((x) => trRow(x)).join('') + '<p>set a stop loss around 40%. there is no low-risk memecoin, only smaller risk.</p>';
    }
    if (/copy|follow|who|best|week|top/.test(s)) {
      const p = /week|7/.test(s) ? 7 : 30;
      const best = trs.filter((x) => x.pnl[p] > 0 && x.win >= 50).sort((a, b) => b.pnl[p] - a.pnl[p]).slice(0, 4);
      return '<p>best risk-adjusted traders over ' + (p === 7 ? 'the last week' : '30 days') + ' (profitable and winning at least half their trades):</p>' + best.map((x) => trRow(x, p)).join('') + '<p>tap one to see their trades, then hit copy and set your size.</p>';
    }
    return '<p>i can answer things like “who should i copy this week”, “what are top traders buying”, “what’s hot”, or ask about a coin (“$' + e((D.tokens[0] || { sym: 'SOL' }).sym) + '”) or a trader by name.</p>';
  }
})();
