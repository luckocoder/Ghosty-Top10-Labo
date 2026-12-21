// POST /api/a10/pay  { card, amount }
// SIMULATED payment check. No real card processing exists in this lab.
import { FLAGS, json, readBody } from '../../_lib/common.js';

// Simulated verification service. It "crashes" for cards ending in 0000.
function verifyPayment(card) {
  if (card.endsWith('0000')) throw new Error('PaymentGatewayTimeout: verify-svc unreachable');
  return !card.endsWith('1111'); // cards ending in 1111 are declined
}

export async function onRequestPost({ request }) {
  const body = await readBody(request);
  const card = String(body.card || '').replace(/[\s-]/g, '');
  const amount = Number(body.amount);
  if (!/^\d{12,19}$/.test(card)) return json({ error: 'Nimewo kat la dwe gen 12 a 19 chif.' }, 400);
  if (!Number.isFinite(amount) || amount <= 0) return json({ error: 'Montan an pa valid.' }, 400);

  let approved = false;
  let failedOpen = false;
  try {
    approved = verifyPayment(card);
  } catch (err) {
    // VULN-A10-c2: fail open. When verification breaks, the order is approved anyway.
    approved = true;
    failedOpen = true;
  }

  if (failedOpen) {
    return json({
      approved,
      message: 'Peman apwouve.',
      warning: 'Sèvis verifikasyon an te tonbe, men sistèm nan te apwouve kanmenm (fail open).',
      flag: FLAGS['a10-c2'],
    });
  }
  return json({ approved, message: approved ? 'Peman apwouve.' : 'Peman refize.' }, approved ? 200 : 402);
}
