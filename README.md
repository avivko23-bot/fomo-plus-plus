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
- `pricing.html` — Scout / First invite / Pro (prices marked provisional: confirm before beta)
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
