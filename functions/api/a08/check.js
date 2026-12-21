// POST /api/a08/check  { mapping: { update: "signature", price: "recompute", cookie: "hmac" } }
import { FLAGS, json, readBody } from '../../_lib/common.js';

const EXPECTED = { update: 'signature', price: 'recompute', cookie: 'hmac' };

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const mapping = body.mapping && typeof body.mapping === 'object' ? body.mapping : {};
  const wrong = Object.keys(EXPECTED).filter((k) => mapping[k] !== EXPECTED[k]);
  if (wrong.length === 0) {
    return json({ ok: true, message: 'Tout asosyasyon yo bon!', flag: FLAGS['a08-c3'] });
  }
  return json({ ok: false, message: `${wrong.length} asosyasyon pa bon toujou.` });
}
