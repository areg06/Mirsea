import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { publicRoot, dataDirectory } from './paths.mjs';
import { openStore, RequestError } from './store.mjs';
import { readInquiry, readBody, jsonObject } from './input.mjs';
import { processNextNotification } from './telegram.mjs';
import { publicOrigin, serveSharePage } from './share.mjs';
import { loadCatalogPreview, renderCatalogPreview } from './catalog-preview.mjs';
import { normalizeLanguage } from './public/locales.js';
import { protectWorkshopResponse, serveWorkshop, workshopEnabled } from './workshop.mjs';

process.umask(0o077);
const store = openStore(dataDirectory);
const media = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.avif': 'image/avif'
};
const unknown = () => new RequestError(404, 'Page not found.');
let catalogSnapshot;

async function serveCatalog(req, res, url) {
  // A service may start before partner data is published. Retry on later
  // requests until the first complete snapshot can be cached.
  catalogSnapshot ??= loadCatalogPreview(resolve(publicRoot, 'catalog-data')).catch(() => []);
  const [catalogData, template] = await Promise.all([
    catalogSnapshot, readFile(resolve(publicRoot, 'catalog.html'), 'utf8')
  ]);
  if (!catalogData.length) catalogSnapshot = undefined;
  const language = normalizeLanguage(url.searchParams.get('lang'));
  const canonical = '/catalog.html' + (language === 'en' ? '' : '?lang=' + language);
  const html = renderCatalogPreview(template, {
    catalogData, language, params: url.searchParams, siteUrl: publicOrigin ? publicOrigin + canonical : undefined, assetOrigin: publicOrigin
  });
  res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'content-language': language,
    'content-length': Buffer.byteLength(html), 'cache-control': 'no-cache'});
  res.end(req.method === 'HEAD' ? undefined : html);
}
const counters = new Map();
const limitWindow = 60 * 1000;
const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, count] of counters) if (count.until <= now) counters.delete(key);
}, limitWindow).unref();
function rateLimit(req, path, maximum) {
  const key = req.socket.remoteAddress + path;
  const now = Date.now();
  let state = counters.get(key);
  if (!state || state.until <= now) {
    if (counters.size >= 20000 && !state) throw new RequestError(429, 'Please try again in a minute.');
    state = { count: 0, until: now + limitWindow };
    counters.set(key, state);
  }
  if (++state.count > maximum) throw new RequestError(429, 'Please try again in a minute.');
}

function json(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function serveFile(req, res, pathname) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { throw unknown(); }
  if (path.includes('\\') || path.includes('\0') || path.split('/').some(part => part.startsWith('.'))) throw unknown();
  const local = resolve(publicRoot, '.' + (path.endsWith('/') ? path + 'index.html' : path));
  if (!local.startsWith(publicRoot + sep)) throw unknown();
  let actual, info;
  try {
    actual = await realpath(local);
    if (!actual.startsWith(publicRoot + sep)) throw unknown();
    info = await stat(actual);
  } catch { throw unknown(); }
  const type = media[extname(actual).toLowerCase()];
  if (!info.isFile() || !type) throw unknown();
  res.writeHead(200, { 'content-type': type, 'content-length': info.size, 'cache-control': res.getHeader('cache-control') || 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(actual);
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

const telegram = { token: process.env.TELEGRAM_BOT_TOKEN, chatId: process.env.TELEGRAM_CHAT_ID, workshopEnabled, publicOrigin };
let delivering;
let closing = false;
function sendPending() {
  if (delivering || closing || !telegram.token || !telegram.chatId) return;
  delivering = (async () => {
    while (!closing && await processNextNotification(store, telegram)) { /* drain due deliveries */ }
  })().catch(() => console.error('Notification queue could not be processed.'))
    .finally(() => { delivering = null; });
}
const deliveryTimer = setInterval(sendPending, 10000).unref();

let receiving = 0;
const server = createServer({requestTimeout: 30000, headersTimeout: 15000}, async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  try {
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) throw unknown();
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;
    const adminPage = pathname === '/admin/' || pathname === '/admin/index.html';
    if (adminPage || pathname === '/admin' || pathname === '/workshop' || pathname.startsWith('/workshop/') || pathname.startsWith('/api/workshop/')) {
      protectWorkshopResponse(res);
      if (pathname.startsWith('/api/workshop/')) {
        return await serveWorkshop(req, res, url, {
          store, publicOrigin, rateLimit, json, sendPending,
          telegramConfigured: Boolean(telegram.token && telegram.chatId)
        });
      }
      if (pathname === '/workshop' || pathname === '/admin') {
        res.writeHead(308, {location: pathname + '/'});
        return res.end();
      }
    }
    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.setHeader('allow', 'GET, HEAD');
        throw new RequestError(405, 'Use GET or HEAD.');
      }
      if (pathname === '/' || pathname === '/index.html' || pathname === '/piece.html' || pathname === '/guide.html') return serveSharePage(req, res, url);
      if (pathname === '/catalog.html') return await serveCatalog(req, res, url);
      return await serveFile(req, res, adminPage ? '/workshop/index.html' : pathname);
    }
    if (!['/api/inquiries', '/api/track'].includes(pathname)) throw unknown();
    if (req.method !== 'POST') {
      res.setHeader('allow', 'POST');
      throw new RequestError(405, 'Use POST.');
    }
    if (req.headers['sec-fetch-site'] === 'cross-site') throw new RequestError(403, 'Submit from the storefront.');
    rateLimit(req, pathname, pathname === '/api/track' ? 90 : 15);
    if (pathname === '/api/track') {
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw new RequestError(415, 'Use JSON.');
      const { code } = jsonObject(await readBody(req, 1024));
      if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(code)) throw new RequestError(404, 'Tracking code not found.');
      return json(res, 200, store.track(code));
    }
    const key = req.headers['idempotency-key'];
    if (typeof key !== 'string' || !/^[a-z\d][a-z\d_-]{15,127}$/i.test(key)) throw new RequestError(400, 'Supply a unique submission key.');
    if (receiving >= 3) throw new RequestError(503, 'The workshop is receiving other requests. Please retry shortly.');
    receiving++;
    try {
      const { details, photo } = await readInquiry(req);
      const { created, receipt } = store.receive(key, details, photo);
      json(res, created ? 201 : 200, receipt);
      sendPending();
    } finally { receiving--; }
  } catch (err) {
    if (res.headersSent || res.destroyed) return;
    if (err.status === 429 || err.status === 503) res.setHeader('retry-after', '60');
    if (!(err instanceof RequestError)) console.error('Request failed:', err.name);
    json(res, err instanceof RequestError ? err.status : 500,
      {error: err instanceof RequestError ? err.message : 'The request could not be completed.'});
  }
});

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
server.listen(port, host, () => {
  console.log('Listening on http://' + host + ':' + server.address().port);
  sendPending();
});
function close() {
  if (closing) return;
  closing = true;
  clearInterval(cleanup);
  clearInterval(deliveryTimer);
  server.close(async () => {
    await delivering;
    store.close();
  });
}
process.once('SIGTERM', close);
process.once('SIGINT', close);
