#!/usr/bin/env python3
"""Turn the raw copy.top cache from fetch.py into what the terminal ships:
  terminal/tr/<id>.json   one trader's full profile (stats per window, positions, trades, theses, money, circle), loaded when the page opens
  terminal/pf/<id>.webp   their profile picture, 160 px
and marks each trader in terminal/js/snapshot.js with pic/full so the board and pages know what's there.

usage: python3 tools/copytop/build.py [--raw /tmp/copytop-raw]
Only numbers copy.top returned are written; anything missing stays missing (null), nothing is filled in.
"""
import json, os, io, sys, glob, argparse
from PIL import Image

SNAP = 'terminal/js/snapshot.js'
CH = {'eth': 'ethereum', 'bnb': 'bsc'}  # copy.top chain names -> the terminal's
r0 = lambda v, d=0: None if v is None else round(v, d) if d else int(round(v))
def ld(d, k):
    try: return json.load(open(os.path.join(d, k + '.json')))
    except Exception: return None

def tok(T, chain, addr, sym, img):
    if img and 'cdn.dexscreener.com' in img: img = img.split('?')[0]  # the page asks for its own size
    k = CH.get(chain, chain) + '/' + addr
    if k not in T: T[k] = [sym, img or None]
    elif img and not T[k][1]: T[k][1] = img
    return k

def stat(s):
    if not s: return None
    w = s.get('win') or {}
    return {'ok': s.get('ok'), 'from': w.get('from'), 'total': r0(s.get('total')), 'roi': r0(s.get('roi'), 4), 'win': r0(s.get('winRate'), 4), 'closed': s.get('closed'), 'wins': s.get('wins'),
            'unreal': r0(s.get('unrealized')), 'invested': r0(s.get('invested')), 'days': s.get('days') or [], 'daily': s.get('daily') or [], 'cum': s.get('cum') or [],
            'dist': [x.get('n', 0) for x in (s.get('dist') or [])], 'hold': s.get('hold') and {k: r0(s['hold'].get(k), 2) for k in ('med', 'winners', 'losers', 'n')},
            'openN': s.get('openN'), 'holdSrc': (s.get('hold') or {}).get('src'), 'flips': s.get('flips'), 'buys': s.get('buys'), 'usdIn': r0(s.get('usdIn')), 'usdOut': r0(s.get('usdOut'))}

def build(d, T):
    p = ld(d, 'profile')
    if not p: return None
    s30 = ld(d, 'stats30') or {}
    o = {'h': p.get('handle'), 'name': p.get('name'), 'x': p.get('x'), 'chains': [CH.get(c, c) for c in p.get('chains') or []],
         'copiers': p.get('copiers'), 'watchers': p.get('watchers'), 'followers': p.get('followers'), 'tx30': p.get('tx'), 'vol30': r0(p.get('volume')),
         'buyUsd': r0(p.get('buyUsd')), 'sellUsd': r0(p.get('sellUsd')), 'activeDays': p.get('activeDays'), 'last': p.get('lastTs'), 'platforms': p.get('platforms'),
         'top': p.get('top'), 'fomo': p.get('fomo') and {k: (r0(v) if isinstance(v, float) else v) for k, v in p['fomo'].items() if k in ('followers', 'trades', 'volume', 'realized', 'unrealized', 'avgSwap')},
         'byChain': [{'chain': CH.get(c['chain'], c['chain']), 'share': r0(c.get('share'), 4), 'tx': c.get('tx'), 'buys': c.get('buys'), 'sells': c.get('sells'), 'vol': r0(c.get('volume')), 'tokens': c.get('tokens'), 'realized': r0(c.get('realizedEst'))} for c in p.get('byChain') or []],
         'w': {k: stat(ld(d, 'stats' + k)) for k in ('7', '30', '60')}}
    o['asOf'] = s30.get('asOf')
    o['realized'] = s30.get('realized'); o['openN'] = s30.get('openN'); o['bags'] = s30.get('bags'); o['fair'] = s30.get('fairPlay'); o['badges'] = s30.get('badges') or []
    o['pct'] = s30.get('percentiles'); o['farm'] = s30.get('farm'); o['unsourced'] = s30.get('unsourced') and {k: s30['unsourced'].get(k) for k in ('usd', 'soldUsd', 'share')}
    o['received'] = s30.get('received') and {'n': s30['received'].get('n'), 'usd': s30['received'].get('usd')}
    o['top'] = [{'k': tok(T, x['chain'], x['token'], x.get('symbol'), x.get('imageUrl')), 'gain': r0(x.get('gain')), 'ret': r0(x.get('ret'), 4), 'open': x.get('open'), 'at': x.get('closedAt')} for x in s30.get('top') or []]
    for k in ('best', 'worst'):
        o[k] = [{'k': tok(T, x['chain'], x['token'], x.get('symbol'), x.get('imageUrl')), 'gain': r0(x.get('gain')), 'ret': r0(x.get('ret'), 4), 'open': x.get('open')} for x in s30.get(k) or []]
    o['dayTop'] = {day: [[tok(T, x['chain'], x['token'], x.get('symbol'), None), r0(x.get('realized'))] for x in v.get('top', [])] for day, v in (s30.get('dayTop') or {}).items()}
    b = ld(d, 'balance'); o['bal'] = b and {'usd': b.get('totalUsd'), 'chains': [{'chain': CH.get(c['chain'], c['chain']), 'usd': c.get('usd'), 'unread': c.get('unread')} for c in b.get('chains') or []]}
    for st in ('open', 'closed'):
        P = ld(d, 'pos_' + st) or {'total': 0, 'rows': []}
        o['pos_' + st] = {'total': P['total'], 'rows': [[tok(T, x['chain'], x['token'], x.get('symbol'), x.get('imageUrl')), r0(x.get('costUsd')), r0(x.get('valueUsd')),
                                                          r0(x.get('pnlUsd') if st == 'open' else x.get('realizedUsd')), r0(x.get('ret'), 4), x.get('openedAt'), x.get('closedAt'), r0(x.get('soldUsd'))] for x in P['rows']]}
    o['act'] = [[x['ts'], x['side'], tok(T, x['chain'], x['token'], x.get('symbol'), x.get('imageUrl')), r0(x.get('usd'), 2), r0(x.get('mcap')), x.get('kind')] for x in ld(d, 'activity') or []]
    th = ld(d, 'theses') or {}
    o['th'] = [{'k': tok(T, x['chain'], x['token'], x.get('symbol'), x.get('imageUrl')), 'text': x.get('text'), 'pos': r0(x.get('positionUsd')), 'pct': r0(x.get('pnlPct'), 2), 'at': x.get('at'), 'pf': x.get('platform'),
                'mcNow': r0(x.get('mcapNow')), 'mcIn': r0(x.get('entryMcap')), 'pnl': r0(x.get('pnlUsd')), 'retNow': r0(x.get('retNow'), 4)} for x in th.get('rows') or []]
    m = ld(d, 'money') or {}
    o['money'] = {'since': (m.get('coverage') or {}).get('since'), 'rows': [{'cp': x['counterparty'], 'kind': x.get('kind'), 'handles': x.get('handles'), 'in': r0(x.get('receivedUsd')), 'out': r0(x.get('sentUsd')),
                  'inN': x.get('receivedN'), 'outN': x.get('sentN'), 'first': x.get('firstAt'), 'last': x.get('lastAt'), 'chain': CH.get((x.get('top') or {}).get('chain'), (x.get('top') or {}).get('chain')), 'linked': x.get('linked')} for x in m.get('rows') or []]}
    c = ld(d, 'circle') or {}
    o['circle'] = {'sum': c.get('summary'), 'rows': [{'h': x['handle'], 'tokens': x.get('tokens'), 'dt': x.get('dt'), 'rel': x.get('rel'), 'dir': x.get('dir'), 'meFirst': x.get('meFirst'),
                   'shared': [[tok(T, y['chain'], y['token'], y.get('symbol'), None), y.get('dt'), y.get('meFirst')] for y in x.get('shared') or []],
                   's': x.get('stats') and {k: r0(x['stats'].get(k), 4) for k in ('realized30', 'winRate', 'closed30', 'roi', 'holdMin')}, 'pnl': x.get('pnl')} for x in c.get('rows') or []]}
    a = ld(d, 'after') or {}
    o['after'] = {'total': a.get('total'), 'rows': [{'h': x['handle'], 'n': x.get('n'), 'dt': x.get('dtAvg'), 'toks': [[tok(T, y['chain'], y['token'], y.get('symbol'), None), y.get('dt')] for y in x.get('tokens') or []]} for x in a.get('rows') or []]}
    return o

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--raw', default='/tmp/copytop-raw'); a = ap.parse_args()
    s = open(SNAP, encoding='utf-8').read(); head = s[:s.index('window.SNAP = ')]
    snap = json.loads(s[s.index('window.SNAP = ') + 14:].rstrip().rstrip(';'))
    os.makedirs('terminal/tr', exist_ok=True); os.makedirs('terminal/pf', exist_ok=True)
    n = pics = 0; size = 0
    for t in snap['traders']:
        d = os.path.join(a.raw, t['id'])
        if not os.path.exists(os.path.join(d, 'done')): continue
        T = {}; o = build(d, T)
        if not o: continue
        o['tok'] = T
        js = json.dumps(o, separators=(',', ':'), ensure_ascii=False)
        open('terminal/tr/' + t['id'] + '.json', 'w', encoding='utf-8').write(js); size += len(js); n += 1
        t['full'] = 1
        av = glob.glob(os.path.join(d, 'avatar.*'))
        if av:
            try:
                im = Image.open(av[0]); im.seek(0); im = im.convert('RGBA'); im.thumbnail((160, 160), Image.LANCZOS)
                im.save('terminal/pf/' + t['id'] + '.webp', 'WEBP', quality=82, method=6); t['pic'] = 1; pics += 1
            except Exception as ex: print('  pic', t['id'], ex, file=sys.stderr)
    open(SNAP, 'w', encoding='utf-8').write(head + 'window.SNAP = ' + json.dumps(snap, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(n, 'profiles,', round(size / 1e6, 1), 'MB;', pics, 'pictures')

main()
