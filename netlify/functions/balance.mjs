// GET /api/balance   (Authorization: Bearer <privy access token>)
// → { cash, positions, tokens: [{ coin, amount, usd }], deposits: [...], withdrawals: [...] }
// cash is usdc + usdt credited from verified deposits, minus withdrawals. positions is what the other coins in the account
// are worth at live prices (null when no price could be read). Every number comes from the ledger, nothing is estimated.
import { json, privyUser, account, prices } from '../lib/ledger.mjs';

export default async (req) => {
  if (req.method !== 'GET') return json(405, { error: 'GET only' });
  let sub;
  try { sub = await privyUser(req); } catch (_) { return json(401, { error: 'sign in again' }); }
  if (!sub) return json(401, { error: 'sign in first' });
  const a = await account(sub);
  const px = await prices(a.tokens.map((t) => t.coin));
  a.tokens = a.tokens.map((t) => Object.assign(t, { usd: px[t.coin] != null ? Math.round(t.amount * px[t.coin] * 100) / 100 : null }));
  a.positions = a.tokens.some((t) => t.usd == null) ? null : Math.round(a.tokens.reduce((s, t) => s + t.usd, 0) * 100) / 100;
  return json(200, a);
};

export const config = { path: '/api/balance' };
