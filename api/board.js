// GET  /api/board  — latest posts (public)
// POST /api/board  — add a post {name, text}
import { storeReady, redis, send, readBody, clean, allow, newId } from '../lib/store.js';

const MAX_SHOW = 60;

export default async function handler(req, res) {
  if (!storeReady()) return send(res, 503, { error: 'The board is not set up yet.' });
  try {
    if (req.method === 'GET') {
      const [raw] = await redis(['LRANGE', 'board', '0', String(MAX_SHOW - 1)]);
      const posts = (raw || []).map((s) => { try { return JSON.parse(s); } catch { return null; } })
        .filter((p) => p && !p.hidden)
        .map(({ id, name, text, at }) => ({ id, name, text, at }));
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, { posts });
    }
    if (req.method === 'POST') {
      const b = await readBody(req);
      if (clean(b.website, 200)) return send(res, 200, { ok: true }); // honeypot
      const text = clean(b.text, 600), name = clean(b.name, 60) || 'Guest';
      if (text.length < 2) return send(res, 400, { error: 'Write a message first.' });
      if ((text.match(/https?:\/\//gi) || []).length > 1) return send(res, 400, { error: 'Please keep it to one link.' });
      if (!(await allow('board', req, 5, 600))) return send(res, 429, { error: 'You’re posting quickly. Try again in a few minutes.' });
      const post = { id: newId(), name, text, at: Date.now() };
      await redis(['LPUSH', 'board', JSON.stringify(post)], ['LTRIM', 'board', '0', '499']);
      return send(res, 200, { ok: true, post });
    }
    return send(res, 405, { error: 'Use GET or POST.' });
  } catch (e) {
    return send(res, 500, { error: 'The board is unavailable right now.' });
  }
}
