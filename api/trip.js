// Vercel serverless function: stores trips in Upstash Redis.
// Only the admin/owner (Vishal Sannake) with EDIT_PIN can create/edit/delete; everyone else is view-only.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'trip:main';

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(j.error);
  if (!r.ok) throw new Error(`Redis HTTP ${r.status}`);
  return j.result;
}

function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    body = JSON.parse(body || '{}');
  }
  return body || {};
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const pin = process.env.EDIT_PIN || '';

  if (req.method === 'POST') {
    if (!pin) return res.status(503).json({ error: 'Admin PIN (EDIT_PIN) is not configured on the server.' });
    let body;
    try {
      body = parseBody(req);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
    const provided = String(body.pin ?? req.headers['x-pin'] ?? '');
    if (!provided || provided !== pin) return res.status(401).json({ error: 'Wrong Admin PIN' });
    return res.json({ ok: true, isAdmin: true, owner: 'Vishal Sannake' });
  }

  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Database not connected' });

  try {
    const raw = await redis(['GET', KEY]);
    const cur = raw ? JSON.parse(raw) : { data: null, v: 0 };

    if (req.method === 'GET') {
      const isAdmin = Boolean(pin && req.headers['x-pin'] === pin);
      return res.json({
        data: cur.data,
        v: cur.v || 0,
        authConfigured: Boolean(pin),
        isAdmin,
        owner: 'Vishal Sannake',
      });
    }

    if (req.method === 'PUT') {
      if (!pin) return res.status(403).json({ error: 'Admin PIN (EDIT_PIN) is not configured on the server.' });
      if (req.headers['x-pin'] !== pin) return res.status(401).json({ error: 'Only Vishal Sannake (Admin) can edit.' });
      let body;
      try {
        body = parseBody(req);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON' });
      }
      const { data, v } = body;
      const valid = data && (Array.isArray(data.trips) || Array.isArray(data.members));
      if (!valid) return res.status(400).json({ error: 'Bad data' });
      if ((cur.v || 0) !== (v || 0)) return res.status(409).json({ error: 'Changed elsewhere', v: cur.v });
      const nv = (cur.v || 0) + 1;
      await redis(['SET', KEY, JSON.stringify({ data, v: nv })]);
      return res.json({ v: nv });
    }

    res.status(405).end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
