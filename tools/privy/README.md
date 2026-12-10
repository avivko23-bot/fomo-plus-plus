# Privy login bridge

`auth.jsx` mounts Privy's React SDK off-screen and exposes `window.FomoAuth` to the vanilla terminal:
`oauth('google' | 'apple')`, `emailSend(email)`, `emailVerify(code)`, `wallet()` (Privy's wallet modal,
Phantom / MetaMask / Solflare only), `logout()`, `token()`. State changes arrive as `fomo:auth` window events.
The terminal loads it only when a login screen opens, or when a saved Privy session needs refreshing.

Build (output goes to `terminal/js/auth/`, which is committed so Netlify needs no build step):

    cd tools/privy && npm i && ./build.sh

Only the public App ID is in the bundle. The App Secret is for server-side token checks and must never be
committed or shipped to the browser.

Privy dashboard checklist (dashboard.privy.io → your app):
- Login methods: enable Email, Google, Apple and External wallets (Ethereum + Solana).
- Allowed domains: add the site's origin(s), e.g. https://your-domain and your Netlify URL.
- Google and Apple: Privy's default credentials work for testing; add your own OAuth client for production.
- Embedded wallets are off in the bridge config, so it makes no wallets on login.
