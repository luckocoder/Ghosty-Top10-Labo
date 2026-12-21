// Fake data for module A01. Every value is invented.
import { FLAGS, fromB64, getCookies } from './common.js';

export const A01_USERS = {
  1: { id: 1, name: 'admin', email: 'admin@ghosty.test', role: 'admin', password: 'FAKE-admin-pass-lab-only', notes: 'Kont administratè lab la (fo).' },
  105: { id: 105, name: 'demo', email: 'demo@ghosty.test', role: 'user', password: 'demo123', notes: 'Kont demo pou aprantisaj.' },
  106: { id: 106, name: 'marie', email: 'marie@ghosty.test', role: 'user', password: 'FAKE-marie-pass-lab-only', notes: FLAGS['a01-c2'] },
};

// VULN-A01-c1: the session cookie is just base64 of the user id, with no signature.
export function readSession(request) {
  const raw = getCookies(request).ghosty_a01;
  if (!raw) return null;
  const decoded = fromB64(decodeURIComponent(raw));
  if (decoded === null) return null;
  return { id: decoded };
}
