// POST /api/a06/reset  { user: "marie", answer: "..." }
import { FLAGS, json, readBody } from '../../_lib/common.js';

const ACCEPTED = ['ble', 'bleu', 'blue'];

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  if (String(body.user) !== 'marie') return json({ ok: false, message: 'Itilizatè a pa egziste.' }, 404);

  // VULN-A06-c3: a guessable security question (favorite color) and NO attempt limit.
  if (ACCEPTED.includes(normalize(body.answer))) {
    return json({
      ok: true,
      message: 'Repons lan bon. Yon lyen rekiperasyon ta voye (simile).',
      flag: FLAGS['a06-c3'],
    });
  }
  return json({ ok: false, message: 'Repons lan pa bon. Ou ka eseye ankò san limit.' }, 401);
}
