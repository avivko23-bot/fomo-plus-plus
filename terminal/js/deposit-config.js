/* Fomo+ deposits → fomo+ company custody (secure storage), not Privy wallets.
   Only PUBLIC deposit addresses and endpoint URLs go here. Never put API keys, signing keys or secrets in this file:
   it is served to every browser.

   Pick one of the two setups. Until one is filled in, the deposit window says "deposits open soon"
   and shows no address, so nobody can send funds that can't be credited. */
window.FOMO_DEPOSIT = {
  // A) Recommended: your backend asks the custody provider for THIS user's own deposit address
  //    (one per user per network, so every arrival is credited automatically).
  //    GET  {addressEndpoint}?chain=<chain id>&coin=<symbol>
  //         header Authorization: Bearer <privy access token>   (verify it server-side with the Privy app secret)
  //    →    { "address": "...", "memo": "optional tag/memo if the network needs one" }
  //    chain ids: solana, base, hyperevm, robinhood, ethereum, arbitrum, polygon, bnb
  addressEndpoint: '',

  // B) Shared company addresses: one per network. Users confirm each deposit with its transaction hash,
  //    the page checks it on-chain, then reports it to claimEndpoint so you can credit the right account.
  //    "evm" is used for every EVM chain unless that chain has its own entry (e.g. base: '0x…').
  addresses: { solana: '', evm: '' },

  //    POST {claimEndpoint}  { chain, coin, amount, tx, address, user }  (+ Authorization: Bearer <privy token>)
  //    Required for B (without it the page can't tell you who sent what). Optional for A.
  claimEndpoint: '',

  // Card deposits (the "card" tab → /terminal/card) run on MoonPay and pay straight into the deposit address above.
  //   apiKey:       your MoonPay PUBLISHABLE key (pk_live_… or pk_test_…). Public, safe to put here.
  //   signEndpoint: live keys need every checkout url signed with your MoonPay SECRET key, on your server:
  //                 POST {signEndpoint} { url }  → { "signature": base64(hmac-sha256(secret, url's query string incl. "?")) }
  //                 Test keys work without it. Point MoonPay's webhooks at your backend: externalCustomerId is the fomo+ account id.
  moonpay: { apiKey: '', signEndpoint: '' },

  // Cash App tab: your server creates a Lightning invoice with a swap service (e.g. Flashnet) that pays out USDC on Solana.
  //   POST {invoiceEndpoint} { amount, chain: 'solana', coin: 'usdc', address, user } (+ Authorization: Bearer <privy token>)
  //   → { "invoice": "lnbc…", "receive": 99.32, "expiresAt": "2026-12-11T10:00:00Z" }
  //   Empty: "continue to cash app" shows "coming soon to your region" with deposit-sol and how-to-buy-sol options.
  cashapp: { invoiceEndpoint: '' },

  // The "how to buy solana" video. A YouTube/Vimeo/Loom EMBED url (…/embed/…) or a direct .mp4. Empty shows a placeholder.
  howToBuySolVideo: '',

  // Numbers on the first "how copy works" card. Leave empty until they're measured on the fomo+ copy engine;
  // empty shows plain facts (8 chains, 7 deposit coins, one balance) instead. e.g. { exec: '99%', slip: '1.3%', detect: '200 ms' }
  stats: { exec: '', slip: '', detect: '' }
};
