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
  addresses: { solana: '3unUUrcUmKGg33vsBFwi8ZBy2p9MV12xy9f9oEd1KjZK', evm: '0x531304806787B2C1EE55f3c4Bc55090d6bE0AAF6' },

  //    POST {claimEndpoint}  { chain, coin, amount, tx, address, user }  (+ Authorization: Bearer <privy token>)
  //    Required for B (without it the page can't tell you who sent what). Optional for A.
  claimEndpoint: '/api/deposit-claim', // netlify/functions/deposit-claim.mjs

  // The account ledger (netlify/functions/balance.mjs): cash, positions, deposits and withdrawals of the signed-in account.
  //    GET  {balanceEndpoint}   header Authorization: Bearer <privy access token>
  //    →    { cash, positions, tokens: [{ coin, amount, usd }], deposits: [...], withdrawals: [...] }
  //    Empty shows "—" instead of a number, so nobody sees a balance that isn't real.
  balanceEndpoint: '/api/balance',

  // Withdrawal requests (netlify/functions/withdraw.mjs). A request is recorded and the fomo+ team sends it from the
  // company wallet, then marks it sent with its transaction (netlify/functions/ledger-admin.mjs).
  withdrawEndpoint: '/api/withdraw',
  // How long the team takes to send a withdrawal. Shown next to the withdraw button, so keep it true.
  withdrawTime: '24 hours',

  // The "how to buy solana" video. A YouTube/Vimeo/Loom EMBED url (…/embed/…) or a direct .mp4. Empty shows a placeholder.
  howToBuySolVideo: '',

  // Numbers on the first "how copy works" card. Leave empty until they're measured on the fomo+ copy engine;
  // empty shows plain facts (8 chains, 7 deposit coins, one balance) instead. e.g. { exec: '99%', slip: '1.3%', detect: '200 ms' }
  stats: { exec: '', slip: '', detect: '' }
};
