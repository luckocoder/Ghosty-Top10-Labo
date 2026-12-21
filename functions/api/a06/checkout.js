// POST /api/a06/checkout  { items: [{ sku, qty }], coupons: ["BYEVENI10", ...] }
import { FLAGS, json, readBody } from '../../_lib/common.js';

const CATALOG = {
  'kafe-ghosty': { name: 'Kafe Ghosty', price: 5 },
  'mug-ghosty': { name: 'Mug Ghosty', price: 12 },
  'steker-ghosty': { name: 'Stikè Ghosty', price: 2.5 },
};

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const items = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  const coupons = Array.isArray(body.coupons) ? body.coupons.slice(0, 20).map((c) => String(c).toUpperCase()) : [];

  let total = 0;
  const lines = [];
  for (const item of items) {
    const sku = String(item && item.sku);
    const qty = Number(item && item.qty);
    if (!Object.prototype.hasOwnProperty.call(CATALOG, sku)) return json({ error: `SKU enkoni: ${sku.slice(0, 30)}` }, 400);
    if (!Number.isFinite(qty)) return json({ error: 'Kantite a dwe yon nonb.' }, 400);
    // VULN-A06-c1: qty is never checked to be > 0, so a line total can be negative.
    const lineTotal = CATALOG[sku].price * qty;
    lines.push({ sku, name: CATALOG[sku].name, qty, lineTotal });
    total += lineTotal;
  }

  // VULN-A06-c2: duplicates in the coupon list are accepted; each one gives another 10% off.
  let applied = 0;
  for (const code of coupons) {
    if (code === 'BYEVENI10') {
      total *= 0.9;
      applied++;
    }
  }
  total = Math.round(total * 100) / 100;

  const flags = {};
  if (items.length > 0 && total < 1) flags.c1 = FLAGS['a06-c1'];
  if (applied >= 3) flags.c2 = FLAGS['a06-c2'];

  return json({ lines, couponsApplied: applied, total, flags });
}
