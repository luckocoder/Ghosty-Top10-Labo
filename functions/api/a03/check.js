// POST /api/a03/check  { challenge: "c1"|"c2"|"c3", answer: ... }
// Everything is simulated. Nothing is downloaded or installed.
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const challenge = String(body.challenge || '');
  const answer = body.answer;

  if (challenge === 'c1') {
    // VULN-A03-c1: the fake app depends on outdated packages with known advisories (simulated).
    // pixelrender-lab 1.2.0 (<1.5.0), authkit-lab 0.9.4 (<1.0.0), logtail-lab 4.0.2 (<4.0.3)
    if (sameSet(answer, ['pixelrender-lab', 'authkit-lab', 'logtail-lab'])) {
      return json({ ok: true, message: 'Bon! Sa yo se pakè ki vilnerab.', flag: FLAGS['a03-c1'] });
    }
    return json({ ok: false, message: 'Konpare vèsyon enstale a ak vèsyon ki afekte nan tablo a.' });
  }

  if (challenge === 'c2') {
    // VULN-A03-c2: two external scripts have no integrity (SRI) attribute (simulated, never loaded).
    // Lines 2 and 3 of the fake <head> have no integrity attribute.
    if (sameSet(answer, ['2', '3'])) {
      return json({ ok: true, message: 'Egzakteman: liy sa yo pa gen SRI (integrity).', flag: FLAGS['a03-c2'] });
    }
    return json({ ok: false, message: 'Gen yon lòt liy (oswa plis) ki manke atribi integrity.' });
  }

  if (challenge === 'c3') {
    // VULN-A03-c3: the dependency "lodahs" is a typosquat of "lodash" (simulated).
    if (String(answer) === 'lodahs') {
      return json({ ok: true, message: 'Wi! "lodahs" sanble ak "lodash" men se yon typosquat.', flag: FLAGS['a03-c3'] });
    }
    return json({ ok: false, message: 'Pa sa. Chèche yon non ki sanble ak yon pakè popilè.' });
  }

  return json({ ok: false, message: 'Defi enkoni.' }, 400);
}
