// POST /api/verify  { challengeId, flag }  ->  { ok: true|false }
// Flags are compared on the server only. Nothing is stored.
import { FLAGS, json, readBody, safeEqual } from '../_lib/common.js';

export async function onRequestPost(context) {
  const body = await readBody(context.request);
  const id = String(body.challengeId || '').toLowerCase().slice(0, 20);
  const flag = String(body.flag || '').trim().slice(0, 80);
  const expected = Object.prototype.hasOwnProperty.call(FLAGS, id) ? FLAGS[id] : null;
  const ok = expected !== null && safeEqual(flag, expected);
  return json({ ok });
}
