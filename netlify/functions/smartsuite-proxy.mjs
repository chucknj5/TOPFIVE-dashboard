// netlify/functions/smartsuite-proxy.mjs
//
// Server-side proxy to SmartSuite. The SmartSuite key lives ONLY in Netlify's
// environment variables (SMARTSUITE_TOKEN). It is never sent to the browser.
// Requests must carry the site password (SITE_PASSWORD); the browser adds it
// automatically after the login prompt.

import { createHash, timingSafeEqual } from 'node:crypto';

const SMARTSUITE_API = 'https://app.smartsuite.com/api/v1';
const ACCOUNT_ID = 'sz7b6s9h';

// Only these SmartSuite tables can be read through this site.
const ALLOWED_TABLES = new Set([
  '6581ed897269b99fedeeec74',
  '6581ee1301a2c2a21aaf079b',
  '6581f43c43df46072a8b4aee',
  '658d861efdcf71de2c799726',
  '65a6a9106d8f8910fdeae362',
  '66aa91cd84f5265618abba1f',
  '672e27968369491489ab5250',
  '67af57d4ced6c51e9b7cf271',
  '685d5c774b0a5e5de39f2103',
  '68a799e08ebac27b4cac2875',
  '68f1372d42e4060cc2589b82',
  '6915fd11d70c4ec411791bda',
  '69207a77f8dc1cc2d92673d4',
  '697a0d1ad3d812db44ebaa53',
  '697a0d8d373740929bd53200',
  '69ef6c60338ec1451030f3b5'
]);

const json = (status, obj) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

const digest = s => createHash('sha256').update(s).digest();

function passwordOk(req, expected) {
  const m = /^Basic\s+(.+)$/i.exec(req.headers.get('authorization') || '');
  if (!m) return false;
  const decoded = Buffer.from(m[1], 'base64').toString('utf8');
  const given = decoded.slice(decoded.indexOf(':') + 1);
  return timingSafeEqual(digest(given), digest(expected));
}

export default async function handler(req) {
  const password = process.env.SITE_PASSWORD;
  const token = process.env.SMARTSUITE_TOKEN;
  if (!password || !token) {
    return json(503, { error: 'Setup needed: add SITE_PASSWORD and SMARTSUITE_TOKEN in Netlify, then redeploy.' });
  }
  if (!passwordOk(req, password)) return json(401, { error: 'Login required. Reload the page.' });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  let payload;
  try { payload = await req.json(); } catch { payload = null; }
  if (!payload || typeof payload !== 'object') return json(400, { error: 'Invalid JSON body' });

  const { tableId, body } = payload;
  if (!ALLOWED_TABLES.has(tableId)) {
    return json(403, { error: `Table ${String(tableId).slice(0, 40)} is not on this site's allowed list (netlify/functions/smartsuite-proxy.mjs).` });
  }
  const offset = Math.max(0, parseInt(payload.offset, 10) || 0);
  const limit = Math.min(1000, Math.max(1, parseInt(payload.limit, 10) || 1000));

  try {
    const res = await fetch(`${SMARTSUITE_API}/applications/${tableId}/records/list/?offset=${offset}&limit=${limit}`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`,
        'ACCOUNT-ID': ACCOUNT_ID,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body || { sort: [], filter: {}, hydrated: true })
    });
    // A rejected key must not look like a wrong site password to the browser.
    if (res.status === 401 || res.status === 403) {
      return json(502, { error: `SmartSuite rejected the key (${res.status}). Check SMARTSUITE_TOKEN in Netlify.` });
    }
    return new Response(res.body, {
      status: res.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  } catch (e) {
    return json(502, { error: 'Could not reach SmartSuite.' });
  }
}
