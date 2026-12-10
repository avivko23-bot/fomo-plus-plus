#!/usr/bin/env python3
"""Add the traders in a saved copy.top traders table (the dc-table one: realized 30d, upnl, roi, win rate, holds, trades, bags,
volume, copiers) to the board in terminal/js/snapshot.js, after the traders already on it. A trader already on the board keeps
their place and gets the fresh numbers. Then run fetch.py --only <the new ones> and build.py for their profiles and pictures.

usage: python3 tools/copytop/add_board.py <table.html/.md> [--print-new]
"""
import json, re, sys
from bs4 import BeautifulSoup
SNAP = 'terminal/js/snapshot.js'

# same parsing as tools/snapshot/extract.py (traders_page), kept here so that script's run isn't triggered on import
def num(s):
    if s is None: return None
    s = s.strip().replace('−', '-').replace(',', '')
    m = re.search(r'(-?)\+?\$?(-?[\d.]+)\s*([kmb]?)', s, re.I)
    if not m: return None
    v = float(m.group(2)) * {'': 1, 'k': 1e3, 'm': 1e6, 'b': 1e9}[m.group(3).lower()]
    if m.group(1) == '-' or s.startswith('-'): v = -abs(v)
    return round(v, 10)

def hold_min(s):
    m = re.match(r'([\d.]+)\s*(s|m|h|d)', (s or '').strip())
    return round(float(m.group(1)) * {'s': 1 / 60, 'm': 1, 'h': 60, 'd': 1440}[m.group(2)], 4) if m else None

CHAIN = {'solana': 'solana', 'bnb': 'bsc', 'bsc': 'bsc', 'eth': 'ethereum', 'ethereum': 'ethereum', 'base': 'base', 'robinhood': 'robinhood', 'hyperliquid': 'hyperliquid', 'elysium': 'elysium'}

def pfp(svg):
    """[bg x1,y1,x2,y2, bg c0,c1, grad c0,c1, glow [cx,cy,color]|0, strokes, width, rotation], as extract.py"""
    if svg is None: return None
    gs = svg.find_all('lineargradient'); stops = lambda g: [s.get('stop-color') for s in g.find_all('stop')]
    b, g = gs[0], gs[1]; pc = lambda v: float(v.rstrip('%'))
    circ = svg.find('circle'); glow = [int(float(circ['cx'])), int(float(circ['cy'])), circ['fill']] if circ else 0
    paths = svg.find_all('path'); strokes = ['g' if p['stroke'].startswith('url(') else p['stroke'] for p in paths]
    rot = re.search(r'rotate\(([-\d.]+)\)', svg.find('g', transform=True)['transform']).group(1)
    return [pc(b['x1']), pc(b['y1']), pc(b['x2']), pc(b['y2'])] + stops(b) + stops(g) + [glow, strokes, int(float(paths[0]['stroke-width'])), float(rot)]

def venues_of(label):
    label = (label or '').lower(); return [v for k, v in (('fomo', 'fomo'), ('pump', 'pumpfun')) if k in label]

def main():
    src = sys.argv[1]; raw = open(src, encoding='utf-8').read()
    s = BeautifulSoup(raw[raw.find('<'):], 'lxml')
    t0 = open(SNAP, encoding='utf-8').read(); head = t0[:t0.index('window.SNAP = ')]
    snap = json.loads(t0[t0.index('window.SNAP = ') + 14:].rstrip().rstrip(';'))
    by = {t['id']: t for t in snap['traders']}; board = snap['board']; new = []
    for tr in s.select('table.dc-table tbody tr'):
        td = tr.find_all('td', recursive=False); a = tr.select_one('a.dc-who'); slug = a['href'][3:]; k = slug.lower()
        dim = a.select_one('.dim').get_text(' ', strip=True).split(' · ')
        x = dim[0][1:] if dim[0].startswith('@') else None
        chains = [CHAIN.get(c.strip(), c.strip()) for p in (dim[1:] if x else dim) for c in p.split(',') if c.strip()]
        img = a.select_one('img'); av = img['src'].split('?')[0][len('/api/avatar/'):] if img is not None and img.get('src', '').startswith('/api/avatar/') else None
        kw = dict(name=a.select_one('.dc-wn').get_text(strip=True), x=x, chains=chains, pfp=pfp(a.select_one('svg.pfp')), av=av,
                  pnl30=num(td[2].get_text()), upnl=num(td[3].get_text()), roi30=num(td[4].get_text()), win=num(td[5].get_text()), holdMin=hold_min(td[6].get_text()),
                  trades=num(td[7].get_text()), bags=num(td[8].get_text()), vol=num(td[9].get_text()), copyCopiers=num(td[10].get_text()), board=True)
        t = by.get(k)
        if not t: t = by[k] = {'id': k, 'slug': slug}; snap['traders'].append(t)
        vs = venues_of((a.select_one('.pf-marks') or {}).get('aria-label'))
        if vs: t['venues'] = sorted(set(t.get('venues', [])) | set(vs), key=['fomo', 'pumpfun'].index)
        for f, v in kw.items():
            if v is not None and v != [] and v != '': t[f] = v
        if k not in board: board.append(k); new.append(slug)
    open(SNAP, 'w', encoding='utf-8').write(head + 'window.SNAP = ' + json.dumps(snap, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(len(new), 'new on the board, now', len(board), file=sys.stderr)
    if '--print-new' in sys.argv: print(','.join(new))

if __name__ == "__main__": main()
