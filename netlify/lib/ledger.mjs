// The fomo+ account ledger, shared by the netlify functions (deposit-claim, balance, withdraw, ledger-admin).
// Lives in the Netlify Blobs store "ledger" (Netlify UI → Blobs):
//   tx/<chain>:<tx>          who credited this transaction (a transaction can be credited once)
//   u/<user>/d/<chain>:<tx>  a deposit, checked on-chain by the server before it's written
//   u/<user>/w/<id>          a withdrawal request: pending → sent (with its tx) or rejected. the team fulfils it.
// No secrets in here: Privy access tokens are checked against the app's public signing keys.
import { getStore } from '@netlify/blobs';
import { createRemoteJWKSet, importSPKI, jwtVerify } from 'jose';

export const APP_ID = 'cmxgxraby01vf0gl3drd42hie'; // public Privy App ID
const JWKS = createRemoteJWKSet(new URL(`https://auth.privy.io/api/v1/apps/${APP_ID}/jwks.json`));
const PEM = process.env.PRIVY_VERIFICATION_KEY; // optional: the PUBLIC verification key from the Privy dashboard

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const store = () => getStore({ name: 'ledger', consistency: 'strong' });
export const legacy = () => getStore({ name: 'deposit-claims', consistency: 'strong' });

export async function privyUser(req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) return null;
  const opts = { issuer: 'privy.io', audience: APP_ID };
  try { return (await jwtVerify(t, JWKS, opts)).payload.sub; } catch (err) {
    if (!PEM) throw err;
    return (await jwtVerify(t, await importSPKI(PEM.replace(/\\n/g, '\n'), 'ES256'), opts)).payload.sub;
  }
}
export const ukey = (sub) => 'u/' + String(sub).replace(/[^A-Za-z0-9_-]/g, '_') + '/';

// the deposit addresses, same as terminal/js/deposit-config.js (public addresses only)
export const ADDR = { solana: '3unUUrcUmKGg33vsBFwi8ZBy2p9MV12xy9f9oEd1KjZK', evm: '0x531304806787B2C1EE55f3c4Bc55090d6bE0AAF6' };
export const CH = {
  solana: { vm: 'sol', rpc: 'https://solana-rpc.publicnode.com', coins: { usdc: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', d: 6 }, sol: { d: 9 } } },
  base: { vm: 'evm', rpc: 'https://base-rpc.publicnode.com', coins: { usdc: { ca: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', d: 6 }, eth: { d: 18 } } },
  hyperevm: { vm: 'evm', rpc: 'https://rpc.hyperliquid.xyz/evm', coins: { usdc: { ca: '0xb88339CB7199b77E23DB6E890353E22632Ba630f', d: 6 }, hype: { d: 18 } } },
  robinhood: { vm: 'evm', rpc: null, coins: { eth: { d: 18 } } },
  ethereum: { vm: 'evm', rpc: 'https://ethereum-rpc.publicnode.com', coins: { usdc: { ca: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', d: 6 }, usdt: { ca: '0xdAC17F958D2ee523a2206206994597C13D831ec7', d: 6 }, eth: { d: 18 } } },
  arbitrum: { vm: 'evm', rpc: 'https://arbitrum-one-rpc.publicnode.com', coins: { usdc: { ca: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', d: 6 }, eth: { d: 18 } } },
  polygon: { vm: 'evm', rpc: 'https://polygon-bor-rpc.publicnode.com', coins: { usdc: { ca: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', d: 6 }, pol: { d: 18 } } },
  bnb: { vm: 'evm', rpc: 'https://bsc-rpc.publicnode.com', coins: { usdt: { ca: '0x55d398326f99059fF775485246999027B3197955', d: 18 }, usdc: { ca: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', d: 18 }, bnb: { d: 18 } } }
};
export const STABLE = new Set(['usdc', 'usdt']);
export const addrFor = (chain) => CH[chain] && (ADDR[chain] || ADDR[CH[chain].vm === 'sol' ? 'solana' : 'evm']);
export const txOk = (vm, tx) => (vm === 'sol' ? /^[1-9A-HJ-NP-Za-km-z]{64,90}$/ : /^0x[0-9a-fA-F]{64}$/).test(tx);
export const addrOk = (vm, a) => (vm === 'sol' ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ : /^0x[0-9a-fA-F]{40}$/).test(a);

async function rpc(url, method, params) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message || 'rpc error'); return j.result;
}
const big = (hex, d) => { const v = BigInt(hex && hex !== '0x' ? hex : '0x0'); const b = 10n ** BigInt(d); return Number(v / b) + Number(v % b) / Number(b); };
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

// how much of `coin` reached the deposit address in transaction `tx`, and who sent it. null = not found / not confirmed yet.
export async function verifyTx(chain, coin, tx) {
  const c = CH[chain], k = c.coins[coin], addr = addrFor(chain);
  if (c.vm === 'sol') {
    const t = await rpc(c.rpc, 'getTransaction', [tx, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'finalized' }]);
    if (!t || !t.meta) return null;
    if (t.meta.err) return { amount: 0 };
    const keys = t.transaction.message.accountKeys.map((a) => a.pubkey || a);
    let amount;
    if (k.mint) {
      const sum = (arr) => (arr || []).filter((b) => b.owner === addr && b.mint === k.mint).reduce((s, b) => s + (+b.uiTokenAmount.uiAmountString || 0), 0);
      amount = sum(t.meta.postTokenBalances) - sum(t.meta.preTokenBalances);
    } else { const i = keys.indexOf(addr); amount = i < 0 ? 0 : (t.meta.postBalances[i] - t.meta.preBalances[i]) / 1e9; }
    return { amount, from: keys[0], at: t.blockTime ? t.blockTime * 1000 : null };
  }
  const to = addr.toLowerCase();
  const [t, r] = await Promise.all([rpc(c.rpc, 'eth_getTransactionByHash', [tx]), rpc(c.rpc, 'eth_getTransactionReceipt', [tx])]);
  if (!t || !r) return null;
  if (r.status !== '0x1') return { amount: 0 };
  const amount = k.ca
    ? r.logs.filter((l) => l.address.toLowerCase() === k.ca.toLowerCase() && l.topics[0] === TRANSFER && l.topics[2] && '0x' + l.topics[2].slice(26).toLowerCase() === to).reduce((s, l) => s + big(l.data, k.d), 0)
    : ((t.to || '').toLowerCase() === to ? big(t.value, k.d) : 0);
  return { amount, from: t.from, at: null };
}

const CG = { sol: 'solana', eth: 'ethereum', hype: 'hyperliquid', bnb: 'binancecoin', pol: 'polygon-ecosystem-token' };
// live usd prices for the non-stable coins, from coingecko's public api. a coin it can't price is left out (shown as "—").
export async function prices(coins) {
  const ids = [...new Set(coins.filter((c) => CG[c]).map((c) => CG[c]))];
  if (!ids.length) return {};
  try {
    const r = await fetch('https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&ids=' + ids.join(','), { headers: { accept: 'application/json' } });
    if (!r.ok) return {};
    const j = await r.json(), out = {};
    for (const c of coins) if (CG[c] && j[CG[c]] && isFinite(+j[CG[c]].usd)) out[c] = +j[CG[c]].usd;
    return out;
  } catch (_) { return {}; }
}

async function listJSON(s, prefix) {
  const { blobs } = await s.list({ prefix });
  const out = await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' }).then((v) => v && Object.assign({ key: b.key }, v))));
  return out.filter(Boolean);
}

// everything the account holds: cash (usdc + usdt), every other coin by amount, and the history behind it.
// a withdrawal holds its amount from the moment it's requested; a rejected one gives it back.
export async function account(sub) {
  const s = store(), base = ukey(sub);
  const [deps, wds] = await Promise.all([listJSON(s, base + 'd/'), listJSON(s, base + 'w/')]);
  const held = {}; // coin → amount
  let cash = 0;
  for (const d of deps) { if (STABLE.has(d.coin)) cash += d.amount; else held[d.coin] = (held[d.coin] || 0) + d.amount; }
  for (const w of wds) {
    if (w.status === 'rejected') continue;
    if (w.kind === 'cash') cash -= w.amount; else held[w.coin] = (held[w.coin] || 0) - w.amount;
  }
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const tokens = Object.entries(held).map(([coin, amount]) => ({ coin, amount: r6(amount) })).filter((t) => t.amount > 1e-9);
  return {
    cash: Math.max(0, Math.round(cash * 100) / 100), tokens,
    deposits: deps.map(({ chain, coin, amount, tx, at }) => ({ chain, coin, amount, tx, at })).sort((a, b) => (b.at > a.at ? 1 : -1)),
    withdrawals: wds.map(({ key, id, kind, chain, coin, amount, to, status, at, sentTx, note }) => ({ id: id || key.split('/').pop(), kind, chain, coin, amount, to, status, at, sentTx: sentTx || null, note: note || null })).sort((a, b) => (b.at > a.at ? 1 : -1))
  };
}
