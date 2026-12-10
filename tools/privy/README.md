# Privy login bridge

`auth.jsx` mounts Privy's React SDK off-screen and exposes `window.FomoAuth` to the vanilla terminal:
`oauth("google" | "apple" | "discord")`, `telegram()`, `emailSend(email)`, `emailVerify(code)`, `smsSend(phone)`, `smsVerify(code)`, `logout()`, `token()`. State changes arrive as `fomo:auth` window events.
The terminal loads it only when a login screen opens, or when a saved Privy session needs refreshing.

Build (output goes to `terminal/js/auth/`, which is committed so Netlify needs no build step):

    cd tools/privy && npm i && ./build.sh

Only the public App ID is in the bundle. The App Secret is for server-side token checks and must never be
committed or shipped to the browser.

Privy dashboard checklist (dashboard.privy.io → your app):
- Login methods: enable Email, SMS, Google, Discord and Telegram. Leave External wallets off: there is no wallet sign-in.
- Telegram: set your bot token in Privy, and in @BotFather run /setdomain for the bot with your site domain.
- Allowed domains: add the site's origin(s), e.g. https://your-domain and your Netlify URL.
- Google and Discord: Privy's default credentials work for testing; add your own OAuth clients for production.
- Embedded wallets: leave them off. Deposits go to fomo+ company custody (see `terminal/js/deposit-config.js`), not to Privy wallets.
- Account funding: not used (deposits are crypto only, from any wallet or exchange).
