// POST /api/a08/update  { manifest: { version, url, sha256 } }
// SIMULATED: nothing is downloaded or installed. The url is never fetched.
import { FLAGS, json, readBody } from '../../_lib/common.js';

const OFFICIAL_VERSION = '1.0.3';

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const m = body.manifest && typeof body.manifest === 'object' ? body.manifest : null;
  if (!m) return json({ error: 'Manifès la dwe yon objè JSON.' }, 400);

  const version = String(m.version || '').slice(0, 30);
  // VULN-A08-c2: any manifest is accepted; no signature and no checksum are verified.
  const result = {
    accepted: true,
    version,
    message: 'Mizajou aksepte (simile). Okenn siyati pa verifye.',
  };
  if (version !== OFFICIAL_VERSION) result.flag = FLAGS['a08-c2'];
  return json(result);
}
