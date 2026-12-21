// POST /api/a04/check
//   c1: { challenge: "c1", answers: { alice: "plaintext" | "weak" | "strong", ... } }
//   c3: { challenge: "c3", users: ["henri", "karine"] }
// Only classification is validated here. There is no cracking tool in this lab.
import { FLAGS, json, readBody, sameSet } from '../../_lib/common.js';

// VULN-A04-c1: the fake table stores plaintext passwords and unsalted MD5 hashes.
const EXPECTED_C1 = {
  alice: 'plaintext',
  bob: 'weak',
  carol: 'strong',
  dave: 'plaintext',
  erin: 'weak',
  frank: 'strong',
};

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const challenge = String(body.challenge || '');

  if (challenge === 'c1') {
    const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
    const wrong = Object.keys(EXPECTED_C1).filter((name) => answers[name] !== EXPECTED_C1[name]);
    if (wrong.length === 0) {
      return json({ ok: true, message: 'Tout klasifikasyon yo bon!', flag: FLAGS['a04-c1'] });
    }
    return json({ ok: false, message: `${wrong.length} ranje pa bon toujou. Gade fòm chèn nan.` });
  }

  if (challenge === 'c3') {
    // VULN-A04-c3: unsalted MD5 means the same password gives the same hash.
    // henri and karine share the same unsalted MD5 hash.
    if (sameSet(body.users, ['henri', 'karine'])) {
      return json({ ok: true, message: 'Egzak: menm modpas + pa gen sel = menm hash.', flag: FLAGS['a04-c3'] });
    }
    return json({ ok: false, message: 'Pa sa. Chèche de hash ki parèy.' });
  }

  return json({ ok: false, message: 'Defi enkoni.' }, 400);
}
