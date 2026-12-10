// POST /api/deposit-claim  { chain, coin, tx }   (Authorization: Bearer <privy access token>)
// Credits a deposit to the signed-in Privy account. The server reads the transaction on-chain itself and credits only
// what actually reached the fomo+ deposit address; the browser's numbers are never trusted. A transaction is credited once.
import { json, store, legacy, privyUser, ukey, CH, addrFor, txOk, verifyTx } from '../lib/ledger.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  let sub;
  try { sub = await privyUser(req); } catch (_) { return json(401, { error: 'sign in again' }); }
  if (!sub) return json(401, { error: 'sign in first' });

  let b; try { b = await req.json(); } catch (_) { return json(400, { error: 'bad body' }); }
  const c = CH[b.chain], tx0 = String(b.tx || '').trim();
  if (!c || !c.coins[b.coin]) return json(400, { error: 'unknown network or coin' });
  if (!c.rpc) return json(400, { error: 'we can’t check this network automatically yet. contact support with the transaction hash.' });
  if (!txOk(c.vm, tx0)) return json(400, { error: 'that doesn’t look like a transaction hash for this network' });
  const tx = c.vm === 'evm' ? tx0.toLowerCase() : tx0, id = `${b.chain}:${tx}`;

  const s = store();
  const prev = await s.get('tx/' + id, { type: 'json' });
  if (prev) return prev.user === sub ? json(200, { ok: true, again: true, amount: prev.amount, coin: prev.coin }) : json(409, { error: 'this transaction was already credited to another account' });
  const old = await legacy().get(id, { type: 'json' }); // claims made before the ledger existed
  if (old && old.user !== sub) return json(409, { error: 'this transaction was already claimed by another account' });

  let v;
  try { v = await verifyTx(b.chain, b.coin, tx); } catch (_) { return json(502, { error: 'couldn’t reach the network, try again in a minute' }); }
  if (!v) return json(404, { error: 'transaction not found or not final yet. try again in a minute.' });
  if (!(v.amount > 0)) return json(422, { error: `no ${b.coin} reached the fomo+ deposit address in that transaction` });

  const rec = { user: sub, chain: b.chain, coin: b.coin, amount: v.amount, tx, from: v.from || null, address: addrFor(b.chain), at: new Date().toISOString(), sentAt: v.at ? new Date(v.at).toISOString() : null,
    email: typeof b.email === 'string' ? b.email.slice(0, 200) : null, method: typeof b.method === 'string' ? b.method.slice(0, 30) : null };
  // re-check right before writing so two tabs can't credit the same transaction twice
  const again = await s.get('tx/' + id, { type: 'json' });
  if (again) return again.user === sub ? json(200, { ok: true, again: true, amount: again.amount, coin: again.coin }) : json(409, { error: 'this transaction was already credited to another account' });
  await s.setJSON('tx/' + id, rec);
  await s.setJSON(ukey(sub) + 'd/' + id, rec);
  return json(200, { ok: true, amount: v.amount, coin: b.coin });
};

export const config = { path: '/api/deposit-claim' };
