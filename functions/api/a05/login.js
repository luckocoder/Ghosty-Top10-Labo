// POST /api/a05/login  { username, password }
// SIMULATED SQL injection: the query string is built by concatenation and run through
// a tiny hand-written evaluator (see _lib/minisql.js). There is no database.
import { FLAGS, json, readBody } from '../../_lib/common.js';
import { SqlSyntaxError, runWhere } from '../../_lib/minisql.js';

const USERS = [
  { name: 'admin', pass: 'FAKE-admin-pass-lab-only', role: 'admin' },
  { name: 'demo', pass: 'demo123', role: 'user' },
  { name: 'marie', pass: 'FAKE-marie-pass-lab-only', role: 'user' },
];

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const u = String(body.username || '').slice(0, 120);
  const p = String(body.password || '').slice(0, 120);

  // VULN-A05-c1: user input is concatenated into the query string (no parameters).
  const where = `name = '${u}' AND pass = '${p}'`;
  const query = `SELECT * FROM users WHERE ${where}`;

  let rows;
  try {
    rows = runWhere(where, USERS);
  } catch (err) {
    if (err instanceof SqlSyntaxError) {
      return json({ ok: false, query, error: `Erè sentaks SQL (simile): ${err.message}` }, 400);
    }
    return json({ ok: false, query, error: 'Erè entèn (simile).' }, 500);
  }

  if (rows.length === 0) {
    return json({ ok: false, query, message: 'Non itilizatè oswa modpas pa bon.' }, 401);
  }

  const first = rows[0];
  const legit = USERS.some((x) => x.name === u && x.pass === p);
  if (legit) {
    return json({ ok: true, query, user: { name: first.name, role: first.role }, message: 'Koneksyon nòmal (pa gen injection).' });
  }
  return json({
    ok: true,
    query,
    user: { name: first.name, role: first.role },
    message: `Ou antre kòm ${first.name} san modpas la. Se yon SQL injection!`,
    flag: FLAGS['a05-c1'],
  });
}
