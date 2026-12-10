// The team's side of withdrawals. Needs the Netlify environment variable LEDGER_ADMIN_KEY (pick any long random string,
// set it in Netlify → Site configuration → Environment variables; never commit it). Send it as the header x-admin-key.
//   GET  /api/ledger-admin                    → every withdrawal waiting to be sent, oldest first
//   GET  /api/ledger-admin?all=1              → every withdrawal and deposit
//   POST /api/ledger-admin { key, status: 'sent', sentTx }      mark a withdrawal sent (after sending it from the company wallet)
//   POST /api/ledger-admin { key, status: 'rejected', note }    reject it; the amount goes back to the account
import { timingSafeEqual } from 'node:crypto';
import { json, store } from '../lib/ledger.mjs';

const ok = (req) => {
  const want = process.env.LEDGER_ADMIN_KEY || '', got = req.headers.get('x-admin-key') || '';
  if (want.length < 16 || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
};

export default async (req) => {
  if (!process.env.LEDGER_ADMIN_KEY) return json(503, { error: 'set LEDGER_ADMIN_KEY in the Netlify environment first' });
  if (!ok(req)) return json(401, { error: 'wrong admin key' });
  const s = store();
  if (req.method === 'GET') {
    const all = new URL(req.url).searchParams.get('all');
    const { blobs } = await s.list({ prefix: 'u/' });
    const keys = blobs.map((b) => b.key).filter((k) => all || k.includes('/w/'));
    const recs = (await Promise.all(keys.map((k) => s.get(k, { type: 'json' }).then((v) => v && Object.assign({ key: k }, v))))).filter(Boolean);
    return json(200, recs.filter((r) => all || r.status === 'pending').sort((a, b) => (a.at > b.at ? 1 : -1)));
  }
  if (req.method === 'POST') {
    let b; try { b = await req.json(); } catch (_) { return json(400, { error: 'bad body' }); }
    if (!/^u\/[^/]+\/w\/[a-z0-9]+$/.test(String(b.key || ''))) return json(400, { error: 'key must be a withdrawal key from the GET list' });
    const w = await s.get(b.key, { type: 'json' });
    if (!w) return json(404, { error: 'no such withdrawal' });
    if (w.status !== 'pending') return json(409, { error: 'already ' + w.status });
    if (b.status === 'sent' && !String(b.sentTx || '').trim()) return json(400, { error: 'add the transaction you sent it in (sentTx)' });
    if (b.status !== 'sent' && b.status !== 'rejected') return json(400, { error: 'status is sent or rejected' });
    Object.assign(w, { status: b.status, sentTx: b.status === 'sent' ? String(b.sentTx).trim() : null, note: b.note ? String(b.note).slice(0, 300) : null, doneAt: new Date().toISOString() });
    await s.setJSON(b.key, w);
    return json(200, w);
  }
  return json(405, { error: 'GET or POST' });
};

export const config = { path: '/api/ledger-admin' };
