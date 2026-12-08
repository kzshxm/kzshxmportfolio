// POST /api/intake  — stores a project or hiring request and (optionally) emails it.
import { storeReady, redis, send, readBody, clean, allow, newId } from '../lib/store.js';

export const NEEDS = ['Hiring for a role', 'Operations tool or software', 'Product or web build', 'Event or lead campaign', 'Sports campaign', 'Brand or creative direction', 'Short film or sound', 'Field media or 3D gallery', 'Speaking or partnership', 'Something else'];
const NOTIFY_TO = process.env.NOTIFY_EMAIL || 'kzshxm@gmail.com';

async function notify(r) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const text = [
    `Name: ${r.name}`, `Email: ${r.email}`, `Organization: ${r.org || '-'}`, `Need: ${r.need}`,
    `About: ${r.source || 'contact form'}`, `Arrived from: ${r.ref || 'direct'}`,
    `Timeline: ${r.timeline || 'Not sure yet'}`, `Budget: ${r.budget || 'Prefer to discuss'}`, '', r.details,
  ].join('\n');
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.NOTIFY_FROM || 'KZSHXM site <onboarding@resend.dev>',
      to: [NOTIFY_TO],
      reply_to: r.email,
      subject: `New request: ${r.need}${r.source && r.source !== 'contact' ? ' (from ' + r.source + ')' : ''}${r.org ? ' · ' + r.org : ''}`,
      text,
    }),
  });
  return resp.ok;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  if (!storeReady()) return send(res, 503, { error: 'Storage is not set up yet.' });
  const b = await readBody(req);
  if (clean(b.website, 200)) return send(res, 200, { ok: true }); // honeypot: quietly drop bots
  const r = {
    id: newId(), at: Date.now(),
    name: clean(b.name, 80), email: clean(b.email, 120), org: clean(b.org, 100),
    need: clean(b.need, 60), timeline: clean(b.timeline, 60), budget: clean(b.budget, 60), details: clean(b.details, 2000),
    source: clean(b.source, 40).replace(/[^a-z0-9-]/gi, '') || 'contact', ref: clean(b.ref, 80),
  };
  if (!r.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) || !NEEDS.includes(r.need) || r.details.length < 10) {
    return send(res, 400, { error: 'Please add your name, a valid email and a short brief.' });
  }
  try {
    if (!(await allow('intake', req, 4, 3600))) return send(res, 429, { error: 'Too many requests from here. Try again later or email directly.' });
    await redis(['LPUSH', 'intake', JSON.stringify(r)], ['LTRIM', 'intake', '0', '999'],
      ['HINCRBY', 'stats:inquiry_submit', r.source, '1'], ['HINCRBY', 'src:inquiry_submit', r.ref || 'direct', '1']);
    let emailed = false;
    try { emailed = await notify(r); } catch {}
    return send(res, 200, { ok: true, emailed });
  } catch (e) {
    return send(res, 500, { error: 'The request could not be saved.' });
  }
}
