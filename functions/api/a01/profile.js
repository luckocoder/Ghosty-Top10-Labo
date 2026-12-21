// GET /api/a01/profile?id=105
import { json } from '../../_lib/common.js';
import { A01_USERS, readSession } from '../../_lib/a01.js';

export async function onRequestGet({ request }) {
  const session = readSession(request);
  if (!session) return json({ error: 'Ou pa konekte.' }, 401);

  const id = new URL(request.url).searchParams.get('id') ?? session.id;
  const user = Object.prototype.hasOwnProperty.call(A01_USERS, id) ? A01_USERS[id] : null;
  if (!user) return json({ error: 'Itilizatè sa a pa egziste.' }, 404);

  // VULN-A01-c2: IDOR - the requested id is never compared with the session user id.
  return json({ id: user.id, name: user.name, email: user.email, role: user.role, notes: user.notes });
}
