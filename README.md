# Fomo+

Pre-invite landing site for Fomo+, a real-time X (Twitter) tracker for memecoin traders.
Static HTML, one stylesheet, two small scripts, no framework.

- `emerald-noir.css` — the design system. The live theme tokens are the Fomo+ palette:
  black canvas, fomo blue `#5468F2`, purple `#9B8CFA`, green `#22C55E` for gains. Bold Inter headlines.
- `starfield.js` — the background: a calm, slow star drift in three depth layers with a soft twinkle and a rare
  faint shooting star. Still on reduced motion, paused in hidden tabs, lighter on phones.
- Background objects: `art/moon.webp` (procedural moon render) far behind the stars, `art/astronaut.webp`
  (three.js render) rising from the bottom-left. Generators in `tools/3d/`.
- `motion.js` — reveals, count-up numbers, sticky phone CTA.
- `logo/mark.svg` — the app icon (eyes mark on the navy tile), rebuilt as exact vectors from the app icon.
  `logo/wordmark.svg` — the "fomo+" wordmark, rebuilt from the app wordmark, purple plus.
  `logo/apple-touch-icon.png` — home-screen icon.

## Pages
- `index.html` — home: hero, features, how it works, read-only trust section, members' wall teaser, get access
- `features.html` — all seven tools, each with a product mock
- `results.html` — members' wall preview. Every card is marked SAMPLE until real, opt-in entries exist.
  Swap sample cards for real ones only with the member's consent and a public transaction link.

## Run locally
    python3 -m http.server 8099
    # open http://localhost:8099

## Deploy
Netlify deploys `main`: publish directory is the repo root (see `netlify.toml`), no build command.
CSS and JS revalidate on every load (`max-age=0` in `netlify.toml`), so a deploy shows on the next reload.
Don't give them a long cache again: a browser would pair a new page with an old stylesheet. If you ever do,
bump the `?v=` on the `<link>`/`<script>` tags in all four pages with every change.

## Note
The "Open dashboard" button is a plain link (`target="_blank"`) to the Fomo+ dashboard.
It runs no code on any page and never reads wallets, keys, or storage.
Point its `href` at the real dashboard URL before launch (placeholder: `https://app.fomoplus.com/`).

## /terminal

`terminal/` is a single-page app served at `/terminal` (Netlify rewrites `/terminal/*` to `terminal/index.html`).
Vanilla JS, no build: `js/util.js` (formatting, svg charts, avatars), `js/data.js` (data), `js/ui.js` (wallet sign-in,
copy and buy flows, search, hover cards, the "ask fomo+" assistant), `js/pages.js` (every page), `js/main.js` (router).

- Live: coins from the DexScreener public API (boosts, profiles, token pairs, search) every 30 s, perps and candles
  from the Hyperliquid info API every 15 s. If either can't be reached, a snapshot of real coins is shown and labelled.
- Sample: the trader board, their trades, theses and the `$FOMO+` protocol figures are generated from a fixed seed
  until the Fomo+ indexer is wired in, and are tagged "sample" in the UI. Swap `D.traders` / `D.activity` in
  `data.js` for the real feed.
- Sign-in connects Phantom, Solflare, Backpack or MetaMask (public address only). Copies, favourites and the
  signed-in wallet live in `localStorage` (`fp.*`). Buy hands off to Axiom (Solana) or DexScreener.

## Account ledger (deposits, balance, withdrawals)

Netlify functions in `netlify/functions`, shared code in `netlify/lib/ledger.mjs`, data in the Netlify Blobs store `ledger`.
Every request is tied to the signed-in Privy account (access token checked against Privy's public keys, no secret needed).

- `POST /api/deposit-claim` — the user pastes a transaction hash on the account page. The server reads that transaction on-chain
  and credits exactly what reached the fomo+ deposit address. A transaction is credited once, to one account.
- `GET /api/balance` — cash (usdc + usdt), other coins held, positions value (live coingecko price), deposit and withdrawal history.
  The sidebar and the account page show only these numbers, or "—".
- `POST /api/withdraw` — records a withdrawal request and holds the amount. Nothing is sent automatically.
- `/api/ledger-admin` — the team's side. Set `LEDGER_ADMIN_KEY` (any long random string) in Netlify env vars, never in the repo.

      # what's waiting
      curl -H "x-admin-key: $KEY" https://<site>/api/ledger-admin
      # after sending it from the company wallet
      curl -X POST -H "x-admin-key: $KEY" -d '{"key":"u/…/w/…","status":"sent","sentTx":"<tx hash>"}' https://<site>/api/ledger-admin
      # or give it back to the account
      curl -X POST -H "x-admin-key: $KEY" -d '{"key":"u/…/w/…","status":"rejected","note":"why"}' https://<site>/api/ledger-admin

Before sending, check the deposit's sender (`from` on the deposit record, `?all=1`) looks right: the deposit addresses are shared,
so a transaction hash is public and the first account to paste it gets it.
The promised processing time is `withdrawTime` in `terminal/js/deposit-config.js`.
