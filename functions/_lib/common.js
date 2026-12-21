// Shared helpers for all Labo Ghosty Pages Functions.
// Workers runtime only: no Node APIs. Everything here is stateless.

// All flags live ONLY on the server. They are returned by a function when the
// exploit condition of a challenge is met (except A02-c2 and A04-c2, where the
// flag sits inside an exposed file / a Base64 token by design).
export const FLAGS = {
  'a01-c1': 'GHOSTY{a01-c1-7f3a}',
  'a01-c2': 'GHOSTY{a01-c2-b94e}',
  'a01-c3': 'GHOSTY{a01-c3-2d81}',
  'a02-c1': 'GHOSTY{a02-c1-5c06}',
  'a02-c2': 'GHOSTY{a02-c2-e47b}',
  'a02-c3': 'GHOSTY{a02-c3-19af}',
  'a03-c1': 'GHOSTY{a03-c1-6b2d}',
  'a03-c2': 'GHOSTY{a03-c2-d3f0}',
  'a03-c3': 'GHOSTY{a03-c3-84c5}',
  'a04-c1': 'GHOSTY{a04-c1-3e9a}',
  'a04-c2': 'GHOSTY{a04-c2-c71d}',
  'a04-c3': 'GHOSTY{a04-c3-0b58}',
  'a05-c1': 'GHOSTY{a05-c1-f26e}',
  'a05-c2': 'GHOSTY{a05-c2-4a9c}',
  'a05-c3': 'GHOSTY{a05-c3-91d7}',
  'a06-c1': 'GHOSTY{a06-c1-8e13}',
  'a06-c2': 'GHOSTY{a06-c2-ac5f}',
  'a06-c3': 'GHOSTY{a06-c3-37b6}',
  'a07-c1': 'GHOSTY{a07-c1-d84a}',
  'a07-c2': 'GHOSTY{a07-c2-1fe9}',
  'a07-c3': 'GHOSTY{a07-c3-62c0}',
  'a08-c1': 'GHOSTY{a08-c1-b5a3}',
  'a08-c2': 'GHOSTY{a08-c2-7d1e}',
  'a08-c3': 'GHOSTY{a08-c3-29f4}',
  'a09-c1': 'GHOSTY{a09-c1-e0b7}',
  'a09-c2': 'GHOSTY{a09-c2-53ca}',
  'a09-c3': 'GHOSTY{a09-c3-c86d}',
  'a09-c4': 'GHOSTY{a09-c4-4f12}',
  'a10-c1': 'GHOSTY{a10-c1-9a6b}',
  'a10-c2': 'GHOSTY{a10-c2-0de5}',
  'a10-c3': 'GHOSTY{a10-c3-a3f8}',
};

// Hard-coded fallback so the lab works without any configuration.
const FALLBACK_SECRET = 'FAKE-LAB-SECRET-lab-only-change-me';

export function getSecret(env) {
  return (env && env.LAB_SECRET) || FALLBACK_SECRET;
}

// JSON response. `headers` values may be strings or arrays (for Set-Cookie).
export function json(data, status = 200, headers = {}) {
  const h = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
  });
  for (const [key, value] of Object.entries(headers)) {
    if (Array.isArray(value)) value.forEach((v) => h.append(key, v));
    else h.set(key, value);
  }
  return new Response(JSON.stringify(data, null, 2), { status, headers: h });
}

// Reads a small JSON body. Returns {} on any problem (never throws).
export async function readBody(request) {
  try {
    const text = await request.text();
    if (text.length > 6000) return {};
    const data = JSON.parse(text);
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function getCookies(request) {
  const out = {};
  const raw = request.headers.get('Cookie') || '';
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  });
  return out;
}

// Builds a Set-Cookie header value.
export function makeCookie(name, value, opts = {}) {
  let c = `${name}=${value}`;
  c += `; Path=${opts.path || '/'}`;
  if (opts.maxAge !== undefined) c += `; Max-Age=${opts.maxAge}`;
  if (opts.httpOnly) c += '; HttpOnly';
  if (opts.sameSite) c += `; SameSite=${opts.sameSite}`;
  if (opts.secure) c += '; Secure';
  return c;
}

export function toB64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function fromB64(str) {
  try {
    const bin = atob(str);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

// True when `list` contains exactly the same strings as `expected` (any order).
export function sameSet(list, expected) {
  if (!Array.isArray(list)) return false;
  const a = [...new Set(list.map(String))].sort();
  const b = [...new Set(expected)].sort();
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function methodNotAllowed() {
  return json({ error: 'Metòd sa a pa pèmèt.' }, 405);
}
