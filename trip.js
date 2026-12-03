// Vercel serverless function: stores the whole trip as one JSON value in Upstash Redis.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'trip:main';

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Database not connected' });
  try {
    const raw = await redis(['GET', KEY]);
    const cur = raw ? JSON.parse(raw) : { data: null, v: 0 };
    if (req.method === 'GET') return res.json({ data: cur.data, v: cur.v || 0 });
    if (req.method === 'PUT') {
      const pin = process.env.EDIT_PIN;
      if (pin && req.headers['x-pin'] !== pin) return res.status(401).json({ error: 'Wrong PIN' });
      const { data, v } = req.body || {};
      if (!data || !Array.isArray(data.members)) return res.status(400).json({ error: 'Bad data' });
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
