// Owner-only. Authorization: Bearer <ADMIN_TOKEN>
// GET    /api/admin              — intake requests, board posts and funnel counters
// DELETE /api/admin?board=<id>   — remove a board post
// DELETE /api/admin?intake=<id>  — remove an intake request
import { storeReady, redis, send, isAdmin } from '../lib/store.js';
import { EVENTS } from './event.js';

const FUNNEL = [...EVENTS, 'inquiry_submit'];
const pairs = (a) => { const o = {}; for (let i = 0; i + 1 < (a || []).length; i += 2) o[a[i]] = Number(a[i + 1]); return o; };

const parse = (arr) => (arr || []).map((s) => { try { return { raw: s, ...JSON.parse(s) }; } catch { return null; } }).filter(Boolean);

export default async function handler(req, res) {
  if (!isAdmin(req)) return send(res, 401, { error: 'Not authorized.' });
  if (!storeReady()) return send(res, 503, { error: 'Storage is not set up yet.' });
  try {
    if (req.method === 'GET') {
      const out = await redis(['LRANGE', 'intake', '0', '499'], ['LRANGE', 'board', '0', '499'],
        ...FUNNEL.map((e) => ['HGETALL', `stats:${e}`]), ...FUNNEL.map((e) => ['HGETALL', `src:${e}`]));
      const [intake, board] = out;
      const stats = {};
      FUNNEL.forEach((e, i) => { stats[e] = { by: pairs(out[2 + i]), src: pairs(out[2 + FUNNEL.length + i]) }; });
      const strip = (x) => { const { raw, ...rest } = x; return rest; };
      return send(res, 200, { intake: parse(intake).map(strip), board: parse(board).map(strip), stats });
    }
    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://x');
      const list = url.searchParams.get('board') ? 'board' : url.searchParams.get('intake') ? 'intake' : null;
      const id = url.searchParams.get(list || '');
      if (!list || !id) return send(res, 400, { error: 'Say which item to delete.' });
      const [items] = await redis(['LRANGE', list, '0', '999']);
      const hit = parse(items).find((x) => x.id === id);
      if (!hit) return send(res, 404, { error: 'Not found.' });
      await redis(['LREM', list, '1', hit.raw]);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: 'Use GET or DELETE.' });
  } catch (e) {
    return send(res, 500, { error: 'Admin request failed.' });
  }
}
