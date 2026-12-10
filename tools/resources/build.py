#!/usr/bin/env python3
"""Fomo+ resources: builds /resources (hub), one page per tool, and terminal/js/tools.js.
Run from the repo root:  python3 tools/resources/build.py
Pages are static HTML (good for search); the calculators and live tools run in /resources/tools.js."""
import html, json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
V = '2'  # cache-buster for resources.css / tools.js
E = html.escape

# ------------------------------------------------------------------ the tools
# kind: the block in tools.js that runs it. href set = card links into the terminal instead.
TOOLS = [
  dict(slug='crypto-profit-calculator', tag='calculator', kind='profit', title='crypto profit calculator',
       desc='what you put in, the price you bought at and the price you sell at. get your profit, your return and the price you need just to break even after fees.',
       lede='work out the profit on any trade, and the exit price that only gets your money back once fees are paid.',
       how='<p>the calculator takes your fee off both the buy and the sell, because that is how a swap actually charges you. coins bought = amount × (1 − fee) ÷ buy price. what you get back = coins × sell price × (1 − fee).</p><p>break-even is the sell price where those two fees are covered: buy price ÷ (1 − fee)². on a 1% fee each way you need about +2% just to stand still, which is why tiny scalps on memecoins lose money even when the chart goes up.</p>'),
  dict(slug='crypto-leverage-calculator', tag='calculator', kind='leverage', title='leverage and liquidation calculator',
       desc='your margin, your leverage and your entry. get the position size, an estimated liquidation price, how far away it is, and your pnl at any exit.',
       lede='see how big a leveraged position really is, where it gets liquidated, and what any exit price does to your margin.',
       how='<p>position size = margin × leverage. on an isolated long, liquidation lands near entry × (1 − 1 ÷ leverage + maintenance margin); on a short, entry × (1 + 1 ÷ leverage − maintenance margin).</p><p>it is an estimate: each venue sets its own maintenance margin by market and size, and fees and funding eat into margin while you hold. at 20x a 4–5% move against you is usually the end of the position, so the distance to liquidation matters more than the leverage number itself.</p>'),
  dict(slug='position-size-calculator', tag='calculator', kind='size', title='position size calculator',
       desc='your account, how much of it you accept to lose on one trade, your entry and your stop. get the size that keeps a stopped-out loss at exactly that amount.',
       lede='size every trade from the stop, not from a feeling: pick the loss you accept and get the position that matches it.',
       how='<p>money at risk = account × risk %. the stop distance is how far your stop sits from entry, in percent. position size = money at risk ÷ stop distance.</p><p>a wide stop means a small position, a tight stop allows a bigger one, and either way a stopped-out trade costs the same slice of your account. if the size comes out larger than your account, that is the leverage the trade needs, and a sign the stop might be too tight.</p>'),
  dict(slug='dca-calculator', tag='calculator', kind='dca', title='dca and average price calculator',
       desc='add each buy: how much you spent and at what price. get your average entry, your total coins, and your profit at today\'s price.',
       lede='add up every buy to get your real average entry, your coins and where you break even.',
       how='<p>your average price is not the average of the prices: it is total spent ÷ total coins. a big buy at a high price pulls the average up more than a small buy at a low price pulls it down.</p><p>add a current price to see what the bag is worth and your profit or loss. your break-even is the average price itself, before fees.</p>'),
  dict(slug='memecoin-market-cap-calculator', tag='calculator', kind='mcap', title='market cap calculator',
       desc='what your bag is worth now, the coin\'s market cap now and the cap you want to test. get the multiple and what your bag would be worth there.',
       lede='test any market cap: what your bag is worth if the coin gets there, and how big a move that really is.',
       how='<p>if supply stays the same, price moves in step with market cap. so the multiple is target cap ÷ current cap, and your bag at that cap is today\'s value × that multiple.</p><p>use it as a reality check: a coin at $5m going to $1b is a 200x, and very few ever do it. compare the target with coins that already got there before you size up.</p>'),
  dict(slug='copy-trading-calculator', tag='calculator', kind='copy', title='copy trading calculator',
       desc='the size you would copy with, how often the trader trades, their win rate and their average win and loss. get a hypothetical result and the win rate needed to break even.',
       lede='before you copy someone, check whether their win rate and their wins and losses actually add up after fees.',
       how='<p>per trade, a copy makes size × (win rate × average win − loss rate × average loss − fees). times the number of trades gives the result, without compounding.</p><p>the break-even win rate is (average loss + fees) ÷ (average win + average loss). a trader who wins 70% of the time can still lose you money if the losses are three times the wins. results are hypothetical: real copies get worse fills than the trader, especially on fast memecoins.</p>'),
  dict(slug='hyperliquid-funding-rate-calculator', tag='live data', kind='funding', title='hyperliquid funding rates and calculator',
       desc='the live funding rate of every hyperliquid perp, per hour and per year. pick a market or type a rate, then see what holding a position costs or pays you.',
       lede='live funding for every hyperliquid perp, and what it costs or pays to hold a position for as long as you plan to.',
       how='<p>hyperliquid charges funding every hour. when the rate is positive, longs pay shorts; when it is negative, shorts pay longs. payment = position size × hourly rate × hours held.</p><p>the annualized column is the hourly rate × 24 × 365, which makes extreme rates easy to spot. rates move every hour, so treat a long hold as an estimate. data is read live from the public hyperliquid api.</p>'),
  dict(slug='hyperliquid-wallet-tracker', tag='live data', kind='hlwallet', title='hyperliquid wallet tracker',
       desc='paste any hyperliquid address. see its account value, every open perp position, leverage, unrealized pnl and liquidation price, read live.',
       lede='look up any hyperliquid address: account value, open positions, leverage, pnl and liquidation prices, live.',
       how='<p>everything on hyperliquid is public, so any address can be read without logging in. this page asks the hyperliquid api for the account\'s clearinghouse state and shows each open perp: size, entry, value, unrealized pnl, return on margin and liquidation price.</p><p>tip: add the address to the url as <code>?address=0x…</code> to bookmark a wallet you watch.</p>'),
  dict(slug='dex-paid-checker', tag='live data', kind='dexpaid', title='dex paid checker',
       desc='check whether a coin paid for its dexscreener profile, and see the coins that just paid for a profile or a boost.',
       lede='find out if a coin paid for its dexscreener profile, and watch the coins paying for profiles and boosts right now.',
       how='<p>"dex paid" means the team paid dexscreener for an enhanced token profile (logo, links, description). it shows someone is spending money on the coin, nothing more: rugs pay for profiles too.</p><p>paste a token address and pick its chain, or type a ticker to find it first. the lists below come live from the public dexscreener api.</p>'),
  dict(slug='trader-board', tag='in the terminal', title='trader board', href='/terminal/traders',
       desc='traders from fomo, pump.fun and hyperliquid, ranked by pnl, win rate and hold time, with one-tap copy and a page for every trader.'),
  dict(slug='hot-coins', tag='in the terminal', title='hot coins', href='/terminal/coins',
       desc='the coins getting attention right now, with live prices, market caps, volume and liquidity from dexscreener and a heat score.'),
  dict(slug='inbox-alerts', tag='in the terminal', title='inbox alerts', href='/terminal/inbox',
       desc='favourite a trader or a coin and their moves land in your inbox, with a one-tap buy right next to each one.'),
]
LEARN = [
  ('/features.html', 'fomo+ features', 'the upgraded fomo toolkit: tracker, alerts, deleted-post watch and more'),
  ('/results.html', 'members\' wall', 'results shared by the fomo+ community'),
  ('/research', 'research', 'studies on how copied trades actually play out, by venue'),
  ('/compare', 'compare', 'fomo+ next to the other kinds of trading tools, fact by fact'),
  ('/blog', 'blog', 'guides on picking traders, sizing, funding and reading a coin'),
]

# ------------------------------------------------------------------ shared pieces
FONT = '<link rel="preconnect" href="https://api.fontshare.com" crossorigin><link rel="preconnect" href="https://cdn.fontshare.com" crossorigin><link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&amp;display=swap">'
MARK = '<img src="/logo/mark.svg" alt="" width="34" height="34">'

def clouds(i=0):
    seed = 3 + i
    bumps = [(110, 250, 150), (260, 215, 125), (395, 245, 140), (540, 270, 110), (1180, 300, 90), (1300, 280, 120), (1420, 300, 100)]
    circ = ''.join('<circle cx="%d" cy="%d" r="%d"/>' % b for b in bumps)
    return ('<svg class="clouds" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
            '<defs><filter id="fl%d" x="-20%%" y="-30%%" width="140%%" height="160%%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="4" seed="%d" result="n"/>'
            '<feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.6"/></filter>'
            '<radialGradient id="cg%d" cx="45%%" cy="20%%" r="85%%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f1f2ff"/><stop offset="1" stop-color="#b9bdf4"/></radialGradient></defs>'
            '<g fill="url(#cg%d)" filter="url(#fl%d)">%s<rect x="0" y="300" width="700" height="80"/><rect x="1120" y="320" width="400" height="60"/></g></svg>') % (i, seed, i, i, i, circ)

def head(title, desc, extra=''):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<title>%s</title><meta name="description" content="%s"><meta name="theme-color" content="#4447e6">'
            '<meta property="og:type" content="website"><meta property="og:site_name" content="Fomo+"><meta property="og:title" content="%s"><meta property="og:description" content="%s">'
            '<meta name="twitter:card" content="summary">'
            '<link rel="icon" href="/favicon.ico?v=2" sizes="any"><link rel="icon" href="/logo/mark.svg?v=2" type="image/svg+xml"><link rel="apple-touch-icon" href="/logo/apple-touch-icon.png?v=2">'
            '%s<link rel="stylesheet" href="/resources/resources.css?v=%s">%s</head><body>') % (E(title), E(desc), E(title), E(desc), FONT, V, extra)

NAV = [('/features.html', 'features', 'h'), ('/results.html', 'members\' wall', 'h'), ('/research', 'research', ''), ('/compare', 'compare', ''), ('/resources', 'resources', ''), ('/blog', 'blog', '')]
def top(on='resources'):
    l = ''.join('<a class="%s" href="%s">%s</a>' % ((c + (' on' if h == '/' + on else '')).strip(), h, E(t)) for h, t, c in NAV)
    return ('<div class="top"><div class="wrap wide"><a class="brand" href="/" aria-label="Fomo+ home">%sfomo+</a>'
            '<nav class="links" aria-label="Main">%s</nav><a class="cta" href="/#get">get access <span aria-hidden="true">→</span></a></div></div>') % (MARK, l)

def foot():
    tl = ''.join('<li><a href="%s">%s</a></li>' % (('/resources/' + t['slug']) if 'href' not in t else t['href'], E(t['title'])) for t in TOOLS if 'href' not in t)
    return ('<div class="pge"><section class="pgo">%s<b>copy the best.</b><p>see who is winning, what they buy, and copy them at a size you choose.</p>'
            '<a class="cta" href="/#get">get access <span aria-hidden="true">→</span></a></section>'
            '<footer><div class="wrap wide"><div class="ft"><div><a class="brand" href="/">%sfomo+</a><p>the upgraded fomo: live traders, coins and copy trading for fomo, pump.fun and hyperliquid.</p>'
            '<p class="legal">figures are data, not advice. past results do not predict future ones.</p></div>'
            '<div><h3>product</h3><ul><li><a href="/features.html">features</a></li><li><a href="/results.html">members\' wall</a></li><li><a href="/#get">get access</a></li></ul></div>'
            '<div><h3>tools</h3><ul>%s</ul></div>'
            '<div><h3>learn</h3><ul><li><a href="/research">research</a></li><li><a href="/compare">compare</a></li><li><a href="/resources">all resources</a></li><li><a href="/blog">blog</a></li></ul></div>'
            '</div><div class="fb"><span>© 2026 Fomo+</span><p>fomo+ is independent and is not affiliated with, endorsed by or operated by fomo, pump.fun, hyperliquid or dexscreener. trading memecoins and perps carries a high risk of losing everything you put in, and copying another trader does not reduce that risk. not financial advice.</p></div></div></footer></div>') % (clouds(9), MARK, tl)

def card(t):
    href = t.get('href') or '/resources/' + t['slug']
    return '<a class="card" href="%s"><div><span class="tag%s">%s</span><h2>%s</h2><p>%s</p></div></a>' % (href, ' t' if t.get('href') else '', E(t['tag']), E(t['title']), E(t['desc']))

def scripts(): return '<script src="/resources/tools.js?v=%s" defer></script></body></html>' % V
def end(): return '</body></html>'

# ------------------------------------------------------------------ tool widgets (markup; logic in tools.js)
def f(id, label, val='', typ='number', step='any', extra=''):
    return '<div class="f"><label for="%s">%s</label><input id="%s" type="%s" inputmode="decimal" step="%s" value="%s" %s></div>' % (id, label, id, typ, step, val, extra)
def sel(id, label, opts):
    return '<div class="f"><label for="%s">%s</label><select id="%s">%s</select></div>' % (id, label, id, ''.join('<option value="%s">%s</option>' % o for o in opts))
def outs(*items): return '<div class="out">' + ''.join('<div class="o"><small>%s</small><b id="%s">—</b></div>' % (l, i) for i, l in items) + '</div>'

WIDGET = {
  'profit': lambda: '<div class="fields">' + f('pAmt', 'amount you put in ($)', '1000') + f('pBuy', 'buy price ($)', '0.0042') + f('pSell', 'sell price ($)', '0.0063') + f('pFee', 'fee per side (%)', '1') + '</div>' +
      outs(('oProfit', 'profit'), ('oRet', 'return'), ('oVal', 'value when you sell'), ('oCoins', 'coins bought'), ('oBe', 'break-even sell price')),
  'leverage': lambda: '<div class="fields">' + f('lMargin', 'margin ($)', '500') + f('lLev', 'leverage (x)', '10') + f('lEntry', 'entry price ($)', '100') + sel('lSide', 'side', [('long', 'long'), ('short', 'short')]) + f('lExit', 'exit price ($)', '108') + f('lMmr', 'maintenance margin (%)', '1') + '</div>' +
      outs(('oSize', 'position size'), ('oQty', 'coins'), ('oLiq', 'est. liquidation price'), ('oDist', 'distance to liquidation'), ('oPnl', 'pnl at exit'), ('oRoe', 'return on margin')),
  'size': lambda: '<div class="fields">' + f('sAcct', 'account size ($)', '5000') + f('sRisk', 'risk per trade (%)', '1') + f('sEntry', 'entry price ($)', '2.40') + f('sStop', 'stop price ($)', '2.16') + '</div>' +
      outs(('oRisk', 'money at risk'), ('oStop', 'stop distance'), ('oPos', 'position size'), ('oQty', 'coins'), ('oLev', 'leverage needed')),
  'dca': lambda: '<div id="dRows" class="rows"></div><button type="button" class="btn ghost" id="dAdd">+ add a buy</button><div class="fields" style="margin-top:14px">' + f('dNow', 'current price ($, optional)', '') + '</div>' +
      outs(('oSpent', 'total spent'), ('oCoins', 'total coins'), ('oAvg', 'average price'), ('oVal', 'value now'), ('oPnl', 'profit / loss')),
  'mcap': lambda: '<div class="fields">' + f('mBag', 'your bag today ($)', '250') + f('mNow', 'market cap today ($)', '4200000') + f('mTo', 'market cap to test ($)', '100000000') + '</div>' +
      outs(('oMult', 'multiple'), ('oBag', 'your bag at that cap')) + '<div class="tblw"><table class="tbl" id="mTbl"><thead><tr><th>market cap</th><th class="r">multiple</th><th class="r">your bag</th></tr></thead><tbody></tbody></table></div>',
  'copy': lambda: '<div class="fields">' + f('cSize', 'size per copied trade ($)', '50') + f('cTrades', 'trades (in the period)', '60') + f('cWin', 'win rate (%)', '55') + f('cAw', 'average win (%)', '40') + f('cAl', 'average loss (%)', '30') + f('cFee', 'fees + slippage per trade (%)', '2') + '</div>' +
      outs(('oRes', 'hypothetical result'), ('oPer', 'per trade, on average'), ('oBe', 'win rate to break even'), ('oPf', 'profit factor')),
  'funding': lambda: '<div class="fields">' + f('fRate', 'funding rate per hour (%)', '0.0013') + f('fSize', 'position size ($)', '10000') + f('fHours', 'hours held', '72') + sel('fSide', 'side', [('long', 'long'), ('short', 'short')]) + '</div>' +
      outs(('oPay', 'funding over the hold'), ('oDay', 'per day'), ('oApr', 'annualized rate')) +
      '<div class="lv"><div class="lvh"><b>live funding, every market</b><span id="fStat" class="note">loading…</span></div><input id="fFind" class="find" placeholder="search a market, e.g. BTC, HYPE" autocomplete="off">' +
      '<div class="tblw"><table class="tbl" id="fTbl"><thead><tr><th>market</th><th class="r">mark price</th><th class="r">per hour</th><th class="r">annualized</th><th class="r">open interest</th></tr></thead><tbody></tbody></table></div><p class="note">tap a market to use its rate above. refreshes every minute.</p></div>',
  'hlwallet': lambda: '<form class="fields one" id="hForm">' + f('hAddr', 'hyperliquid address', '', 'text', 'any', 'placeholder="0x…" autocomplete="off" spellcheck="false" inputmode="text"') + '<button class="btn" type="submit">look up</button></form>' +
      '<p class="note" id="hStat">paste an address to read its account.</p><div id="hOut"></div>',
  'dexpaid': lambda: '<form class="fields" id="xForm">' + f('xQ', 'token address or ticker', '', 'text', 'any', 'placeholder="paste an address or type a ticker" autocomplete="off" spellcheck="false" inputmode="text"') +
      sel('xChain', 'chain', [('solana', 'solana'), ('base', 'base'), ('ethereum', 'ethereum'), ('bsc', 'bnb chain'), ('arbitrum', 'arbitrum'), ('polygon', 'polygon'), ('hyperevm', 'hyperevm')]) + '<button class="btn" type="submit">check</button></form>' +
      '<div id="xOut"></div><div class="lv"><div class="lvh"><b>just paid</b><span class="seg2"><button type="button" class="on" data-x="profiles">profiles</button><button type="button" data-x="boosts">boosts</button></span></div><div id="xList" class="note">loading…</div></div>',
}

def tool_page(t):
    rel = [x for x in TOOLS if x is not t and 'href' not in x][:3]
    body = (top() + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / <a href="/resources">resources</a> / %s</div><h1>%s</h1><p class="lede">%s</p></div>%s</header>'
            '<main class="pgs"><div class="wrap"><section class="tool" data-tool="%s">%s</section>'
            '<article><h2>how it works</h2>%s</article>'
            '<div class="box"><b>trade faster with fomo+.</b><p>the upgraded fomo toolkit: a trader tracker, alerts and the fastest path from signal to filled buy.</p><a class="cta" href="/features.html">see what fomo+ does <span aria-hidden="true">→</span></a></div>'
            '</div><div class="wrap wide"><div class="more"><h2>more free tools</h2><div class="grid">%s</div></div></div></main>') % (
            E(t['title']), E(t['title']), E(t['lede']), clouds(1), t['kind'], WIDGET[t['kind']](), t['how'], ''.join(card(x) for x in rel))
    ld = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': t['title'], 'description': t['desc'], 'applicationCategory': 'FinanceApplication', 'operatingSystem': 'Any', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
    return head(t['title'] + ' · free · Fomo+', t['desc'], '<script type="application/ld+json">%s</script>' % json.dumps(ld)) + body + foot() + scripts()

def hub():
    desc = 'free crypto tools from fomo+: profit, leverage, position size, dca, market cap and copy trading calculators, live hyperliquid funding rates, a hyperliquid wallet tracker and a dex paid checker.'
    body = (top() + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / resources</div><h1>free crypto tools and guides</h1>'
            '<p class="lede">calculators and live trackers for people who trade memecoins and perps. free, no sign up.</p></div>%s</header>'
            '<main class="pgs"><div class="wrap wide"><div class="grid">%s</div>'
            '<div class="more"><h2>learn more</h2>%s</div></div></main>') % (
            clouds(0), ''.join(card(t) for t in TOOLS if 'href' not in t), ''.join('<a class="row" href="%s"><b>%s</b><small>%s</small></a>' % (h, E(a), E(b)) for h, a, b in LEARN))
    ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': 'fomo+ resources', 'description': desc,
          'hasPart': [{'@type': 'WebApplication', 'name': t['title'], 'applicationCategory': 'FinanceApplication'} for t in TOOLS if 'href' not in t]}
    return head('free crypto tools and guides: calculators, trackers, funding rates · Fomo+', desc, '<script type="application/ld+json">%s</script>' % json.dumps(ld)) + body + foot() + scripts()

# ------------------------------------------------------------------ research
VEN = {'fomo': ('fomo', '#ff5a3c'), 'pumpfun': ('pump.fun', '#22c55e'), 'hl': ('hyperliquid', '#0fbf9f'), 'pm': ('polymarket', '#2e5cff')}
def ven(k): n, c = VEN[k]; return '<span class="ven">%s%s</span>' % (logo(n, 24).replace('class="lg', 'class="lg vl'), E(n))
STUDIES = [
  dict(v=['fomo', 'pumpfun'], title='how much of a memecoin trader\'s edge survives a copy',
       stats=[('copy slippage vs. the trader', 'median'), ('entries filled within one block', 'share'), ('trades still green after fees', 'share')],
       measures=['the price the trader got vs. the price a copy gets a few hundred milliseconds later', 'how often the copy misses the move entirely', 'which trader styles copy well and which only work for the person clicking first']),
  dict(v=['hl'], title='do the top hyperliquid wallets stay on top',
       stats=[('top-100 wallets still top-100 after 30 days', 'share'), ('of profit from the 5 best trades', 'median'), ('max drawdown of the top 100', 'median')],
       measures=['how much a 30-day leaderboard predicts the next 30 days', 'whether profits come from a steady edge or a handful of lucky trades', 'how leverage and drawdown differ between wallets that last and wallets that blow up']),
  dict(v=['pm'], title='what a polymarket leaderboard says about the next bet',
       stats=[('accounts profitable two quarters running', 'share'), ('of volume from the top 1%', 'share'), ('edge on markets under $100k volume', 'median')],
       measures=['whether past winners keep winning on new markets', 'how concentrated the profits are', 'where small, thin markets give a better or worse edge than big ones']),
]
def research():
    desc = 'fomo+ research: studies on copy trading across fomo, pump.fun, hyperliquid and polymarket. what survives a copy, whether top wallets stay on top, and how we measure it.'
    cards = ''.join('<div class="rc"><div class="vens">%s</div><h2>%s</h2><div class="rs">%s</div><ul>%s</ul><small>first edition soon</small></div>' % (
        ''.join(ven(v) for v in st['v']), E(st['title']), ''.join('<div><b class="soon">—</b><span>%s</span></div>' % E(a) for a, _ in st['stats']), ''.join('<li>%s</li>' % E(m) for m in st['measures'])) for st in STUDIES)
    body = (top('research') + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / research</div><div class="vens">%s</div><h1>copy trading, measured.</h1>'
            '<p class="lede">what actually happens when you copy a trader: slippage, survivorship and who keeps winning. one study per venue, with the method published next to the numbers.</p></div>%s</header>'
            '<main class="pgs"><div class="wrap wide"><div class="rcs">%s</div>'
            '<div class="method"><h2>how we measure</h2><ul><li>every number comes from public on-chain data or the venue\'s own public api, and each study links the raw query.</li>'
            '<li>studies cover a fixed window with the start and end dates printed. we do not cherry-pick a window after seeing the result.</li>'
            '<li>pnl is realized pnl after fees unless a chart says otherwise. open positions are marked at the last price.</li>'
            '<li>no study is published until it has real data behind it. the dashes above are empty because the first editions are still being run, not because the numbers are hidden.</li>'
            '<li>past results do not predict future ones. a study describes what happened, it is not a forecast.</li></ul></div>'
            '<div class="more"><h2>editions</h2><a class="row"><b>first editions in progress</b><small>each study gets a dated edition. when one is out it shows up here.</small></a></div>'
            '<div class="box"><b>get the first edition.</b><p>fomo+ members see each study first. join and we will let you know when it is out.</p><a class="cta" href="/#get">get access <span aria-hidden="true">→</span></a></div>'
            '</div></main>') % (''.join(ven(k) for k in VEN), clouds(2), cards)
    return head('research: copy trading on fomo, pump.fun, hyperliquid and polymarket · Fomo+', desc) + body + foot() + end()

# ------------------------------------------------------------------ compare
FACTS = [
  ('what it is', 'a web terminal for following and copying traders, in any browser with no app or extension. it is in beta and not open to everyone yet.'),
  ('who you can follow', 'traders on fomo, pump.fun and hyperliquid, ranked by pnl, win rate and hold time.'),
  ('coin data', 'live prices, market caps, volume and liquidity from dexscreener; perps markets from hyperliquid.'),
  ('deposits', 'usdc, sol and other coins on solana, base, ethereum, arbitrum, polygon, bnb chain and hyperevm. funds are held in fomo+ secure storage and credited to your account, so fomo+ is custodial.'),
  ('sign in', 'email, phone, google, discord or telegram. no wallet connection and never a seed phrase.'),
  ('copy settings', 'amount per trade, a daily cap, stop loss and take profit, per trader.'),
  ('automatic execution', 'not live yet. your copy settings are saved today, and execution switches on with the fomo+ copy engine.'),
  ('trader data', 'a dated snapshot of the public fomo.family leaderboard: real traders, real names, the date shown on every page. coin prices refresh live from dexscreener.'),
  ('referrals', '3 levels: 15%, 10% and 5% of the fees friends pay, and 10% off fees for anyone who joins with a link.'),
]
CATS = [
  ('trading terminals', 'fast charts, buy and sell buttons and token screens, mostly for solana memecoins.', [
    ('https://axiom.trade', 'axiom', 'a trading terminal for solana memecoins and perps.'), ('https://gmgn.ai', 'gmgn', 'a memecoin terminal with token and wallet analytics across several chains.'), ('https://bullx.io', 'bullx', 'a multi-chain memecoin trading terminal.')]),
  ('telegram trading bots', 'buy and sell from a chat. most hold a wallet for you inside the bot.', [
    ('https://bonkbot.io', 'bonkbot', 'a telegram bot for trading solana tokens.')]),
  ('wallet trackers and analytics', 'watch what specific wallets do. you still place every trade yourself.', [
    ('https://www.nansen.ai', 'nansen', 'on-chain analytics with labelled "smart money" wallets.'), ('https://cielo.finance', 'cielo', 'wallet tracking with alerts across many chains.'), ('https://birdeye.so', 'birdeye', 'token and wallet data for solana and other chains.')]),
  ('hyperliquid explorers', 'read any hyperliquid account, position and trade in public.', [
    ('https://hypurrscan.io', 'hypurrscan', 'a block and account explorer for hyperliquid.'), ('https://app.hyperliquid.xyz/leaderboard', 'hyperliquid leaderboard', 'hyperliquid\'s own ranking of accounts by pnl.')]),
  ('where the coins come from', 'the venues fomo+ reads from.', [
    (None, 'fomo', 'the social trading app whose traders fomo+ follows.'), ('https://pump.fun', 'pump.fun', 'the solana launchpad behind most new memecoins.'), ('https://dexscreener.com', 'dexscreener', 'charts and pair data for tokens on every major chain.')]),
]
ASK = ['who holds the money: you, or the app?', 'what exactly gets copied: buys only, or sells and size changes too?', 'how fast a copy lands after the trader, and what that costs in price.',
       'what the fees are on every trade, including priority fees.', 'whether the trader numbers are real, live and include losing trades.']
# filled brand tiles: our own marks for the venues fomo+ reads, a brand-colour monogram for everyone else
PF_SVG = '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#0f1a12"/><g transform="rotate(-45 12 12)"><rect x="4" y="8.4" width="16" height="7.2" rx="3.6" fill="#fff"/><path d="M12 8.4h4.4a3.6 3.6 0 0 1 0 7.2H12z" fill="#53d38c"/></g></svg>'
HL_SVG = '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#0f2a27"/><path fill="#97fce4" d="M4 13c1.8-4.3 4.2-4.3 6-1.7 1.6 2.2 2.8 2.3 4.1.1 1.4-2.3 3.4-3.8 6-1.1-.7 3.7-3.5 5.1-5.7 2.8-1.5-1.6-2.6-1.9-4.1.1C8.1 16 5.3 15.9 4 13z"/></svg>'
PM_SVG = '<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#2e5cff"/><path fill="#fff" d="M7 5.5 17 8.4v7.2L7 18.5zM9 8.2v7.6l6-1.7V9.9z"/></svg>'
MARKS = {'fomo': '<img src="/logo/mark.svg" alt="">', 'pump.fun': PF_SVG, 'hyperliquid': HL_SVG, 'hyperliquid leaderboard': HL_SVG, 'hypurrscan': HL_SVG, 'polymarket': PM_SVG}
BRAND = {'axiom': '#17181d', 'gmgn': '#10b981', 'bullx': '#2563eb', 'bonkbot': '#f59e0b', 'nansen': '#1e3a8a', 'cielo': '#7c3aed', 'birdeye': '#ea580c', 'dexscreener': '#18181b'}
def logo(n, size=36):
    m = MARKS.get(n)
    if m: return '<span class="lg" style="width:%dpx;height:%dpx" aria-hidden="true">%s</span>' % (size, size, m)
    return '<span class="lg mono" style="width:%dpx;height:%dpx;background:%s" aria-hidden="true">%s</span>' % (size, size, BRAND.get(n, '#3f3f46'), E(n[0].upper()))
def crow(h, n, t):
    inner = '%s<span class="rt"><b>%s</b><small>%s</small></span>' % (logo(n), E(n), E(t))
    if not h: return '<div class="row lgr">%s</div>' % inner
    return '<a class="row x lgr" href="%s" target="_blank" rel="noopener nofollow">%s</a>' % (h, inner)
def compare():
    desc = 'how fomo+ compares with trading terminals, telegram bots, wallet trackers and hyperliquid explorers. the facts about fomo+, and the questions to ask any tool.'
    body = (top('compare') + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / compare</div><h1>fomo+ next to the alternatives.</h1>'
            '<p class="lede">the facts about fomo+, the kinds of tools people use instead, and the questions worth asking any of them before you deposit.</p></div>%s</header>'
            '<main class="pgs"><div class="wrap">'
            '<div class="more" style="margin-top:0"><h2>fomo+, the facts</h2><table class="facts"><tbody>%s</tbody></table><p class="note">checked december 2026. if something here is out of date, tell us and we will fix it.</p></div>'
            '<div class="more"><h2>ask any tool these first</h2><div class="method" style="margin:0"><ul>%s</ul></div></div>'
            '%s'
            '<p class="note">fomo+ is not affiliated with any product listed here. descriptions are short and neutral on purpose: check each one yourself, features change fast.</p>'
            '<div class="box"><b>see it for yourself.</b><p>everything fomo+ does, on one page.</p><a class="cta" href="/features.html">see the features <span aria-hidden="true">→</span></a></div>'
            '</div></main>') % (clouds(3), ''.join('<tr><th>%s</th><td>%s</td></tr>' % (E(a), E(b)) for a, b in FACTS), ''.join('<li>%s</li>' % E(q) for q in ASK),
            ''.join('<div class="more"><h2>%s · %s</h2>%s</div>' % (E(c), E(d), ''.join(crow(h, n, t) for h, n, t in items)) for c, d, items in CATS))
    return head('fomo+ vs trading terminals, telegram bots and wallet trackers · compare · Fomo+', desc) + body + foot() + end()

# ------------------------------------------------------------------ blog
POSTS = [
  dict(slug='how-to-pick-a-trader-to-copy', tag='copy trading', date='2026-12-09', mins=7, title='How to pick a trader to copy (and the numbers that lie)',
       desc='a leaderboard shows who won. it does not show who will keep winning, or whether you can copy them in time. what to check before you hit copy.',
       body='''<p>every copy trading app opens on a leaderboard, and every leaderboard is sorted by the same thing: profit. it is the least useful number on the page. a trader at the top of a 7-day board might be one lucky coin away from the bottom.</p>
<h2>look at the window, then widen it</h2><p>check the 7-day, 30-day and all-time numbers side by side. a trader who is green on all three is rarer and more interesting than one with a huge week. if the all-time number is small and the week is huge, the week is probably one coin.</p>
<h2>count the trades</h2><p>ten trades is a story, two hundred is a record. a high win rate on a handful of trades means almost nothing. look for enough trades that one outlier cannot carry the whole result.</p>
<h2>check where the profit comes from</h2><p>open the trader\'s history and look at the five biggest wins. if they make up most of the profit, you are not copying a strategy, you are betting the trader finds another one of those. that can still be fine, but size it like a lottery ticket.</p>
<h2>check whether you can actually follow them</h2><p>this is the one most people miss. a trader who buys in the first seconds of a launch and sells a minute later is close to impossible to copy: by the time your copy lands, the price has moved. look at the <b>hold time</b>. traders who hold for hours or days copy far better than ones who flip in seconds.</p>
<h2>watch the losses, not just the wins</h2><ul><li>how big is the average loss next to the average win?</li><li>do they cut losers, or ride them to zero?</li><li>do they size up after a loss?</li></ul><p>a trader with a 40% win rate whose wins are four times their losses is a better copy than one with a 75% win rate and losses three times their wins. the <a href="/resources/copy-trading-calculator">copy trading calculator</a> shows this in a few seconds.</p>
<h2>start small, then scale</h2><p>copy at a size where a full loss would not bother you, for a couple of weeks. compare your fills with the trader\'s. if your results track theirs, size up. if they do not, you have learned it cheaply.</p>'''),
  dict(slug='win-rate-vs-profit-factor', tag='metrics', date='2026-12-07', mins=5, title='Win rate vs profit factor: why a 70% win rate can still lose money',
       desc='win rate says how often a trader is right. it says nothing about how much they make when right or lose when wrong. profit factor does.',
       body='''<p>win rate is the share of trades that closed green. it is easy to understand, which is why every app shows it. it is also easy to game: take profits early, let losers run, and your win rate climbs while your account shrinks.</p>
<h2>the number that matters: expectancy</h2><p>what a trader makes per trade, on average, is:</p><pre><code>expectancy = win rate × average win − loss rate × average loss</code></pre><p>a trader who wins 70% of the time with a 10% average win and a 30% average loss makes 0.7 × 10 − 0.3 × 30 = <b>−2% per trade</b>. right most of the time, losing money anyway.</p>
<h2>profit factor</h2><p>profit factor is gross profit divided by gross loss. above 1 makes money, below 1 loses it. it folds win rate and win and loss size into one number, which makes it much harder to fake than win rate alone.</p>
<h2>the break-even win rate</h2><p>for any average win and loss, there is a win rate where you break even:</p><pre><code>break-even win rate = average loss ÷ (average win + average loss)</code></pre><p>add fees and slippage to the loss side when you are copying, because you pay them on every trade, winners included. on fast memecoins that can be 2 to 5% a round trip.</p>
<h2>in practice</h2><ul><li>never judge a trader on win rate alone.</li><li>look for a profit factor comfortably above 1 over many trades.</li><li>run the trader\'s numbers through the <a href="/resources/copy-trading-calculator">copy trading calculator</a> with your real fees.</li></ul>'''),
  dict(slug='hyperliquid-funding-explained', tag='hyperliquid', date='2026-12-05', mins=6, title='Hyperliquid funding rates explained: who pays, how often, how much',
       desc='funding is the fee that keeps a perp\'s price close to spot. on hyperliquid it is paid every hour. how to read it and what it costs to hold.',
       body='''<p>a perpetual future never expires, so something has to keep its price close to the real price of the coin. that something is funding: a payment between longs and shorts, made every hour on hyperliquid.</p>
<h2>who pays whom</h2><ul><li><b>positive funding:</b> longs pay shorts. the perp is trading above spot, and longs are paying to stay in.</li><li><b>negative funding:</b> shorts pay longs.</li></ul><p>the payment is position size × the hourly rate. it comes out of (or goes into) your margin, whether the trade is winning or not.</p>
<h2>read the annualized number</h2><p>hourly rates look tiny: 0.0013% an hour. multiply by 24 × 365 and that is about 11% a year. in hot markets rates can run several times that, which turns a long hold into a slow bleed.</p>
<h2>what it costs</h2><p>a $10,000 long held for three days at 0.0013% an hour pays 10,000 × 0.000013 × 72 ≈ <b>$9.36</b>. small for one trade. big if you hold a large leveraged position for weeks at a high rate. the <a href="/resources/hyperliquid-funding-rate-calculator">funding calculator</a> pulls every market\'s live rate so you can run your own numbers.</p>
<h2>what funding tells you</h2><p>very high positive funding means the market is crowded long. that is not a signal to short on its own, but it does mean longs are paying a lot to be there, and a sharp drop can force many of them out at once.</p>'''),
  dict(slug='position-sizing-from-the-stop', tag='risk', date='2026-12-03', mins=5, title='Position sizing from the stop: how much to put in a trade',
       desc='pick how much you accept to lose first, then let the stop decide the size. the one rule that keeps a bad week from ending an account.',
       body='''<p>most people size a trade by feel: "i\'ll put $500 in". the problem is that $500 with a stop 5% away and $500 with a stop 40% away are completely different bets.</p>
<h2>start from the loss</h2><p>decide the most you are willing to lose on one trade, as a share of your account. many traders use 0.5 to 2%. then:</p><pre><code>position size = (account × risk %) ÷ stop distance %</code></pre><p>with a $5,000 account, 1% risk and a stop 10% below entry, the position is $50 ÷ 0.10 = <b>$500</b>. if the stop hits, you lose $50, exactly what you planned.</p>
<h2>why it works</h2><p>a tight stop allows a bigger position, a wide one forces a smaller one, and every stopped-out trade costs the same slice of your account. ten losses in a row at 1% leave you with about 90% of your account. at 10% a trade, they leave you with about a third.</p>
<h2>the catch with memecoins</h2><p>stops on thin coins do not always fill at your price. a coin can gap straight through it. treat the stop as a plan, size a little smaller than the formula says on illiquid coins, and never assume you can get out at the exact price. the <a href="/resources/position-size-calculator">position size calculator</a> does the math for you.</p>'''),
  dict(slug='what-dex-paid-means', tag='memecoins', date='2026-12-02', mins=4, title='What "dex paid" means, and what it does not',
       desc='a dex paid badge means someone paid dexscreener for a token profile. it says someone is spending money on the coin. it says nothing about safety.',
       body='''<p>"dex paid" is one of the first things people check on a new memecoin. it means someone paid dexscreener for an enhanced token profile: a logo, a banner, links and a description on the coin\'s page.</p>
<h2>what it tells you</h2><p>someone, usually the team, spent money on the coin within its first minutes or hours. that is a small signal of intent: they expect people to look at the page.</p>
<h2>what it does not tell you</h2><ul><li>it is not a safety check. dexscreener does not audit the contract.</li><li>it does not mean the team is known, or that liquidity is locked.</li><li>rugs pay for profiles too, because a nice page helps sell the rug.</li></ul>
<h2>boosts are different</h2><p>a boost is a separate paid promotion that pushes a coin up dexscreener\'s trending lists for a while. like a profile, it shows spending, not quality.</p>
<p>use the <a href="/resources/dex-paid-checker">dex paid checker</a> to look up any coin, then check holders, liquidity and who is buying before you decide anything.</p>'''),
  dict(slug='where-your-fomo-plus-deposit-goes', tag='fomo+', date='2026-12-01', mins=4, title='Where your fomo+ deposit goes: custodial, explained plainly',
       desc='fomo+ holds deposits in its secure storage and credits your account. what that means, what it does not, and how it differs from a self-custody wallet.',
       body='''<p>when you deposit on fomo+, the coins go to fomo+ secure storage and your account is credited with the amount. that makes fomo+ <b>custodial</b>: fomo+ holds the funds, and your account balance is what your copies and buys run on.</p>
<h2>why custodial</h2><p>copying a trader means reacting in a fraction of a second, around the clock, while you are asleep. a balance the copy engine can use directly is what makes that possible without you approving every trade.</p>
<h2>what that means for you</h2><ul><li>you sign in with email, phone, google, discord or telegram. there is no seed phrase to lose, and fomo+ will never ask for one.</li><li>you are trusting fomo+ to hold the funds, the same way you trust an exchange.</li><li>only deposit what you are prepared to have in a trading account.</li></ul>
<h2>self custody, for comparison</h2><p>with a self-custody wallet only you hold the keys. nobody can move the funds without you, and nobody can recover them if you lose the keys. both models have real trade-offs, and it is worth knowing which one you are using.</p>
<p>more facts are on the <a href="/compare">compare page</a>.</p>'''),
]
GRAD = ['#4b4ef0,#8f92ff', '#2f6bff,#6fd6ff', '#7b4bf0,#ff8fd0', '#0fbf9f,#5b5df2', '#ff7a3c,#ffcf5b', '#3437cf,#21c58c']
def mdate(d):
    import datetime; x = datetime.date.fromisoformat(d); return x.strftime('%b ').lower() + str(x.day) + x.strftime(', %Y')
def cover(i, p): return '<span class="cov" style="background:linear-gradient(135deg,%s)"><b>%s</b></span>' % (GRAD[i % len(GRAD)], E(p['tag']))
def pcard(i, p):
    return '<a class="card" href="/blog/%s">%s<div><small><span class="tag">%s</span> %s · %d min</small><h2>%s</h2><p>%s</p></div></a>' % (p['slug'], cover(i, p), E(p['tag']), mdate(p['date']), p['mins'], E(p['title']), E(p['desc']))
def blog():
    desc = 'guides from fomo+ on copy trading: picking a trader, win rate vs profit factor, position sizing, hyperliquid funding and reading a memecoin.'
    ld = {'@context': 'https://schema.org', '@type': 'Blog', 'name': 'fomo+ blog', 'url': '/blog', 'blogPost': [{'@type': 'BlogPosting', 'headline': p['title'], 'url': '/blog/' + p['slug'], 'datePublished': p['date']} for p in POSTS]}
    body = (top('blog') + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / blog</div><h1>the fomo+ blog</h1>'
            '<p class="lede">guides on copy trading: how to pick a trader, read their numbers, size a trade and know what you are paying.</p></div>%s</header>'
            '<main class="pgs"><div class="wrap wide"><div class="grid">%s</div></div></main>') % (clouds(4), ''.join(pcard(i, p) for i, p in enumerate(POSTS)))
    return head('blog: copy trading guides for fomo, pump.fun and hyperliquid · Fomo+', desc, '<script type="application/ld+json">%s</script>' % json.dumps(ld)) + body + foot() + end()
def post(i, p):
    rel = [(j, q) for j, q in enumerate(POSTS) if q is not p][:3]
    ld = {'@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': p['title'], 'description': p['desc'], 'datePublished': p['date'], 'author': {'@type': 'Organization', 'name': 'Fomo+'}}
    body = (top('blog') + '<header class="hd"><div class="wrap wide"><div class="crumb"><a href="/">fomo+</a> / <a href="/blog">blog</a> / %s</div><h1>%s</h1><p class="lede">%s</p>'
            '<div class="meta"><span class="tag">%s</span><span>%s</span><span>%d min read</span></div></div>%s</header>'
            '<main class="pgs"><div class="wrap"><article>%s</article>'
            '<div class="box"><b>trade faster with fomo+.</b><p>the upgraded fomo toolkit: a trader tracker, alerts and the fastest path from signal to filled buy.</p><a class="cta" href="/#get">get access <span aria-hidden="true">→</span></a></div>'
            '<p class="note">this article is general information, not financial advice. crypto is risky and you can lose everything you put in.</p>'
            '</div><div class="wrap wide"><div class="more"><h2>more from the blog</h2><div class="grid">%s</div></div></div></main>') % (
            E(p['tag']), E(p['title']), E(p['desc']), E(p['tag']), mdate(p['date']), p['mins'], clouds(5), p['body'], ''.join(pcard(j, q) for j, q in rel))
    return head(p['title'] + ' · Fomo+', p['desc'], '<script type="application/ld+json">%s</script>' % json.dumps(ld)) + body + foot() + end()

def write(path, s):
    p = os.path.join(ROOT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(s); print('wrote', path)

write('resources/index.html', hub())
for t in TOOLS:
    if 'href' not in t: write('resources/%s/index.html' % t['slug'], tool_page(t))
write('terminal/js/tools.js', '/* generated by tools/resources/build.py: the resources hub inside the terminal */\nwindow.FOMO_TOOLS = ' +
      json.dumps([{'slug': t['slug'], 'tag': t['tag'], 'title': t['title'], 'desc': t['desc'], 'href': t.get('href') or '/resources/' + t['slug']} for t in TOOLS], indent=0) + ';\n')
write('research/index.html', research())
write('compare/index.html', compare())
write('blog/index.html', blog())
for i, p in enumerate(POSTS): write('blog/%s/index.html' % p['slug'], post(i, p))
