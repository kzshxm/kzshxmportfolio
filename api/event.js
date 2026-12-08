// POST /api/event  — first-party, cookie-free counters for the conversion funnel.
// Body: { e: <event>, k: <what>, src: <where the visit came from> }. Stored as Redis hashes:
// stats:<event> counts by item (k); src:<event> counts by traffic source.
import { storeReady, redis, send, readBody, clean, allow } from '../lib/store.js';

export const EVENTS = ['visit', 'case_view', 'inquiry_start', 'resume_open', 'demo_open', 'film_play', 'tour_play'];
const slug = (v, max) => clean(v, max).toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'all';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  if (!storeReady()) return send(res, 202, { ok: false });
  const b = await readBody(req);
  const e = clean(b.e, 30);
  if (!EVENTS.includes(e)) return send(res, 400, { error: 'Unknown event.' });
  try {
    if (!(await allow('ev', req, 200, 3600))) return send(res, 202, { ok: false });
    await redis(['HINCRBY', `stats:${e}`, slug(b.k, 40), '1'], ['HINCRBY', `src:${e}`, slug(b.src, 60), '1']);
    return send(res, 200, { ok: true });
  } catch {
    return send(res, 202, { ok: false });
  }
}
