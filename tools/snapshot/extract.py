#!/usr/bin/env python3
"""Build terminal/js/snapshot.js from saved copies of the public fomo.family leaderboard pages.

usage: python3 tools/snapshot/extract.py [--at 2026-12-10T05:58:00Z] [--base terminal/js/snapshot.js] <home.html> <traders.html> <coins.html> [more pages...]
Every page is optional past the first; pages are told apart by their <h1>. Re-run with fresh saves to refresh.
--base starts from an existing snapshot and lays the new pages over it: a fresh traders page replaces the board and every
listed trader's stats and picture, everything the new pages don't cover is kept.
"""
import json, re, sys, datetime
from bs4 import BeautifulSoup

OUT = 'terminal/js/snapshot.js'
AV_ORIGIN = 'https://fomo.family'  # avatars are served by the parent site
# tokens left out on purpose (slurs in the name)
SKIP_TOKENS = {'QIGGA'}

def num(s):
    """'+$436.7k' -> 436700, '−45%' -> -45, '$0.000913' -> 0.000913, '1,898' -> 1898"""
    if s is None: return None
    s = s.strip().replace('−', '-').replace(',', '')
    m = re.search(r'(-?)\+?\$?(-?[\d.]+)\s*([kmb]?)', s, re.I)
    if not m: return None
    v = float(m.group(2)) * {'': 1, 'k': 1e3, 'm': 1e6, 'b': 1e9}[m.group(3).lower()]
    if m.group(1) == '-' or s.startswith('-'): v = -abs(v)
    return round(v, 10)

def hold_min(s):
    m = re.match(r'([\d.]+)\s*(s|m|h|d)', (s or '').strip())
    if not m: return None
    return round(float(m.group(1)) * {'s': 1 / 60, 'm': 1, 'h': 60, 'd': 1440}[m.group(2)], 4)

def venues_of(label):
    label = (label or '').lower(); v = []
    if 'fomo' in label: v.append('fomo')
    if 'pump' in label: v.append('pumpfun')
    return v

CHAIN = {'solana': 'solana', 'bnb': 'bsc', 'bsc': 'bsc', 'eth': 'ethereum', 'ethereum': 'ethereum', 'base': 'base', 'robinhood': 'robinhood', 'hyperliquid': 'hyperliquid', 'elysium': 'elysium'}

def pfp(svg):
    """compact params of the deterministic infinity pfp:
       [bg x1,y1,x2,y2, bg c0,c1, grad c0,c1, glow [cx,cy,color]|0, strokes [c]|[cl,cr] ('g' = gradient), width, rotation]"""
    if svg is None: return None
    gs = svg.find_all('lineargradient')
    def stops(g): return [s.get('stop-color') for s in g.find_all('stop')]
    b = gs[0]; g = gs[1]
    pc = lambda v: float(v.rstrip('%'))
    circ = svg.find('circle')
    glow = [int(float(circ['cx'])), int(float(circ['cy'])), circ['fill']] if circ else 0
    paths = svg.find_all('path')
    strokes = ['g' if p['stroke'].startswith('url(') else p['stroke'] for p in paths]
    rot = re.search(r'rotate\(([-\d.]+)\)', svg.find('g', transform=True)['transform']).group(1)
    return [pc(b['x1']), pc(b['y1']), pc(b['x2']), pc(b['y2'])] + stops(b) + stops(g) + [glow, strokes, int(float(paths[0]['stroke-width'])), float(rot)]

def av_src(img):
    if img is None or not img.get('src', '').startswith('/api/avatar/'): return None
    return img['src'].split('?')[0][len('/api/avatar/'):]

traders = {}   # key: lowercase slug
def T(slug, _force=False, **kw):
    k = slug.lower()
    t = traders.setdefault(k, {'id': k, 'slug': slug})
    for a, v in kw.items():
        if v is None or v == [] or v == '': continue
        if a == 'venues':
            t[a] = sorted(set(t.get(a, [])) | set(v), key=['fomo', 'pumpfun'].index)
        elif a == 'chains':
            t[a] = list(dict.fromkeys(v if _force else t.get(a, []) + v))
        elif a == 'rails':
            t[a] = list(dict.fromkeys(t.get(a, []) + v))
        elif _force or a not in t or a in ('pnl30', 'roi30', 'win', 'holdMin'):
            t[a] = v
    return t

hl = {}; tokens = {}; perps = []; theses = []; buys = []; rails = {}; featured = None

def tok_from_logo(wrap, chain, addr, sym, **kw):
    k = chain + '/' + addr
    t = tokens.setdefault(k, {'chain': chain, 'addr': addr, 'sym': sym})
    if wrap is not None:
        tl = wrap.select_one('.tlogo')
        if tl is not None and 'bg' not in t:
            m = re.search(r'rgb\((\d+), (\d+), (\d+)\)', tl.get('style', ''))
            if m: t['bg'] = '#%02x%02x%02x' % tuple(map(int, m.groups()))
        img = wrap.select_one('.tlogo img')
        if img is not None and img.get('src', '').startswith(('https://cdn.dexscreener.com/', 'https://assets.geckoterminal.com/')) and 'logo' not in t:
            t['logo'] = img['src'].split('?')[0]
    for a, v in kw.items():
        if v is not None and a not in t: t[a] = v
    return t

def href_tok(h):
    m = re.match(r'/token/([^/]+)/([^/?#]+)', h or '')
    return (CHAIN.get(m.group(1), m.group(1)), m.group(2)) if m else (None, None)

def pile(cell):
    out = []
    for a in cell.select('a.dc-ring'):
        slug = a['href'][3:]
        T(slug, name=a.get('title'), pfp=pfp(a.select_one('svg.pfp')), av=av_src(a.select_one('img')), venues=venues_of((a.select_one('.v2-avb') or {}).get('title')))
        out.append(slug.lower())
    return out

def home(s):
    global featured
    for sv in s.select('section.hm-live a.hm-pill'):
        lab = sv.get('aria-label', '')
        m = re.match(r'@?(\S+) bought \$([\d.,]+[kmb]?) of (.+?), (.+) ago', lab)
        if not m: continue
        ch, ad = href_tok(sv['href'])
        tok_from_logo(sv, ch, ad, m.group(3))
        img = sv.select_one('.hm-pill-by img'); who = m.group(1)
        T(who, name=m.group(1), pfp=pfp(sv.select_one('.hm-pill-by svg.pfp')), av=av_src(img))
        buys.append({'trader': who.lower(), 'token': ch + '/' + ad, 'usd': num(m.group(2)), 'ago': m.group(4)})
    hero = s.select_one('section.hm-hero')
    if hero:
        a = hero.select_one('a.hm-hero-name'); slug = a['href'][3:]
        T(slug, name=a.get('title'), pfp=pfp(hero.select_one('svg.pfp')), av=av_src(hero.select_one('.hm-hero-av img')), venues=venues_of(hero.select_one('.pf-marks').get('aria-label')),
          pnl30=num(hero.select_one('.hm-hero-pnl b').get_text()), roi30=num(hero.select('.hm-chip b')[0].get_text()), win=num(hero.select('.hm-chip b')[1].get_text()))
        featured = slug.lower()
        pl = hero.select_one('.hm-hero-curve polyline')  # the 30-day pnl curve fomo.family draws for the featured trader
        if pl is not None:
            ys = [float(pt.split(',')[1]) for pt in pl['points'].split()]
            T(slug, curve30=[round(1 - y / 150, 4) for y in ys])  # 0 = bottom of the box, 1 = top
        gl = hero.select_one('.hm-hero-glow')
        m2 = re.search(r'rgba?\([^)]*\)', gl.get('style', '')) if gl is not None else None
        if m2: T(slug, glow=m2.group(0))
    for sec in s.select('section.hm-sec'):
        name = sec.find('h2').get_text(strip=True); ids = []
        for art in sec.select('article.tc'):
            cov = art.select_one('a.hm-cover'); h = cov['href']
            big = num(art.select_one('.hm-big').get_text()); sub = art.select_one('.hm-sub').get_text(' ', strip=True).replace('−', '-')
            roi = re.search(r'roi\s*([-+]?[\d.]+)%', sub); hold = re.search(r'holds\s*([\d.]+\s*[smhd])', sub); cop = re.search(r'([\d.]+k?)\s*copiers', sub)
            if h.startswith('/t/hl/'):
                addr = h[6:]
                hl[addr] = dict(hl.get(addr, {}), addr=addr, pnl30=big, roi30=float(roi.group(1)) if roi else None, pfp=pfp(art.select_one('svg.pfp')))
                ids.append('hl/' + addr); continue
            slug = h[3:]
            img = art.select_one('.hm-tav img')
            T(slug, name=art.select_one('.hm-rk .hm-ell').get_text(strip=True), pfp=pfp(art.select_one('svg.pfp')), av=av_src(img),
              venues=venues_of((art.select_one('.pf-marks') or {}).get('aria-label')), pnl30=big,
              roi30=float(roi.group(1)) if roi else None, holdMin=hold_min(hold.group(1)) if hold else None,
              copyCopiers=num(cop.group(1)) if cop else None, rails=[name])
            ids.append(slug.lower())
        for art in sec.select('article.hm-tok'):
            cov = art.select_one('a.hm-cover'); ch, ad = href_tok(cov['href'])
            sym = art.select_one('.hm-tok-sym').get_text(strip=True)
            mv = art.select_one('.hm-tok-mv'); ft = art.get_text(' ', strip=True)
            mc = re.search(r'mcap \$([\d.]+[kmb]?)', ft); hot = re.search(r'attention (\d+)/100 over 24 h: (\d+) leaders bought · (\d+) theses · (\d+) accounts', str(art))
            vol = re.search(r'vol \$([\d.]+[kmb]?)', ft); paid = re.search(r'paid (\d+h) ago', ft); adds = re.search(r'(\d+) adds?', ft)
            t = tok_from_logo(art, ch, ad, sym)
            if mv and 'n/a' not in mv.get_text():
                t.setdefault('ch1h', num(mv.get_text().split('%')[0] + '%'))
            if mc: t.setdefault('mcap', num('$' + mc.group(1)))
            if hot: t.update(attention=int(hot.group(1)), bought24=int(hot.group(2)), theses=int(hot.group(3)), xAccounts=int(hot.group(4)))
            if vol: t.setdefault('vol24', num('$' + vol.group(1)))
            if paid: t['paidAgo'] = paid.group(1)
            if adds: t['favAdds'] = int(adds.group(1))
            ids.append(ch + '/' + ad)
        for a in sec.select('a.mj-tile'):
            sub = a.select_one('.mj-sub').get_text(' ', strip=True)
            lev = re.search(r'up to (\d+)×', sub); vol = re.search(r'\$([\d.]+[kmb]) traded', sub)
            sym = a.select_one('.mj-sym').get_text(strip=True)
            if not any(p['sym'] == sym for p in perps):
                perps.append({'sym': sym, 'price': num(a.select_one('.mj-px').get_text()), 'ch': num(a.select_one('.mj-chg').get_text()), 'lev': int(lev.group(1)) if lev else None, 'vol': num('$' + vol.group(1)) if vol else None})
            ids.append('perp/' + sym)
        rails[name] = ids
    for art in s.select('article.hm-th'):
        a = art.select_one('a.hm-th-n'); slug = a['href'][3:]
        T(slug, name=a.get_text(strip=True), pfp=pfp(art.select_one('svg.pfp')), av=av_src(art.select_one('.v2-av img')), venues=venues_of((art.select_one('.v2-avb') or {}).get('title')))
        tk = art.select_one('a.hm-th-tok'); ch, ad = href_tok(tk['href']) if tk else (None, None)
        if tk: tok_from_logo(tk, ch, ad, tk.select_one('b').get_text(strip=True))
        q = art.select_one('.hm-th-q span:not(.hm-th-qm)')
        pnl = art.select_one('.hm-th-pnl'); strip = art.select_one('.hm-th-strip')
        ptx = pnl.get_text() if pnl else ''
        pct = re.search(r'\(([-+−]?[\d.,]+)%\)', ptx) or (re.match(r'\s*([-+−]?[\d.,]+)%', ptx) if '$' not in ptx else None)
        dims = strip.find_all('span', class_='dim', recursive=False) if strip else []
        last = dims[-1].get_text(' ', strip=True) if dims else ''
        ent = re.findall(r'\$[\d.]+[kmb]?', last)
        if not last.startswith('entry'): ent = [None] + ent
        tag = art.select_one('.pf-tag')
        txt = q.get_text(' ', strip=True) if q else ''
        if any(x['trader'] == slug.lower() and x['text'] == txt for x in theses): continue
        theses.append({'trader': slug.lower(), 'token': ch + '/' + ad if tk else None, 'text': txt,
                       'when': art.select_one('.hm-th-when').get_text(strip=True).lstrip('· ').strip(), 'featured': 'feat' in art.get('class', []),
                       'venue': 'pumpfun' if tag and 'pump' in ' '.join(tag.get('class', [])) else 'fomo',
                       'pnlUsd': num(ptx.split('(')[0]) if '$' in ptx else None, 'since': 'call' if 'since call' in str(strip) else 'post', 'pnlPct': num(pct.group(1) + '%') if pct else None,
                       'entryMcap': num(ent[0]) if len(ent) > 0 and ent[0] else None, 'nowMcap': num(ent[1]) if len(ent) > 1 else None})

def traders_page(s):
    rank = []
    for tr in s.select('table.dc-table tbody tr'):
        td = tr.find_all('td', recursive=False)
        a = tr.select_one('a.dc-who'); slug = a['href'][3:]
        dim = a.select_one('.dim').get_text(' ', strip=True).split(' · ')
        x = dim[0][1:] if dim[0].startswith('@') else None
        # '@handle · elysium · solana' or '@handle · 4 chains': every part after the handle is a chain
        chains = [CHAIN.get(c.strip(), c.strip()) for p in (dim[1:] if x else dim) for c in p.split(',') if c.strip()]
        T(slug, _force=True, name=a.select_one('.dc-wn').get_text(strip=True), x=x, chains=chains, pfp=pfp(a.select_one('svg.pfp')), av=av_src(a.select_one('img')),
          venues=venues_of((a.select_one('.pf-marks') or {}).get('aria-label')), pnl30=num(td[2].get_text()), upnl=num(td[3].get_text()),
          roi30=num(td[4].get_text()), win=num(td[5].get_text()), holdMin=hold_min(td[6].get_text()), trades=num(td[7].get_text()),
          bags=num(td[8].get_text()), vol=num(td[9].get_text()), copyCopiers=num(td[10].get_text()), board=True)
        rank.append(slug.lower())
    tot = re.search(r'tracked<span class="dc-seg-n">([\d,]+)', str(s))
    return rank, int(tot.group(1).replace(',', '')) if tot else None

def coins_page(s):
    order = []
    for tr in s.select('table tbody tr'):
        td = tr.find_all('td', recursive=False)
        if len(td) < 8: continue
        a = td[0].select_one('a.dc-who'); ch, ad = href_tok(a['href'])
        sym = a.select_one('.dc-wn').get_text(strip=True)
        nm = td[0].select_one('.sg-tok-n .dim')
        lead = td[5]; ld = lead.find('b'); oth = lead.select_one('.dim')
        t = tok_from_logo(td[0], ch, ad, sym, name=nm.get_text(strip=True) if nm else sym)
        t.update(price=num(td[1].get_text()), sinceEntry=num(td[2].get_text()), mcap=num(td[3].get_text()), liq=num(td[4].get_text()),
                 leaders=int(ld.get_text()) if ld else 0, leadersNew=int(num(oth.get_text())) if oth else 0, buys1h=num(td[6].get_text()), top=pile(td[7]))
        order.append(ch + '/' + ad)
    for a in s.select('a.mj-tile'):
        sym = a.select_one('.mj-sym').get_text(strip=True)
        if any(p['sym'] == sym for p in perps): continue
        sub = a.select_one('.mj-sub').get_text(' ', strip=True) if a.select_one('.mj-sub') else ''
        lev = re.search(r'up to (\d+)×', sub); vol = re.search(r'\$([\d.]+[kmb]) traded', sub)
        perps.append({'sym': sym, 'price': num(a.select_one('.mj-px').get_text()), 'ch': num(a.select_one('.mj-chg').get_text()), 'lev': int(lev.group(1)) if lev else None, 'vol': num('$' + vol.group(1)) if vol else None})
    return order

board, total, coin_order = [], None, []
base_board, base_total = [], None
args = sys.argv[1:]; at = None
tracked = None
while args and args[0] in ('--at', '--tracked', '--base'):
    if args[0] == '--at': at = args[1]
    elif args[0] == '--base':
        b = open(args[1], encoding='utf-8').read(); b = json.loads(b[b.index('{'):b.rindex('}') + 1])
        for t in b['traders']: t.pop('board', None); traders[t['id']] = t
        for h in b['hl']: hl[h['addr']] = h
        for t in b['tokens']: tokens[t['chain'] + '/' + t['addr']] = t
        coin_order = [t['chain'] + '/' + t['addr'] for t in b['tokens']]
        perps[:] = b['perps']; theses[:] = b['theses']; buys[:] = b['buys']; rails.update(b['rails'])
        featured = b['featured']; base_board = b['board']; base_total = b.get('trackedTotal')
    else: tracked = int(args[1].replace(',', ''))
    args = args[2:]
at = datetime.datetime.fromisoformat(at.replace('Z', '+00:00')) if at else datetime.datetime.now(datetime.timezone.utc)
for f in args:
    raw = open(f, encoding='utf-8').read()
    s = BeautifulSoup(raw[raw.find('<'):], 'lxml')
    h1 = (s.find('h1') or s.new_tag('x')).get_text(strip=True)
    home(s)
    if h1.startswith('traders'):
        r, n = traders_page(s); board += [x for x in r if x not in board]; total = n or total
    elif h1.startswith('coins'):
        coin_order += [x for x in coins_page(s) if x not in coin_order]

if not board: board = base_board
total = total or base_total
for k in [k for k, t in tokens.items() if t['sym'] in SKIP_TOKENS]: del tokens[k]
coin_order = [k for k in coin_order if k in tokens]
for t in tokens.values():
    if 'top' in t: t['top'] = [x for x in t['top'] if x in traders]
for th in theses:
    if th['token'] not in tokens: th['token'] = None

data = {'asOf': at.date().isoformat(), 'asOfTs': int(at.timestamp() * 1000), 'source': 'fomo.family public leaderboard', 'avOrigin': AV_ORIGIN, 'trackedTotal': tracked or total,
        'featured': featured, 'board': board, 'traders': list(traders.values()), 'hl': list(hl.values()), 'tokens': [tokens[k] for k in coin_order] + [t for k, t in tokens.items() if k not in coin_order],
        'perps': perps, 'theses': theses, 'buys': buys, 'rails': rails}
js = ('/* Fomo+ terminal · snapshot of the public fomo.family leaderboard (traders, coins, theses), saved ' + data['asOf'] + '.\n'
      '   generated by tools/snapshot/extract.py, do not edit by hand. */\nwindow.SNAP = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(OUT, 'w', encoding='utf-8').write(js)
print('traders', len(traders), 'on board', len(board), 'hl', len(hl), 'tokens', len(tokens), 'perps', len(perps), 'theses', len(theses), 'buys', len(buys), 'bytes', len(js))
