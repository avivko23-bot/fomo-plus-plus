#!/usr/bin/env python3
"""Turn the raw copy.top hyperliquid cache from hl_fetch.py into what the terminal ships:
  terminal/hl/<address>.json   one wallet's copy.top profile (score and its parts, metrics, curves, 60 days of closed trades,
                               pnl by day, markets, long vs short, how trades end, money in and out), loaded when the page opens
and the hyperliquid board in terminal/js/snapshot.js (SNAP.hl), in the order of the saved copy.top table, with each wallet's
picture (copy.top's drawn pfp), score, tags, style and markets as that table shows them.

usage: python3 tools/copytop/hl_build.py <saved copy.top hyperliquid table .html/.md> [--raw /tmp/copytop-hl]
Only numbers copy.top returned are written; anything missing stays missing (null), nothing is filled in.
"""
import json, os, re, sys, argparse
from bs4 import BeautifulSoup
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from add_board import num, pfp  # same parsing as the spot board

SNAP = 'terminal/js/snapshot.js'
r0 = lambda v, d=0: None if v is None else round(v, d) if d else int(round(v))
def ld(d, k):
    try: return json.load(open(os.path.join(d, k + '.json')))
    except Exception: return None

def curve(c, d=0):  # [[ts, pnl], ...] -> same, rounded
    return [[x[0], r0(x[1], d)] for x in c or [] if x and len(x) > 1 and x[1] is not None]

def table(path):
    raw = open(path, encoding='utf-8').read()
    s = BeautifulSoup(raw[raw.find('<'):], 'lxml'); rows = []
    for tr in s.select('table tbody tr'):
        a = tr.select_one('a[href^="/t/hl/"]')
        if a is None: continue
        td = tr.find_all('td', recursive=False)
        g = tr.select_one('[aria-label^="score"]'); sc = re.search(r'score (\d+)', g['aria-label']) if g else None
        coins = tr.select_one('.hl-coins'); mk = re.findall(r'([A-Za-z0-9:\-]+) (\d+)%', coins['title'].split(':', 1)[1]) if coins and coins.get('title') else []
        rows.append({'addr': a['href'][6:].lower(), 'pfp': pfp(a.select_one('svg.pfp')), 'tags': [x.get_text(strip=True) for x in tr.select('.hl-tags .tag')],
                     'score': int(sc.group(1)) if sc else None, 'pnl30': num(td[3].get_text()), 'roi30': num(td[4].get_text()), 'win': num(td[5].get_text()),
                     'equity': num(td[6].get_text()), 'style': td[7].get_text(strip=True) or None, 'mk': [[c, int(p)] for c, p in mk]})
    return rows

def page(p, dp):
    pr = p.get('profile') or {}; m = pr.get('metrics') or {}; lv = p.get('live') or {}
    o = {'addr': p.get('address'), 'name': pr.get('displayName'), 'master': pr.get('masterAddress'), 'value': r0(pr.get('accountValue')), 'first': pr.get('firstSeenAt'), 'last': pr.get('lastSeenAt'), 'active': pr.get('isActive'),
         'win': {w['window']: {'pnl': r0(w.get('pnl')), 'vol': r0(w.get('volume'))} for w in pr.get('windows') or []},
         'm': {k: (r0(v, 4) if isinstance(v, float) else v) for k, v in m.items() if k not in ('curves', 'topCoins', 'scoreParts', 'tags')},
         'parts': m.get('scoreParts'), 'tags': m.get('tags') or [], 'coins': [[c['coin'], r0(c.get('share'), 4)] for c in m.get('topCoins') or []],
         'curves': {k: curve(v) for k, v in (lv.get('curve') or {}).items()} or {k: curve(v) for k, v in (m.get('curves') or {}).items()}}
    if dp:
        tr = lambda x: {k: (r0(v, 4) if isinstance(v, float) else v) for k, v in x.items()}
        o['deep'] = {'at': dp.get('at'), 'cov': dp.get('coverage'), 'tot': dp.get('totals') and tr(dp['totals']), 'ends': dp.get('ends'),
                     'cal': [[c['day'], r0(c.get('net'), 2), c.get('closed'), r0(c.get('fees'), 2), r0(c.get('funding'), 2)] for c in dp.get('calendar') or []],
                     'top': [tr(x) for x in dp.get('top') or []], 'recent': [tr(x) for x in dp.get('recent') or []], 'open': [tr(x) for x in dp.get('open') or []],
                     'markets': [tr({k: v for k, v in x.items() if k not in ('long', 'short')}) | {'long': x.get('long'), 'short': x.get('short')} for x in dp.get('markets') or []],
                     'sides': dp.get('sides'), 'hours': dp.get('hours'), 'money': dp.get('money') and {'since': dp['money'].get('since'), 'bridge': dp['money'].get('bridge'), 'evm': dp['money'].get('evm'),
                     'rows': [{'cp': x.get('counterparty'), 'in': r0(x.get('inUsd')), 'out': r0(x.get('outUsd')), 'n': x.get('n'), 'first': x.get('firstAt'), 'last': x.get('lastAt'), 'kinds': x.get('kinds')} for x in dp['money'].get('rows') or []]}}
    return o

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('table'); ap.add_argument('--raw', default='/tmp/copytop-hl'); a = ap.parse_args()
    s = open(SNAP, encoding='utf-8').read(); head = s[:s.index('window.SNAP = ')]
    snap = json.loads(s[s.index('window.SNAP = ') + 14:].rstrip().rstrip(';'))
    os.makedirs('terminal/hl', exist_ok=True)
    old = {h['addr']: h for h in snap.get('hl') or []}; out = []; n = deep = size = 0
    for i, r in enumerate(table(a.table)):
        d = os.path.join(a.raw, r['addr']); p = ld(d, 'trader')
        h = dict(r, rank=i)
        if not h['pfp'] and r['addr'] in old: h['pfp'] = old[r['addr']].get('pfp')
        if p:
            pr = p.get('profile') or {}; m = pr.get('metrics') or {}; w30 = next((w for w in pr.get('windows') or [] if w.get('window') == '30d'), {})
            # copy.top's own numbers for the table's columns, unrounded; the table's text where the api has none
            h.update({k: v for k, v in {'pnl30': r0(w30.get('pnl')), 'roi30': r0(m['roi30d'] * 100, 1) if m.get('roi30d') is not None else None, 'win': r0(m['winRate'] * 100) if m.get('winRate') is not None else None,
                      'equity': r0(pr.get('accountValue')), 'score': m.get('score'), 'pnl7': None, 'trades': m.get('trades'), 'holdMin': r0(m.get('medianHoldMin'), 1)}.items() if v is not None})
            for k in ('roi30', 'win'):  # copy.top leaves these blank when a wallet has too few trades; keep them blank
                if r[k] is None: h[k] = None
            w7 = next((w for w in pr.get('windows') or [] if w.get('window') == '7d'), None); wa = next((w for w in pr.get('windows') or [] if w.get('window') == 'all'), None)
            if w7: h['pnl7'] = r0(w7.get('pnl'))
            if wa: h['pnlAll'] = r0(wa.get('pnl'))
            if not h.get('pnl7'): h.pop('pnl7', None)
            sp = (m.get('curves') or {}).get('month') or []
            if len(sp) > 1: h['spark'] = [r0(x[1]) for x in sp]
            if pr.get('masterAddress'): h['master'] = pr['masterAddress']
            o = page(p, ld(d, 'deep'))
            js = json.dumps(o, separators=(',', ':'), ensure_ascii=False)
            open('terminal/hl/' + r['addr'] + '.json', 'w', encoding='utf-8').write(js); size += len(js); n += 1; h['full'] = 1
            if o.get('deep'): deep += 1
        out.append({k: v for k, v in h.items() if v is not None and v != []})
    snap['hl'] = out
    open(SNAP, 'w', encoding='utf-8').write(head + 'window.SNAP = ' + json.dumps(snap, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(len(out), 'on the hyperliquid board,', n, 'profiles (' + str(deep) + ' with 60-day trades),', round(size / 1e6, 1), 'MB')

if __name__ == '__main__': main()
