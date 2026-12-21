// POST /api/a02/check  { selected: ["db_password", ...] }
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

const SENSITIVE = ['db_password', 'jwt_secret', 'api_key'];

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  if (sameSet(body.selected, SENSITIVE)) {
    return json({ ok: true, message: 'Dakò! Se vre sa yo ki enfòmasyon sansib.', flag: FLAGS['a02-c3'] });
  }
  return json({ ok: false, message: 'Poko bon. Chèche sa ki ta ka ba yon atakan aksè.' });
}
