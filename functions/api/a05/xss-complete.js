// POST /api/a05/xss-complete  { event: "ghosty-xss" }
// The XSS payload runs inside a sandboxed iframe in the visitor's browser. The parent page
// receives a postMessage and then calls this endpoint.
// LIMITATION: detection is client-side only, so anyone can call this endpoint directly.
// That is acceptable for a training challenge (documented in the instructor guide).
import { FLAGS, json, readBody } from '../../_lib/common.js';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  if (body.event === 'ghosty-xss') {
    return json({ ok: true, message: 'XSS detekte nan iframe sandbox la.', flag: FLAGS['a05-c3'] });
  }
  return json({ ok: false, message: 'Pa gen evènman XSS.' }, 400);
}
