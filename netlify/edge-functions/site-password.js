// netlify/edge-functions/site-password.js
// Asks for the site password before any page loads. Any username works.
// The password is SITE_PASSWORD in Netlify's environment variables.

const enc = new TextEncoder();
const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function same(a, b) {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function givenPassword(req) {
  const m = /^Basic\s+(.+)$/i.exec(req.headers.get('authorization') || '');
  if (!m) return null;
  try {
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)));
    return decoded.slice(decoded.indexOf(':') + 1);
  } catch { return null; }
}

export default async (req, context) => {
  const expected = Netlify.env.get('SITE_PASSWORD');
  if (!expected) return new Response('Setup needed: add SITE_PASSWORD in Netlify, then redeploy.', { status: 503 });
  const given = givenPassword(req);
  if (given !== null && await same(given, expected)) return context.next();
  return new Response('Password required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Lyneer SSG", charset="UTF-8"', 'Cache-Control': 'no-store' }
  });
};

export const config = { path: '/*' };
