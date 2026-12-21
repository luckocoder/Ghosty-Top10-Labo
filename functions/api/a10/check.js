// POST /api/a10/check  { leaked: ["paths", "dbhost", "version", "ref"], instead: "generic" }
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  if (sameSet(body.leaked, ['paths', 'dbhost', 'version', 'ref']) && body.instead === 'generic') {
    return json({ ok: true, message: 'Egzak: montre yon mesaj jenerik, kenbe detay yo nan log sèvè a.', flag: FLAGS['a10-c3'] });
  }
  return json({ ok: false, message: 'Tcheke ankò: kisa erè a te revele, epi kisa pou montre itilizatè a?' });
}
