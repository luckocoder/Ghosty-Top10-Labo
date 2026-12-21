// POST /api/a02/login  { username, password }   (fake admin panel)
import { FLAGS, json, readBody } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const username = String(body.username || '');
  const password = String(body.password || '');
  // VULN-A02-c1: default credentials admin / admin were never changed.
  if (username === 'admin' && password === 'admin') {
    return json({ ok: true, message: 'Byenvini nan panèl admin lan (fo).', flag: FLAGS['a02-c1'] });
  }
  return json({ ok: false, message: 'Idantifyan yo pa bon.' }, 401);
}
