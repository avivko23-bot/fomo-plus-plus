// POST /api/withdraw  { kind: 'cash' | 'token', chain, coin, amount, to }   (Authorization: Bearer <privy access token>)
// Records a withdrawal REQUEST. Nothing is sent automatically: the fomo+ team sends it from the company wallet and marks it
// sent with its transaction (POST /api/ledger-admin). The amount is held from the moment it's requested.
import { json, store, privyUser, ukey, account, CH, STABLE, addrOk } from '../lib/ledger.mjs';

const MIN_CASH = 5;

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  let sub;
  try { sub = await privyUser(req); } catch (_) { return json(401, { error: 'sign in again' }); }
  if (!sub) return json(401, { error: 'sign in first' });

  let b; try { b = await req.json(); } catch (_) { return json(400, { error: 'bad body' }); }
  const kind = b.kind === 'token' ? 'token' : 'cash', c = CH[b.chain], to = String(b.to || '').trim(), amount = Math.floor(+b.amount * 1e6) / 1e6;
  if (!c || !c.coins[b.coin]) return json(400, { error: 'unknown network or coin' });
  if ((kind === 'cash') !== STABLE.has(b.coin)) return json(400, { error: 'pick ' + (kind === 'cash' ? 'usdc or usdt' : 'a token') + ' for this withdrawal' });
  if (!addrOk(c.vm, to)) return json(400, { error: 'that isn’t a valid ' + (c.vm === 'sol' ? 'solana' : b.chain) + ' address' });
  if (!(amount > 0)) return json(400, { error: 'enter an amount' });
  if (kind === 'cash' && amount < MIN_CASH) return json(400, { error: 'the minimum is $' + MIN_CASH });

  const a = await account(sub);
  const have = kind === 'cash' ? a.cash : ((a.tokens.find((t) => t.coin === b.coin) || {}).amount || 0);
  if (amount > have + 1e-9) return json(400, { error: 'that’s more than you have available' });
  if (a.withdrawals.filter((w) => w.status === 'pending').length >= 3) return json(429, { error: 'you have 3 withdrawals waiting already. we’ll process those first.' });

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const rec = { id, user: sub, kind, chain: b.chain, coin: b.coin, amount, to, status: 'pending', at: new Date().toISOString() };
  await store().setJSON(ukey(sub) + 'w/' + id, rec);
  return json(200, { ok: true, id });
};

export const config = { path: '/api/withdraw' };
