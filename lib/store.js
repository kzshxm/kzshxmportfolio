// Shared helpers for the site's serverless functions. No dependencies.
// Storage: Upstash Redis over its REST API. Add the "Upstash for Redis"
// integration in Vercel (Storage tab); it sets KV_REST_API_URL and
// KV_REST_API_TOKEN. UPSTASH_REDIS_REST_URL / _TOKEN also work.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

export const storeReady = () => Boolean(URL_ && TOKEN);

export async function redis(...cmds) {
  // Runs one or more commands in a pipeline and returns their results.
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('store ' + r.status);
  const out = await r.json();
  return out.map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);

export function clientIp(req) {
  const f = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return f || req.socket?.remoteAddress || 'unknown';
}

// Allows `limit` actions per `windowSec` per IP for a given bucket.
export async function allow(bucket, req, limit, windowSec) {
  const key = `rl:${bucket}:${clientIp(req)}`;
  const [n] = await redis(['INCR', key], ['EXPIRE', key, String(windowSec), 'NX']);
  return n <= limit;
}

export function isAdmin(req) {
  const want = process.env.ADMIN_TOKEN || '';
  const got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!want || want.length < 12 || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
