// POST /api/a09/check
//   c1: { challenge: "c1", counts: { A01: n, A07: m } }
//   c2: { challenge: "c2", selected: [...] }   (events that are MISSING from the logs)
//   c3: { challenge: "c3", line: "..." }        (log line that holds a password)
//   c4: { challenge: "c4", selected: [...] }    (sensible alert rules)
// The rules mirror the design of modules A01 and A07 (see instructor guide):
//   logged: successful logins, one login that stores the plaintext password
//   NOT logged: failed logins, access to another user's profile, non-admin access to admin
//   no alert exists for repeated failures
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const challenge = String(body.challenge || '');

  if (challenge === 'c1') {
    const counts = body.counts && typeof body.counts === 'object' ? body.counts : {};
    if (Number(counts.A01) >= 1 && Number(counts.A07) >= 1) {
      return json({ ok: true, message: 'Gen evènman nan A01 ak A07.', flag: FLAGS['a09-c1'] });
    }
    return json({ ok: false, message: 'Ou bezwen omwen yon evènman nan A01 ak yon lòt nan A07 (koneksyon reyisi).' });
  }

  if (challenge === 'c2') {
    if (sameSet(body.selected, ['failed_login', 'idor_access', 'admin_denied', 'no_alert'])) {
      return json({ ok: true, message: 'Ou jwenn tout sa ki manke.', flag: FLAGS['a09-c2'] });
    }
    return json({ ok: false, message: 'Konpare ak sa ou wè nan logs yo: kisa ki pa janm parèt?' });
  }

  if (challenge === 'c3') {
    const line = String(body.line || '').slice(0, 300);
    // VULN-A09-c3 (design): a login line stores the password in clear text (pass=...).
    if (/\bpass=\S+/i.test(line)) {
      return json({ ok: true, message: 'Wi, lòg sa a gen yon modpas an klè.', flag: FLAGS['a09-c3'] });
    }
    return json({ ok: false, message: 'Liy sa a pa gen done sansib.' });
  }

  if (challenge === 'c4') {
    if (sameSet(body.selected, ['burst_failed', 'admin_nonadmin', 'profile_enum'])) {
      return json({ ok: true, message: 'Bon règ alèt!', flag: FLAGS['a09-c4'] });
    }
    return json({ ok: false, message: 'Panse a evènman ki montre yon atak, pa aktivite nòmal.' });
  }

  return json({ ok: false, message: 'Defi enkoni.' }, 400);
}
