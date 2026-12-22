// Relay for the ring picker: receives her picks from the page and opens a
// GitHub issue on Matt's repo, so she doesn't need a GitHub account.
// The GitHub token lives only in Cloudflare as a secret (GITHUB_TOKEN).

const MAX_TITLE = 200;
const MAX_BODY = 12000;

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env);
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, cors);
    if (!allowed.includes(origin)) return json({ error: 'Origin not allowed' }, 403, cors);

    if (env.LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return json({ error: 'Too many requests, try again in a minute' }, 429, cors);
    }

    let data;
    try { data = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400, cors); }

    // Honeypot field: real visitors never fill it in.
    if (data.website) return json({ ok: true }, 200, cors);

    const title = String(data.title || '').trim().slice(0, MAX_TITLE);
    const body = String(data.body || '').trim().slice(0, MAX_BODY);
    if (!title || !body) return json({ error: 'Missing title or body' }, 400, cors);

    const gh = await fetch(`https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/issues`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'ring-picker-relay',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title: title.startsWith('💍') ? title : '💍 ' + title, body })
    });

    if (!gh.ok) {
      console.log('GitHub error', gh.status, await gh.text());
      return json({ error: 'Could not create the issue' }, 502, cors);
    }
    const issue = await gh.json();
    return json({ ok: true, number: issue.number }, 201, cors);
  }
};
