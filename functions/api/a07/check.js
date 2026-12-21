// POST /api/a07/check
//   c1: { challenge: "c1", users: ["admin", ...] }
//   c3: { challenge: "c3", selected: ["predictable", ...] }
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const challenge = String(body.challenge || '');

  if (challenge === 'c1') {
    if (sameSet(body.users, ['admin', 'demo', 'marie'])) {
      return json({ ok: true, message: 'Ou jwenn 3 non yo egzakteman.', flag: FLAGS['a07-c1'] });
    }
    return json({ ok: false, message: 'Lis la pa egzak. Teste chak non epi gade mesaj erè a.' });
  }

  if (challenge === 'c3') {
    if (sameSet(body.selected, ['predictable', 'no_httponly', 'no_samesite', 'long_lifetime'])) {
      return json({ ok: true, message: 'Bon analiz! Cookie sesyon an pa sekirize.', flag: FLAGS['a07-c3'] });
    }
    return json({ ok: false, message: 'Gen kèk repons ki manke oswa ki twòp.' });
  }

  return json({ ok: false, message: 'Defi enkoni.' }, 400);
}
