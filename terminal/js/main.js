/* Fomo+ terminal · router, shell and live refresh. */
(function () {
  'use strict';
  const M = {};
  window.M = M;
  const main = document.getElementById('main'), app = document.getElementById('app');
  const ROUTES = [
    [/^\/terminal\/?$/, 'home'], [/^\/terminal\/traders\/?$/, 'traders'], [/^\/terminal\/coins\/?$/, 'coins'],
    [/^\/terminal\/portfolio\/?$/, 'portfolio'], [/^\/terminal\/inbox\/?$/, 'inbox'], [/^\/terminal\/token\/?$/, 'token'],
    [/^\/terminal\/t\/(.+?)\/?$/, 'trader', ['id']], [/^\/terminal\/c\/([^/]+)\/([^/]+)\/?$/, 'coin', ['chain', 'addr']], [/^\/terminal\/p\/([^/]+)\/?$/, 'perp', ['sym']],
    [/^\/terminal\/help\/?$/, 'help'], [/^\/terminal\/(login|signin)\/?$/, 'login'], [/^\/terminal\/(invite|rewards)\/?$/, 'invite'], [/^\/terminal\/resources\/?$/, 'resources'], [/^\/terminal\/support\/?$/, 'support'], [/^\/terminal\/settings\/?$/, 'settings']
  ];
  let cur = null, curParams = {};
  const scrollMem = {};

  function match(path) {
    for (const r of ROUTES) { const m = path.match(r[0]); if (m) { const p = {}; (r[2] || []).forEach((k, i) => { p[k] = decodeURIComponent(m[i + 1]); }); return [P[r[1]], p]; } }
    return [P.notFound, {}];
  }
  function render(keepScroll) {
    UI.reset(); UI.closeModal(); UI.onCopy = null; UI.onFav = null; UI.onAuth = () => render(true);
    const [pg, params] = match(location.pathname);
    cur = pg; curParams = params;
    const top = main.scrollTop;
    document.body.classList.toggle('is-login', pg === P.login);
    main.innerHTML = pg.render(params);
    document.title = (pg.title === 'home' ? 'Fomo+ terminal' : pg.title + ' · Fomo+ terminal');
    document.querySelectorAll('.nav-i[data-nav], .top-invite').forEach((a) => a.classList.toggle('on', a.dataset.nav === pg.nav));
    if (pg.mount) pg.mount(main.firstElementChild || main, params);
    if (keepScroll) main.scrollTop = top; else main.scrollTop = scrollMem[location.pathname + location.search] || 0;
  }
  UI.nav = (path, replace) => {
    scrollMem[location.pathname + location.search] = main.scrollTop;
    const same = path === location.pathname + location.search;
    if (replace || same) history.replaceState(null, '', path); else history.pushState(null, '', path);
    if (!same) delete scrollMem[path];
    render(same && replace);
  };
  window.addEventListener('popstate', () => render());

  // links and clickable tiles/rows
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target.closest('a[data-link]');
    if (a) { ev.preventDefault(); UI.hideHC(); UI.nav(a.getAttribute('href')); return; }
    if (ev.target.closest('a,button,input,label,iframe,.dd')) return;
    const go = ev.target.closest('[data-go], tr[data-href]');
    if (go) { UI.hideHC(); UI.nav(go.dataset.go || go.dataset.href); }
  });
  document.addEventListener('auxclick', (ev) => { const go = ev.button === 1 && ev.target.closest('[data-go], tr[data-href]'); if (go && !ev.target.closest('a,button')) window.open(go.dataset.go || go.dataset.href, '_blank'); });

  // shell
  const setOpen = (o) => { app.classList.toggle('open', o); document.getElementById('sideToggle').setAttribute('aria-expanded', o); U.save('side', o); };
  document.getElementById('sideToggle').addEventListener('click', () => setOpen(!app.classList.contains('open')));
  setOpen(U.load('side', innerWidth > 1400));
  document.querySelector('[data-act=search]').addEventListener('click', () => UI.search());
  // top bar: search field opens the palette, venue icons, live state of the hyperliquid feed
  const ts = document.getElementById('topSearch'), tsi = ts.querySelector('input');
  ts.addEventListener('submit', (ev) => { ev.preventDefault(); UI.search(tsi.value); tsi.value = ''; });
  tsi.addEventListener('focus', () => { const v = tsi.value; tsi.value = ''; tsi.blur(); UI.search(v); });
  document.getElementById('topSearchBtn').addEventListener('click', () => UI.search());
  document.querySelectorAll('.top .si[data-v]').forEach((el) => { el.innerHTML = U.VENUES[el.dataset.v].svg; });
  M.src = () => { const hl = document.getElementById('srcHl'), ok = D.live.perps !== false; hl.classList.toggle('off', !ok); hl.title = ok ? 'hyperliquid is live: perps prices streaming' : 'hyperliquid: showing a snapshot, live feed unreachable'; };
  document.getElementById('navAccount').addEventListener('click', () => UI.accountMenu());
  document.getElementById('askBtn').addEventListener('click', () => UI.ask());

  M.badge = () => {
    const seen = U.load('inboxSeen', 0), n = D.activity.filter((x) => x.t > seen).length, b = document.getElementById('inboxBadge');
    b.hidden = !n || (cur && cur === P.inbox); b.textContent = n > 99 ? '99+' : n;
  };

  // boot: render from snapshot immediately, then swap in live data
  async function boot() {
    try { const ref = new URLSearchParams(location.search).get('ref'); if (ref && /^[a-z0-9]{3,20}$/i.test(ref) && !U.load('ref', null)) U.save('ref', ref.toLowerCase()); } catch (_) {}
    UI.renderAccount();
    const first = Promise.all([D.refreshTokens(), D.refreshPerps()]);
    // don't hold the page hostage to slow apis: after 2.5s render whatever we have
    await Promise.race([first, new Promise((r) => setTimeout(r, 2500))]);
    if (!D.tokens.length) { D.live.tokens = false; await D.refreshTokens.call(null).catch(() => {}); }
    D.seedActivity(); D.seedTheses();
    if (U.load('inboxSeen', 0) === 0) U.save('inboxSeen', Date.now() - 20 * 60e3);
    render();
    document.getElementById('boot').classList.add('gone');
    setTimeout(() => document.getElementById('boot').remove(), 500);
    M.badge(); M.src();
    // privy: finish a google/apple redirect, or refresh a saved privy session, without blocking first paint
    if (/privy_/.test(location.search)) UI.authLoad().catch(() => UI.toast('sign-in could not finish, try again', 'bad'));
    else if (UI.user && UI.user.privy) { const warm = () => UI.authLoad().catch(() => {}); if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500); }
    window.addEventListener('fomo:auth', (ev) => { if (ev.detail.type === 'login' && location.pathname.startsWith('/terminal/login')) { const n = U.load('authNext', '/terminal'); UI.nav(/^\/terminal/.test(n) && !/login/.test(n) ? n : '/terminal'); } });
    first.then(() => { if (cur && cur.on && cur.on.tokens) cur.on.tokens(); });
    D.on('tokens', () => { if (cur && cur.on && cur.on.tokens) cur.on.tokens(); });
    D.on('perps', () => { M.src(); if (cur && cur.on && cur.on.perps) cur.on.perps(); });
    D.on('activity', (ev) => { if (cur && cur.on && cur.on.activity) cur.on.activity(ev); M.badge(); });
    setInterval(() => { if (!document.hidden) D.refreshTokens(); }, 30000);
    setInterval(() => { if (!document.hidden) D.refreshPerps(); }, 15000);
    (function loop() { setTimeout(() => { if (!document.hidden) D.tick(); loop(); }, 3500 + Math.random() * 5500); })();
  }
  boot();
})();
