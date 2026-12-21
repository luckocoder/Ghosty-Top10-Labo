// GET /api/a01/admin/users
import { FLAGS, json } from '../../../_lib/common.js';
import { A01_USERS, readSession } from '../../../_lib/a01.js';

export async function onRequestGet({ request }) {
  const session = readSession(request);
  if (!session) return json({ error: 'Ou pa konekte.' }, 401);

  // VULN-A01-c3: only checks that a session exists; the role is never checked.
  const users = Object.values(A01_USERS).map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role }));
  return json({ users, flag: FLAGS['a01-c3'] });
}
