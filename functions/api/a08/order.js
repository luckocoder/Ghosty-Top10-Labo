// POST /api/a08/order  { item, price }   (+ cookie ghosty_profile = base64 JSON {"plan":"gratis"})
import { FLAGS, fromB64, getCookies, json, readBody } from '../../_lib/common.js';

const REAL_PRICE = 20;

function readProfile(request) {
  const raw = getCookies(request).ghosty_profile;
  if (!raw) return { plan: 'gratis' };
  try {
    const text = fromB64(decodeURIComponent(raw));
    const data = JSON.parse(text);
    return data && typeof data === 'object' ? data : { plan: 'gratis' };
  } catch {
    return { plan: 'gratis' };
  }
}

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const price = Number(body.price);
  if (!Number.isFinite(price)) return json({ error: 'Pri a dwe yon nonb.' }, 400);

  // VULN-A08-c1: the cookie is unsigned base64 JSON and is trusted as-is.
  const profile = readProfile(request);
  // VULN-A08-c1: the client-supplied price is trusted; it is never recomputed on the server.
  const result = { item: 'ebook-ghosty', charged: price, plan: String(profile.plan).slice(0, 20) };

  if (price < REAL_PRICE || profile.plan === 'premium') {
    result.message = 'Kòmand aksepte (simile), men sèvè a te fè konfyans done kliyan an.';
    result.flag = FLAGS['a08-c1'];
  } else {
    result.message = 'Kòmand nòmal aksepte (simile).';
  }
  return json(result);
}
