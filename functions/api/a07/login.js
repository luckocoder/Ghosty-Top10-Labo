// POST /api/a07/login  { username, password, challenge? }
// Used by A07-c1 (user enumeration), A07-c2 (no lockout) and A07-c3 (weak session cookie).
import { FLAGS, getCookies, getSecret, hmacHex, json, makeCookie, readBody, safeEqual, toB64 } from '../../_lib/common.js';

const USERS = {
  admin: { password: 'FAKE-admin-pass-lab-only', uid: 1000 },
  demo: { password: 'demo123', uid: 1001 },
  marie: { password: 'FAKE-marie-pass-lab-only', uid: 1002 },
};

// Stateless attempt counter: "count.signature" stored in an HMAC-signed cookie.
async function readAttempts(request, secret) {
  const raw = getCookies(request).ghosty_attempts || '';
  const [count, sig] = raw.split('.');
  if (!count || !sig || !/^\d{1,4}$/.test(count)) return 0;
  const expected = await hmacHex(secret, `attempts:${count}`);
  return safeEqual(sig, expected) ? Number(count) : 0;
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const username = String(body.username || '').slice(0, 40);
  const password = String(body.password || '').slice(0, 80);
  const challenge = String(body.challenge || '');
  const known = Object.prototype.hasOwnProperty.call(USERS, username);

  if (known && USERS[username].password === password) {
    // VULN-A07-c3: predictable session value, no HttpOnly, no SameSite, one-year lifetime.
    const sid = toB64(`user:${username}:${USERS[username].uid}`);
    const cookie = `ghosty_sid=${sid}; Path=/; Max-Age=31536000`;
    return json({ ok: true, message: `Koneksyon reyisi, ${username}.`, user: username }, 200, { 'Set-Cookie': cookie });
  }

  // VULN-A07-c1: different messages reveal which usernames exist (user enumeration).
  const message = known ? 'Modpas la pa bon' : 'Itilizatè a pa egziste';
  const result = { ok: false, message };
  const headers = {};

  if (challenge === 'c2') {
    const secret = getSecret(env);
    // VULN-A07-c2: the counter only counts. There is no lockout, no delay, no CAPTCHA.
    const count = (await readAttempts(request, secret)) + 1;
    const sig = await hmacHex(secret, `attempts:${count}`);
    headers['Set-Cookie'] = makeCookie('ghosty_attempts', `${count}.${sig}`, {
      path: '/api/a07',
      maxAge: 3600,
      httpOnly: true,
      sameSite: 'Strict',
    });
    result.attempts = count;
    if (count >= 10) {
      result.notice = 'Pa gen okenn limit: ou ka eseye otan fwa ou vle, sèvè a pa bloke ou.';
      result.flag = FLAGS['a07-c2'];
    }
  }
  return json(result, 401, headers);
}
