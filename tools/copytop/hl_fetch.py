#!/usr/bin/env python3
"""Pull copy.top's public data for every hyperliquid trader on their board into a raw cache (one folder per wallet).

usage: python3 tools/copytop/hl_fetch.py <saved copy.top hyperliquid table .html/.md> [--out /tmp/copytop-hl] [--workers 6] [--fresh]
Wallets come from the /t/hl/<address> links in the saved table. Endpoints are the ones copy.top's own trader page calls:
  /api/hl/traders/<addr>        profile, score and its parts, metrics, curves, recent fills
  /api/hl/traders/<addr>/deep   60 days: closed trades, pnl by day, markets, long vs short, how trades end, money in and out
Then run tools/copytop/hl_build.py with the same saved table.
"""
import json, os, re, sys, time, argparse
from concurrent.futures import ThreadPoolExecutor
import requests

API = 'https://copy.top/api/hl/traders/'
S = requests.Session(); S.headers['User-Agent'] = 'Mozilla/5.0 (snapshot)'

def get(url, tries=5):
    for i in range(tries):
        try:
            r = S.get(url, timeout=40)
            if r.status_code == 404: return None
            if r.status_code == 429 or r.status_code >= 500: raise IOError(r.status_code)
            return r.json()
        except Exception as ex:
            if i == tries - 1: print('  fail', url, ex, file=sys.stderr); return None
            time.sleep(1.5 * (i + 1) ** 2)

def addrs(path):
    raw = open(path, encoding='utf-8').read()
    return list(dict.fromkeys(a.lower() for a in re.findall(r'href="/t/hl/(0x[0-9a-fA-F]{40})"', raw)))

def one(a, out, fresh):
    d = os.path.join(out, a)
    if not fresh and os.path.exists(os.path.join(d, 'done')): return
    os.makedirs(d, exist_ok=True)
    p = get(API + a)
    if not p: print('  no profile', a); return
    json.dump(p, open(os.path.join(d, 'trader.json'), 'w'))
    dp = get(API + a + '/deep')
    if not dp: print('  no deep yet', a); return  # copy.top answers 503 while it reads a wallet; re-run later to pick these up
    json.dump(dp, open(os.path.join(d, 'deep.json'), 'w'))
    open(os.path.join(d, 'done'), 'w').write(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('table'); ap.add_argument('--out', default='/tmp/copytop-hl'); ap.add_argument('--workers', type=int, default=6); ap.add_argument('--fresh', action='store_true')
    a = ap.parse_args()
    hs = addrs(a.table); print(len(hs), 'wallets')
    n = [0]
    def run(h):
        one(h, a.out, a.fresh); n[0] += 1
        if n[0] % 25 == 0: print(n[0], '/', len(hs), flush=True)
    with ThreadPoolExecutor(a.workers) as ex: list(ex.map(run, hs))
    print('done')
