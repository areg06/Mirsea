import { createHash, timingSafeEqual } from 'node:crypto';
import { RequestError } from './store.mjs';
import { jsonObject, readBody } from './input.mjs';

const hash = value => createHash('sha256').update(value).digest();
const key = process.env.MIRSEA_WORKSHOP_KEY || '';
const secret = /^[!-~]{32,256}$/.test(key) ? hash(key) : null;
export const workshopEnabled = Boolean(secret);

export function protectWorkshopResponse(res) {
  res.setHeader('cache-control', 'private, no-store');
  res.setHeader('x-robots-tag', 'noindex, nofollow, noarchive');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('cross-origin-resource-policy', 'same-origin');
  res.setHeader('content-security-policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
}

function integerParam(params, name, fallback, min, max) {
  const values = params.getAll(name);
  if (!values.length) return fallback;
  const value = Number(values[0]);
  if (values.length !== 1 || !/^\d+$/.test(values[0]) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new RequestError(400, 'Invalid ' + name + '.');
  }
  return value;
}

function requireMethod(req, res, method) {
  if (req.method !== method) {
    res.setHeader('allow', method);
    throw new RequestError(405, 'Use ' + method + '.');
  }
}

function detail(store, reference) {
  const row = store.getInquiry(reference);
  return {
    reference: row.reference, status: row.status, createdAt: row.created_at, details: row.details,
    photoType: row.photo_type, quoteAmount: row.quote_amount, quoteCurrency: row.quote_currency, carrierUrl: row.carrier_url,
    history: store.history(reference), nextStatuses: store.nextStatuses(row.status)
  };
}

async function readAction(req, keys) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw new RequestError(415, 'Use JSON.');
  const body = jsonObject(await readBody(req, 8192));
  if (Object.keys(body).some(key => !keys.includes(key) || typeof body[key] !== 'string')) {
    throw new RequestError(400, 'Invalid action fields.');
  }
  return body;
}

export async function serveWorkshop(req, res, url, {store, publicOrigin, rateLimit, json}) {
  rateLimit(req, 'workshop', 180);
  if (!secret) throw new RequestError(503, 'The private workshop desk is disabled.');
  const origin = req.headers.origin;
  const fetchSite = req.headers['sec-fetch-site'];
  const expectedOrigin = publicOrigin || (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host;
  if ((fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') || (origin && origin !== expectedOrigin)) {
    throw new RequestError(403, 'Open the private desk on the studio site.');
  }
  const bearer = /^Bearer ([!-~]{32,256})$/i.exec(req.headers.authorization ?? '');
  if (!bearer || !timingSafeEqual(secret, hash(bearer[1]))) {
    rateLimit(req, 'workshop-login', 15);
    res.setHeader('www-authenticate', 'Bearer realm="Mirsea workshop"');
    throw new RequestError(401, 'Enter a valid workshop access key.');
  }
  if (url.pathname === '/api/workshop/inquiries') {
    requireMethod(req, res, 'GET');
    const limit = integerParam(url.searchParams, 'limit', 30, 1, 100);
    const offset = integerParam(url.searchParams, 'offset', 0, 0, 2147483647);
    const rows = store.listInquiries(limit + 1, offset);
    return json(res, 200, {
      items: rows.slice(0, limit).map(row => ({
        reference: row.reference, status: row.status, createdAt: row.created_at, notification: row.telegram
      })),
      hasMore: rows.length > limit
    });
  }
  const match = /^\/api\/workshop\/inquiries\/(M-[A-F0-9]{16})(?:\/(photo|quote|status|tracking))?$/.exec(url.pathname);
  if (!match) throw new RequestError(404, 'Workshop record not found.');
  const [, reference, action] = match;
  requireMethod(req, res, !action || action === 'photo' ? 'GET' : 'POST');
  if (!action) return json(res, 200, detail(store, reference));
  if (action === 'photo') {
    const row = store.getPhoto(reference);
    res.writeHead(200, { 'content-type': row.photo_type, 'content-length': row.photo.byteLength });
    return res.end(row.photo);
  }
  if (action === 'tracking') {
    await readAction(req, []);
    return json(res, 200, { trackingCode: store.recoverTrackingCode(reference) });
  }
  if (action === 'quote') {
    const { amount, currency } = await readAction(req, ['amount', 'currency']);
    store.advance(reference, 'quoted', { amount, currency });
  } else {
    const { status, carrierUrl } = await readAction(req, ['status', 'carrierUrl']);
    if (!status || status === 'quoted') throw new RequestError(400, 'Select a milestone. Use the quote action for a quote.');
    store.advance(reference, status, { carrierUrl });
  }
  return json(res, 200, detail(store, reference));
}
