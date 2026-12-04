# Fomo++

Pre-invite landing site for Fomo++ — a real-time X (Twitter) tracker for memecoin traders.
Built in the Emerald Noir design system (self-hosted fonts, three.js renders, no framework).

## Run locally
    python3 -m http.server 8099
    # open http://localhost:8099

## Deploy
Static site. On Netlify: publish directory is the repo root (see `netlify.toml`); no build command.

## Note
The "Add Fomo++" button is a plain bookmark that opens the dashboard in a new tab.
It runs no code on any page and never reads wallets, keys, or storage.
