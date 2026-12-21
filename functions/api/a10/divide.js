// GET /api/a10/divide?a=..&b=..
// On bad input this returns a deliberately verbose, FAKE error (fake paths, fake host).
import { FLAGS, json } from '../../_lib/common.js';

export async function onRequestGet({ request }) {
  const params = new URL(request.url).searchParams;
  const rawA = (params.get('a') ?? '').trim().slice(0, 40);
  const rawB = (params.get('b') ?? '').trim().slice(0, 40);
  const a = rawA === '' ? NaN : Number(rawA);
  const b = rawB === '' ? NaN : Number(rawB);

  if (Number.isNaN(a) || Number.isNaN(b) || b === 0) {
    // VULN-A10-c1: the error response exposes a stack trace, internal host and a reference.
    return json(
      {
        error: 'UnhandledException',
        exception: b === 0 ? 'ZeroDivisionError: division by zero' : 'TypeError: operand is not a finite number',
        stack: [
          'at divide (/srv/app/handlers/calc.js:42:11)',
          'at handleRequest (/srv/app/core/router.js:118:20)',
          'at Layer.handle (/srv/app/node_modules/express-lab/lib/layer.js:95:5)',
        ],
        db_host: 'db-internal-01.lab.test:5432',
        server: 'ghosty-calc 2.3.1 (Node 18.19.0, express-lab 4.17.1)',
        request: { a: rawA, b: rawB },
        internal_ref: FLAGS['a10-c1'],
      },
      500,
    );
  }
  return json({ a, b, result: a / b });
}
