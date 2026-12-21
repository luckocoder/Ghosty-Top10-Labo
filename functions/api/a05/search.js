// GET /api/a05/search?q=...
// SIMULATED: SELECT name, price FROM products WHERE published = 1 AND name LIKE '%<q>%'
import { FLAGS, json } from '../../_lib/common.js';
import { SqlSyntaxError, runWhere } from '../../_lib/minisql.js';

const PRODUCTS = [
  { name: 'Kafe Ghosty', price: 5, published: 1 },
  { name: 'Mug Ghosty', price: 12, published: 1 },
  { name: 'Stikè Ghosty', price: 2.5, published: 1 },
  { name: 'T-shirt Ghosty', price: 18, published: 1 },
  { name: 'Prototip (pa piblik ankò)', price: 99, published: 0 },
  { name: `Kòd entèn: ${FLAGS['a05-c2']}`, price: 0, published: 0 },
];

export async function onRequestGet({ request }) {
  const q = (new URL(request.url).searchParams.get('q') || '').slice(0, 120);

  // VULN-A05-c2: the search term is concatenated into the query string.
  const where = `published = 1 AND name LIKE '%${q}%'`;
  const query = `SELECT name, price FROM products WHERE ${where}`;

  try {
    const rows = runWhere(where, PRODUCTS).map((r) => ({ name: r.name, price: r.price }));
    return json({ query, count: rows.length, rows });
  } catch (err) {
    if (err instanceof SqlSyntaxError) {
      return json({ query, error: `Erè sentaks SQL (simile): ${err.message}` }, 400);
    }
    return json({ query, error: 'Erè entèn (simile).' }, 500);
  }
}
