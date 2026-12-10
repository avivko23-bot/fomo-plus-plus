#!/usr/bin/env python3
"""Pull every board trader's public copy.top data into a raw cache (one folder per trader).

usage: python3 tools/copytop/fetch.py [--out /tmp/copytop-raw] [--only handle,handle] [--workers 10]
Reads the board from terminal/js/snapshot.js. Endpoints are the public ones copy.top's own trader page calls.
Re-running skips traders already cached unless --fresh. Then run tools/copytop/build.py.
"""
import json, os, sys, time, argparse, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import requests

API = 'https://copy.top/api'
S = requests.Session(); S.headers['User-Agent'] = 'Mozilla/5.0 (snapshot)'

def get(path, tries=5):
    for i in range(tries):
        try:
            r = S.get(API + path, timeout=30)
            if r.status_code == 429 or r.status_code >= 500: raise IOError(r.status_code)
            if r.status_code == 404: return None
            return r.json()
        except Exception as ex:
            if i == tries - 1: print('  fail', path, ex, file=sys.stderr); return None
            time.sleep(1.5 * (i + 1) ** 2)

def snapshot(snap='terminal/js/snapshot.js'):
    s = open(snap, encoding='utf-8').read()
    return json.loads(s[s.index('window.SNAP = ') + 14:].rstrip().rstrip(';'))
AV = {t['id']: t.get('av') or '' for t in snapshot()['traders']}

def board():
    j = snapshot()
    by = {t['id']: t for t in j['traders']}
    return [by[i]['slug'] for i in j['board'] if i in by]

def one(slug, out, fresh):
    d = os.path.join(out, slug.lower())
    if not fresh and os.path.exists(os.path.join(d, 'done')): return
    os.makedirs(d, exist_ok=True)
    p = get('/traders/' + urllib.parse.quote(slug))
    if not p and AV.get(slug.lower(), '').startswith('pf_'): p = get('/traders/' + AV[slug.lower()])  # pump.fun-only traders go by their pf_ id on copy.top
    if not p: print('  no profile', slug); return
    h = urllib.parse.quote(p.get('handle') or slug)   # handles are case sensitive past the profile call
    T = '/traders/' + h
    R = {'profile': p,
         'stats30': get(T + '/stats?chain=all'), 'stats7': get(T + '/stats?chain=all&window=7d'), 'stats60': get(T + '/stats?chain=all&window=60d'),
         'theses': get(T + '/theses'), 'money': get(T + '/money'), 'circle': get(T + '/circle'), 'after': get(T + '/after'),
         'balance': get(T + '/balance')}
    # positions come 50 at a time per sort, so ask each sort both ways and merge
    for st, sorts in (('open', ['size', 'pnl', 'date']), ('closed', ['pnl', 'date', 'size'])):
        rows, total = {}, 0
        for so in sorts:
            for dr in ('', '&dir=asc'):
                r = get(T + '/positions?state=' + st + '&limit=50&sort=' + so + dr)
                if not r: continue
                total = max(total, r.get('total') or 0)
                for x in r.get('rows') or []: rows.setdefault((x['chain'], x['token'], x.get('wallet')), x)
            if len(rows) >= total: break
        R['pos_' + st] = {'total': total, 'rows': list(rows.values())}
    acts, before = [], None
    for _ in range(4):
        r = get(T + '/activity?side=all&limit=60' + ('&before=' + urllib.parse.quote(before) if before else ''))
        if not r: break
        acts += r.get('rows') or []; before = r.get('next')
        if not before: break
    R['activity'] = acts
    for k, v in R.items(): json.dump(v, open(os.path.join(d, k + '.json'), 'w'))
    a = S.get(API + '/avatar/' + h, timeout=30)
    if a.ok and a.headers.get('content-type', '').startswith('image/'): open(os.path.join(d, 'avatar.' + a.headers['content-type'].split('/')[1].split(';')[0]), 'wb').write(a.content)
    open(os.path.join(d, 'done'), 'w').write(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/copytop-raw'); ap.add_argument('--only'); ap.add_argument('--workers', type=int, default=10); ap.add_argument('--fresh', action='store_true')
    a = ap.parse_args()
    hs = a.only.split(',') if a.only else board()
    print(len(hs), 'traders')
    n = [0]
    def run(h):
        one(h, a.out, a.fresh); n[0] += 1
        if n[0] % 25 == 0: print(n[0], '/', len(hs), flush=True)
    with ThreadPoolExecutor(a.workers) as ex: list(ex.map(run, hs))
    print('done')
