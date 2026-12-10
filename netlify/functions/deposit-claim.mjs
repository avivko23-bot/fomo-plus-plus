// Deposit claims for the shared company addresses (terminal/js/deposit-config.js → claimEndpoint).
// The browser has already checked the transaction on-chain; this records WHO says they sent it, tied to a
// verified Privy login, so the deposit can be credited to the right account. First claim of a tx wins.
// Records live in the Netlify Blobs store "deposit-claims" (Netlify UI → Blobs), one per chain:tx.
// No secrets: Privy access tokens are checked against the app's public signing keys.
import { getStore } from '@netlify/blobs';
import { createRemoteJWKSet, importSPKI, jwtVerify } from 'jose';

const APP_ID = 'cmxgxraby01vf0gl3drd42hie'; // public Privy App ID
const JWKS = createRemoteJWKSet(new URL(`https://auth.privy.io/api/v1/apps/${APP_ID}/jwks.json`));
// optional fallback: the "verification key" from the Privy dashboard (a PUBLIC key) as a Netlify env var
const PEM = process.env.PRIVY_VERIFICATION_KEY;

const CHAINS = { solana: 'sol', base: 'evm', hyperevm: 'evm', robinhood: 'evm', ethereum: 'evm', arbitrum: 'evm', polygon: 'evm', bnb: 'evm' };
const COINS = new Set(['usdc', 'usdt', 'eth', 'sol', 'hype', 'pol', 'bnb']);
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function privyUser(req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) return null;
  const opts = { issuer: 'privy.io', audience: APP_ID };
  try { return (await jwtVerify(t, JWKS, opts)).payload.sub; } catch (err) {
    if (!PEM) throw err;
    return (await jwtVerify(t, await importSPKI(PEM.replace(/\\n/g, '\n'), 'ES256'), opts)).payload.sub;
  }
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  let sub;
  try { sub = await privyUser(req); } catch (_) { return json(401, { error: 'sign in again' }); }
  if (!sub) return json(401, { error: 'sign in first' });

  let b; try { b = await req.json(); } catch (_) { return json(400, { error: 'bad body' }); }
  const vm = CHAINS[b.chain];
  const tx = String(b.tx || '').trim();
  if (!vm || !COINS.has(b.coin)) return json(400, { error: 'unknown chain or coin' });
  if (!(vm === 'sol' ? /^[1-9A-HJ-NP-Za-km-z]{64,90}$/ : /^0x[0-9a-fA-F]{64}$/).test(tx)) return json(400, { error: 'bad transaction hash' });

  const store = getStore({ name: 'deposit-claims', consistency: 'strong' });
  const key = `${b.chain}:${vm === 'evm' ? tx.toLowerCase() : tx}`;
  const prev = await store.get(key, { type: 'json' });
  if (prev) return json(prev.user === sub ? 200 : 409, prev.user === sub ? { ok: true, again: true } : { error: 'this transaction was already claimed' });

  const rec = {
    // the Privy account is the owner: every login method linked to it (email, google, wallet…) lands on the same sub
    user: sub, email: typeof b.email === 'string' ? b.email.slice(0, 200) : null,
    method: typeof b.method === 'string' ? b.method.slice(0, 30) : null, handle: typeof b.handle === 'string' ? b.handle.slice(0, 100) : null,
    chain: b.chain, coin: b.coin, amount: Number.isFinite(+b.amount) ? +b.amount : null, // amount as the browser read it on-chain; re-check before crediting
    tx, address: String(b.address || '').slice(0, 100), at: new Date().toISOString(), credited: false
  };
  await store.setJSON(key, rec);
  return json(200, { ok: true });
};

export const config = { path: '/api/deposit-claim' };
