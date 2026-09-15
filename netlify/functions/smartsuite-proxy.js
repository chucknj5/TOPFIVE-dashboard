// netlify/functions/smartsuite-proxy.js
//
// This runs server-side on Netlify's infrastructure, not in the browser,
// so it isn't subject to CORS. All the dashboards on this site call this
// one shared function instead of calling https://app.smartsuite.com directly.

const SMARTSUITE_API = 'https://app.smartsuite.com/api/v1';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders(), body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders(),
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch (e) {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({ error: 'Invalid JSON body' })
    };
  }

  const { tableId, token, accountId, body, offset, limit } = payload;

  if (!tableId || !token || !accountId) {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({ error: 'Missing tableId, token, or accountId' })
    };
  }

  const url = `${SMARTSUITE_API}/applications/${tableId}/records/list/?offset=${offset || 0}&limit=${limit || 1000}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`,
        'ACCOUNT-ID': accountId,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body || { sort: [], filter: {}, hydrated: true })
    });

    const text = await res.text();

    return {
      statusCode: res.status,
      headers: corsHeaders(),
      body: text
    };
  } catch (e) {
    return {
      statusCode: 502,
      headers: corsHeaders(),
      body: JSON.stringify({ error: `Proxy fetch failed: ${e.message}` })
    };
  }
};
