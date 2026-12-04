# fomo++

Pre-invite landing site for fomo++, a real-time X (Twitter) tracker for memecoin traders.
Static HTML, one stylesheet, two small scripts, no framework.

- `emerald-noir.css` — the design system. The live theme tokens are the Fomo++ palette:
  black canvas, fomo blue `#5468F2`, purple `#9B8CFA`, green `#22C55E` for gains. Bold Inter headlines.
- `starfield.js` — the background: stars flying toward the viewer on a fixed canvas. Still on reduced motion,
  paused in hidden tabs, lighter on phones; scrolling adds a little thrust.
- `motion.js` — reveals, count-up numbers, sticky phone CTA.
- `logo/mark.svg` — the `++` mark.

## Run locally
    python3 -m http.server 8099
    # open http://localhost:8099

## Deploy
Netlify deploys `main`: publish directory is the repo root (see `netlify.toml`), no build command.

## Note
The "Add fomo++" button is a plain bookmark that opens the dashboard in a new tab.
It runs no code on any page and never reads wallets, keys, or storage.
