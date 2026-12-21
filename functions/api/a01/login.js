// POST /api/a01/login  { username, password }
import { FLAGS, json, makeCookie, readBody, toB64 } from '../../_lib/common.js';
import { A01_USERS } from '../../_lib/a01.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const username = String(body.username || '').slice(0, 40);
  const password = String(body.password || '').slice(0, 80);
  const user = Object.values(A01_USERS).find((u) => u.name === username && u.password === password);
  if (!user) return json({ ok: false, message: 'Non itilizatè oswa modpas pa bon.' }, 401);

  // VULN-A01-c1: the cookie is only base64(user id): deliberately unsigned and forgeable.
  // (HttpOnly is also missing on purpose so learners can inspect it in the browser.)
  const cookie = makeCookie('ghosty_a01', encodeURIComponent(toB64(String(user.id))), { sameSite: 'Lax' });
  const result = {
    ok: true,
    message: 'Koneksyon reyisi.',
    user: { id: user.id, name: user.name, role: user.role },
  };
  if (user.name === 'demo') result.flag = FLAGS['a01-c1'];
  return json(result, 200, { 'Set-Cookie': cookie });
}
