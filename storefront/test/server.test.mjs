import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { openStore } from '../store.mjs';
import { processNextNotification } from '../telegram.mjs';

const command = promisify(execFile);
const appDir = fileURLToPath(new URL('../', import.meta.url));
const publicDir = join(appDir, 'public');
// A 1×1 PNG with a synthetic private note in a metadata chunk.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAInRFWHREZXNjcmlwdGlvbgBzeW50aGV0aWMtcHJpdmF0ZS1ub3RlVQnDKwAAAAxJREFUeJxjkJBVBwAArQBdzKAu+AAAAABJRU5ErkJggg==', 'base64');
const inquiry = {
  name: 'Test Shopper',
  description: 'Two engraved bands for a September ceremony.',
  replyChannel: 'email',
  contact: 'customer@example.test',
  engraving: 'Սեր'
};

async function launch(env) {
  const child = spawn(process.execPath, [join(appDir, 'server.mjs')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let diagnostics = '';
  child.stderr.on('data', data => { diagnostics += data.toString(); });
  const lines = createInterface({ input: child.stdout });
  const closed = once(child, 'close');
  const timer = setTimeout(() => child.kill('SIGTERM'), 10_000);
  try {
    for await (const line of lines) {
      const address = /^Listening on (http:\/\/127\.0\.0\.1:\d+)\/?$/.exec(line);
      if (address) return { origin: address[1], stop: async () => { child.kill('SIGTERM'); await closed; } };
    }
    throw new Error('Storefront did not start: ' + diagnostics);
  } finally {
    clearTimeout(timer);
    lines.close();
  }
}

async function workshop(t, settings = {}) {
  const dataDir = await mkdtemp(join(tmpdir(), 'mirsea-test-'));
  const env = { PATH: process.env.PATH, PORT: '0', HOST: '127.0.0.1', MIRSEA_DATA_DIR: dataDir, ...settings };
  let server;
  t.after(async () => {
    await server?.stop();
    await rm(dataDir, { recursive: true, force: true });
  });
  server = await launch(env);
  return {
    dataDir,
    async restart() { await server.stop(); server = await launch(env); },
    request(path, options) { return fetch(server.origin + path, options); },
    operator(...args) { return command(process.execPath, [join(appDir, 'operator.mjs'), ...args], { env }); }
  };
}

function submit(app, body = inquiry, key = randomUUID()) {
  const headers = { 'Idempotency-Key': key };
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  return app.request('/api/inquiries', { method: 'POST', headers, body });
}

function track(app, code) {
  return app.request('/api/track', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code })
  });
}

function attach(contents, type, filename) {
  const form = new FormData();
  for (const [name, value] of Object.entries(inquiry)) form.append(name, value);
  form.append('reference', new Blob([contents], { type }), filename);
  return form;
}

test('a concurrent submission and a retry after restart recover the same inquiry', async t => {
  const app = await workshop(t);
  const key = randomUUID();
  const responses = await Promise.all([submit(app, inquiry, key), submit(app, inquiry, key)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 201]);
  const [first, second] = await Promise.all(responses.map(response => response.json()));
  assert.deepEqual(first, second);
  assert.ok(first.reference);
  assert.ok(first.trackingCode);
  assert.notEqual(first.reference, first.trackingCode);
  assert.equal(first.status, 'received');
  const otherContent = await submit(app, { ...inquiry, description: 'Different request' }, key);
  assert.equal(otherContent.status, 409);
  await app.restart();
  const replay = await submit(app, inquiry, key);
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), first);
  const lookup = await track(app, first.trackingCode);
  assert.equal(lookup.status, 200);
  assert.equal((await lookup.json()).reference, first.reference);
});

test('a failed Telegram notification stays available for retry without disclosing the customer brief', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'mirsea-notification-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = openStore(dir);
  try {
    const { receipt } = store.receive(randomUUID(), inquiry);
    const calls = [];
    const telegram = { token: 'synthetic-token', chatId: 'synthetic-chat' };
    const send = async (_url, options) => {
      calls.push(JSON.parse(options.body));
      if (calls.length === 1) return Response.json({ ok: false }, { status: 503 });
      return Response.json({ ok: true, result: { message_id: 17 } });
    };
    const now = Date.now();
    assert.equal(await processNextNotification(store, telegram, send, now), true);
    assert.equal(await processNextNotification(store, telegram, send, now), false);
    const later = now + 24 * 60 * 60 * 1000;
    assert.equal(await processNextNotification(store, telegram, send, later), true);
    assert.equal(await processNextNotification(store, telegram, send, later), false);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(calls[0].chat_id, telegram.chatId);
    assert.ok(calls[0].text.includes(receipt.reference));
    for (const secret of [inquiry.name, inquiry.contact, inquiry.engraving, inquiry.description, receipt.trackingCode]) {
      assert.equal(calls[0].text.includes(secret), false);
    }
  } finally {
    store.close();
  }
});

test('pending Telegram alerts link directly to the authenticated record only when the desk and origin are configured', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'mirsea-desk-alert-'));
  const store = openStore(directory);
  t.after(async () => { store.close(); await rm(directory, {recursive:true, force:true}); });
  const publicOrigin = 'https://studio.example';
  for (const settings of [{workshopEnabled: false, publicOrigin}, {workshopEnabled: true}, {workshopEnabled: true, publicOrigin}]) {
    const {receipt} = store.receive(randomUUID(), inquiry);
    const text = 'New Mirséa inquiry · ' + receipt.reference;
    const messages = [];
    const send = async (_, request) => {
      messages.push(JSON.parse(request.body));
      return Response.json({ok: true});
    };
    assert.equal(await processNextNotification(store, {}, send), false);
    assert.equal(await processNextNotification(store, {...settings, token: 'synthetic-token', chatId: 'test'}, send), true);
    assert.equal(messages.length, 1);
    const expected = settings.workshopEnabled && settings.publicOrigin
      ? text + '\n' + publicOrigin + '/workshop/#' + receipt.reference : text;
    assert.equal(messages[0].text, expected);
    assert.equal(messages[0].link_preview_options.is_disabled, true);
    assert.equal(messages[0].text.includes(receipt.trackingCode), false);
  }
});

test('operator quotes and milestones drive a limited, private customer status', async t => {
  const app = await workshop(t);
  const receipt = await (await submit(app)).json();
  const unknown = await track(app, randomUUID());
  assert.equal(unknown.status, 404);
  assert.equal((await track(app, receipt.reference)).status, 404);
  const recovered = (await app.operator('recover', receipt.reference)).stdout.trim();
  assert.equal(recovered, receipt.trackingCode);
  assert.equal((await (await track(app, recovered)).json()).reference, receipt.reference);
  await assert.rejects(app.operator('recover', 'M-UNKNOWN'));
  assert.equal((await app.operator('list')).stdout.includes(recovered), false);
  assert.equal((await app.operator('show', receipt.reference)).stdout.includes(recovered), false);
  await assert.rejects(app.operator('set', receipt.reference, 'delivered'));
  await app.operator('quote', receipt.reference, '250', 'GEL');
  const privateRecord = JSON.parse((await app.operator('show', receipt.reference)).stdout);
  assert.equal(privateRecord.details.engraving, inquiry.engraving);
  assert.equal(privateRecord.quote_amount, '250');
  assert.equal(privateRecord.quote_currency, 'GEL');
  for (const status of ['confirmed', 'in_progress', 'ready', 'collected']) {
    await app.operator('set', receipt.reference, status);
  }
  const response = await track(app, receipt.trackingCode);
  assert.equal(response.status, 200);
  const order = await response.json();
  assert.equal(order.reference, receipt.reference);
  assert.equal(order.status, 'collected');
  assert.ok(Date.parse(order.updatedAt));
  assert.deepEqual(order.history.map(row => row.status), ['received', 'quoted', 'confirmed', 'in_progress', 'ready', 'collected']);
  for (const entry of order.history) assert.ok(Date.parse(entry.at));
  for (const secret of [inquiry.contact, inquiry.name, inquiry.description, inquiry.engraving, receipt.trackingCode]) {
    assert.equal(JSON.stringify(order).includes(secret), false);
  }
  await assert.rejects(app.operator('set', receipt.reference, 'in_progress'));
  const second = await (await submit(app, { ...inquiry, contact: 'second@example.test' })).json();
  const other = await (await track(app, second.trackingCode)).json();
  assert.notEqual(second.trackingCode, receipt.trackingCode);
  assert.equal(other.reference, second.reference);
  assert.equal(other.status, 'received');
  await app.operator('quote', second.reference, '100', 'GEL');
  for (const state of ['confirmed', 'in_progress', 'ready']) await app.operator('set', second.reference, state);
  const carrierUrl = 'https://carrier.example.test/parcel/Q17';
  await app.operator('set', second.reference, 'dispatched', carrierUrl);
  await app.operator('set', second.reference, 'delivered');
  const parcel = await (await track(app, second.trackingCode)).json();
  assert.equal(parcel.status, 'delivered');
  assert.equal(parcel.carrierUrl, carrierUrl);
});

test('multipart submissions accept private image references and reject invalid files', async t => {
  const app = await workshop(t);
  const key = randomUUID();
  const first = await submit(app, attach(png, 'image/png', 'drawing.png'), key);
  assert.equal(first.status, 201);
  const receipt = await first.json();
  const privatePhoto = join(app.dataDir, 'owner-reference.png');
  await app.operator('photo', receipt.reference, privatePhoto);
  const saved = await readFile(privatePhoto);
  assert.ok(saved.length);
  assert.equal(saved.includes('synthetic-private-note'), false);
  const replay = await submit(app, attach(png, 'image/png', 'drawing.png'), key);
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), receipt);
  const changedPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOYlmIEAALAAS35X7yQAAAAAElFTkSuQmCC', 'base64');
  const conflict = await submit(app, attach(changedPng, 'image/png', 'drawing.png'), key);
  assert.equal(conflict.status, 409);
  for (const file of [
    attach('Plain text inside a file', 'image/png', 'drawing.png'),
    attach('A text reference', 'text/plain', 'brief.txt'),
    attach(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png', 'large.png')
  ]) {
    const response = await submit(app, file);
    assert.ok(response.status >= 400 && response.status < 500);
    assert.ok((await response.json()).error);
  }
  const state = await (await track(app, receipt.trackingCode)).json();
  assert.equal(JSON.stringify(state).includes('drawing.png'), false);
});

test('a historical product bookmark opens the preserved local detail in the requested language', async t => {
  const app = await workshop(t, {PUBLIC_ORIGIN: 'https://studio.example'});
  const legacy = await app.request('/catalog.html?item=tiamo%2F212&lang=hy', {redirect: 'manual'});
  assert.equal(legacy.status, 302);
  const path = '/product.html?id=m-c00c25df3e5054bb91f3&lang=hy';
  assert.equal(legacy.headers.get('location'), path);
  const response = await app.request(path);
  assert.equal(response.headers.get('content-language'), 'hy');
  const html = await response.text();
  assert.ok(html.includes('TR3068'));
  assert.ok(html.includes('/catalog-data/photos/60/135798f398303878738b5e.webp'));
  assert.doesNotMatch(html, /ti[ -]?amo|sofiva|your[ -]?gold/i);
  const head = await app.request(path, {method: 'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-length'), response.headers.get('content-length'));
  assert.equal(await head.text(), '');
  const unknown = await app.request('/product.html?id=unknown&lang=hy', {headers: {accept: 'text/html'}});
  assert.equal(unknown.status, 404);
  assert.equal(unknown.headers.get('content-language'), 'hy');
});

test('static storefront is available and private records, source and invalid requests stay out of public responses', async t => {
  const app = await workshop(t);
  const home = await app.request('/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  const assets = await readdir(publicDir, { recursive: true, withFileTypes: true });
  for (const [suffix, mime] of [['.svg', 'image/svg+xml'], ['.webp', 'image/webp']]) {
    const asset = assets.find(file => file.isFile() && file.name.endsWith(suffix));
    if (!asset) continue;
    const path = '/' + relative(publicDir, join(asset.parentPath, asset.name));
    const response = await app.request(path, { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type').split(';')[0], mime);
    assert.equal(await response.text(), '');
  }
  for (const path of ['/server.mjs', '/operator.mjs', '/.git/config', '/uploads/drawing.png']) {
    const response = await app.request(path);
    assert.ok([403, 404].includes(response.status));
    const text = await response.text();
    assert.equal(text.includes(appDir), false);
  }
  for (const body of [{}, { ...inquiry, contact: 'invalid email' }, { ...inquiry, replyChannel: 'fax' }]) {
    const response = await submit(app, body);
    assert.ok(response.status >= 400 && response.status < 500);
    assert.ok((await response.json()).error);
  }
});

test('the Node guide route serves each translation with native section and ring studio links', async t => {
  const app = await workshop(t, { PUBLIC_ORIGIN: 'https://studio.example' });
  const titles = {
    en: 'Wedding band guide', hy: 'Ամուսնական մատանու ընտրություն',
    ka: 'როგორ ავირჩიოთ საქორწინო ბეჭდები', ru: 'Как выбрать обручальные кольца'
  };
  for (const [language, title] of Object.entries(titles)) {
    const path = '/guide.html' + (language === 'en' ? '' : '?lang=' + language);
    const response = await app.request(path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-language'), language);
    const html = await response.text();
    assert.ok(html.includes('<h1>' + title + '</h1>'));
    assert.ok(html.includes('rel="canonical" href="https://studio.example' + path + '"'));
    for (const id of ['width', 'profile', 'engraving', 'sizing']) {
      assert.ok(html.includes('href="#' + id + '"'));
      assert.ok(html.includes('<section id="' + id + '"'));
    }
    const models = [...html.matchAll(/href="(\/band-studio\.html\?[^"]+)"/g)]
      .map(match => new URL(match[1].replaceAll('&amp;', '&'), 'https://studio.example').searchParams)
      .filter(query => query.get('design') === 'band-v1');
    for (const [width, profile, metal, piece] of [
      ['2', 'rounded', 'gold', 'soft-edge'], ['8', 'rounded', 'gold', 'soft-edge'],
      ['5', 'flat', 'gold', 'soft-edge'], ['5', 'rounded', 'silver', 'parallel-bands']
    ]) {
      assert.ok(models.some(query => query.get('width') === width && query.get('profile') === profile &&
        query.get('material') === metal && query.get('piece') === piece && (query.get('lang') || 'en') === language));
    }
  }
});

test('shared study links expose localized metadata and use the studio’s configured origin', async t => {
  const origin = 'https://studio.example';
  const app = await workshop(t, { PUBLIC_ORIGIN: origin });
  const headers = { 'x-forwarded-host': 'proxy.example' };
  const result = await app.request('/piece.html?id=soft-edge&lang=hy&utm_source=example', {headers});
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-language'), 'hy');
  const page = await result.text();
  assert.match(page, /<title>Մեղմ եզր · Mirséa<\/title>/);
  assert.match(page, /<meta name="description" content="Ատլասե մակերես/);
  assert.ok(page.includes('property="og:image" content="' + origin + '/assets/soft-edge.webp"'));
  assert.ok(page.includes('property="og:url" content="' + origin + '/piece.html?id=soft-edge&amp;lang=hy"'));
  assert.doesNotMatch(page, /utm_source|proxy\.example/);
  assert.match((await app.request('/assets/soft-edge.webp')).headers.get('content-type'), /image\/webp/);
  const english = await (await app.request('/piece.html?id=fold-pendant')).text();
  assert.match(english, /property="og:title" content="Fold Pendant · Mirséa"/);
  const home = await (await app.request('/?lang=hy')).text();
  assert.match(home, /property="og:title" content="Mirséa · Պատվերով զարդեր Ախալցխայում"/);
  assert.ok(home.includes('property="og:image" content="' + origin + '/assets/campaign-desktop.webp"'));
  const unavailable = await app.request('/piece.html?id=unknown-study&lang=hy');
  assert.equal(unavailable.status, 404);
  assert.match(await unavailable.text(), /href="\/\?lang=hy#collection"/);
  const head = await app.request('/piece.html?id=soft-edge&lang=hy', { method: 'HEAD' });
  assert.equal(head.headers.get('content-length'), String(Buffer.byteLength(page)));
  assert.equal(await head.text(), '');
});

async function workshopApi(app, path, { key, body, headers = {}, status = 200 } = {}) {
  const requestHeaders = { ...headers };
  if (key !== undefined) requestHeaders.authorization = 'Bearer ' + key;
  if (body !== undefined) requestHeaders['content-type'] = 'application/json';
  const response = await app.request('/api/workshop/inquiries' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  assert.equal(response.status, status, 'Unexpected status for workshop path ' + path);
  assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/);
  return response;
}

test('workshop routes require the private operator key and reject cross-site access', async t => {
  const key = randomBytes(32).toString('hex');
  const disabled = await workshop(t);
  await workshopApi(disabled, '', { key, status: 503 });
  const short = await workshop(t, { MIRSEA_WORKSHOP_KEY: 'too-short' });
  await workshopApi(short, '', { key: 'too-short', status: 503 });
  assert.equal((await short.request('/')).status, 200);
  const app = await workshop(t, { MIRSEA_WORKSHOP_KEY: key });
  const receipt = await (await submit(app, attach(png, 'image/png', 'study.png'))).json();
  const record = '/' + receipt.reference;
  for (const [path, body] of [
    ['', undefined], [record, undefined], [record + '/photo', undefined],
    [record + '/tracking', {}], [record + '/quote', { amount: '125.00', currency: 'GEL' }],
    [record + '/status', { status: 'closed' }]
  ]) {
    const response = await workshopApi(app, path, { body, status: 401 });
    const message = await response.json();
    assert.ok(message.error);
    for (const value of [inquiry.contact, receipt.trackingCode, key]) {
      assert.equal(JSON.stringify(message).includes(value), false);
    }
  }
  await workshopApi(app, '', { key: randomBytes(32).toString('hex'), status: 401 });
  await workshopApi(app, record + '/photo', { key: receipt.trackingCode, status: 401 });
  await workshopApi(app, record, { key, headers: { 'Sec-Fetch-Site': 'cross-site' }, status: 403 });
  await workshopApi(app, record + '/status', {
    key, headers: { Origin: 'https://another.example.test' }, body: { status: 'closed' }, status: 403
  });
  const actual = await (await workshopApi(app, record, { key })).json();
  assert.equal(actual.status, 'received');
});

test('workshop queue paginates without customer details and keeps private media behind the record', async t => {
  const key = randomBytes(32).toString('hex');
  const app = await workshop(t, { MIRSEA_WORKSHOP_KEY: key });
  const empty = await (await workshopApi(app, '?limit=30&offset=0', { key })).json();
  assert.deepEqual(empty, { items: [], hasMore: false });
  const first = await (await submit(app, attach(png, 'image/png', 'drawing.png'))).json();
  const second = await (await submit(app, { ...inquiry, description: 'Second piece.' })).json();
  const references = [];
  for (const offset of [0, 1]) {
    const page = await (await workshopApi(app, '?limit=1&offset=' + offset, { key })).json();
    assert.equal(page.items.length, 1);
    assert.equal(page.hasMore, offset === 0);
    const row = page.items[0];
    references.push(row.reference);
    assert.deepEqual(Object.keys(row).sort(), ['createdAt', 'notification', 'reference', 'status']);
    assert.ok(Date.parse(row.createdAt));
    assert.equal(row.status, 'received');
    assert.equal(row.notification, 'pending');
  }
  assert.deepEqual(references.sort(), [first.reference, second.reference].sort());
  for (const query of ['?limit=0', '?offset=-1', '?limit=abc']) {
    await workshopApi(app, query, { key, status: 400 });
  }

  const record = '/' + first.reference;
  const detail = await (await workshopApi(app, record, { key })).json();
  assert.equal(detail.reference, first.reference);
  assert.equal(detail.details.contact, inquiry.contact);
  assert.equal(detail.details.engraving, inquiry.engraving);
  assert.equal(detail.photoType, 'image/png');
  assert.equal(detail.trackingCode, undefined);
  assert.equal(JSON.stringify(detail).includes(first.trackingCode), false);
  const picture = await workshopApi(app, record + '/photo', { key });
  assert.equal(picture.headers.get('content-type').split(';')[0], 'image/png');
  const bytes = Buffer.from(await picture.arrayBuffer());
  assert.ok(bytes.subarray(0, 8).equals(png.subarray(0, 8)));
  assert.equal(bytes.includes('synthetic-private-note'), false);
  await workshopApi(app, '/' + second.reference + '/photo', { key, status: 404 });
  await workshopApi(app, '/M-0000000000000000', { key, status: 404 });

  const recovery = await workshopApi(app, record + '/tracking', { key, body: {} });
  assert.equal(recovery.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(recovery.headers.get('location'), null);
  const tracking = await recovery.json();
  assert.deepEqual(tracking, { trackingCode: first.trackingCode });
  const publicRecord = await (await track(app, tracking.trackingCode)).json();
  assert.equal(publicRecord.reference, first.reference);
  assert.equal(publicRecord.details, undefined);
  assert.equal(publicRecord.photoType, undefined);
  assert.equal(JSON.stringify(publicRecord).includes(inquiry.contact), false);
});

test('the operator can quote and record the customer’s milestones through the workshop API', async t => {
  const key = randomBytes(32).toString('hex');
  const app = await workshop(t, { MIRSEA_WORKSHOP_KEY: key });
  const receipt = await (await submit(app)).json();
  const record = '/' + receipt.reference;
  await workshopApi(app, record + '/quote', { key, body: { amount: '-14', currency: 'GEL' }, status: 400 });
  await workshopApi(app, record + '/status', { key, body: { status: 'delivered' }, status: 409 });
  const quote = await (await workshopApi(app, record + '/quote', {
    key, body: { amount: '250.00', currency: 'GEL' }
  })).json();
  assert.equal(quote.quoteAmount, '250.00');
  assert.equal(quote.quoteCurrency, 'GEL');
  assert.equal(quote.status, 'quoted');
  assert.ok(quote.nextStatuses.includes('confirmed'));
  assert.equal(quote.nextStatuses.includes('delivered'), false);
  const history = ['received', 'quoted'];
  const carrierUrl = 'https://carrier.example.test/parcel/Q38';
  for (const status of ['confirmed', 'in_progress', 'ready', 'dispatched', 'delivered']) {
    const body = status === 'dispatched' ? { status, carrierUrl } : { status };
    const detail = await (await workshopApi(app, record + '/status', { key, body })).json();
    history.push(status);
    assert.equal(detail.reference, receipt.reference);
    assert.equal(detail.status, status);
    if (status === 'delivered') assert.deepEqual(detail.nextStatuses, []);
    assert.deepEqual(detail.history.map(step => step.status), history);
    assert.equal(JSON.stringify(detail).includes(receipt.trackingCode), false);
  }
  const customer = await (await track(app, receipt.trackingCode)).json();
  assert.equal(customer.status, 'delivered');
  assert.equal(customer.carrierUrl, carrierUrl);
  assert.equal(customer.quoteAmount, undefined);
  assert.equal(customer.quoteCurrency, undefined);
  assert.equal(JSON.stringify(customer).includes(inquiry.contact), false);
});

test('admin overview, event delivery and paginated order groups follow the saved order', async t => {
  const key = randomBytes(32).toString('hex');
  const app = await workshop(t, { MIRSEA_WORKSHOP_KEY: key });
  const headers = { authorization: 'Bearer ' + key };
  const overview = async () => {
    const response = await app.request('/api/workshop/overview', {headers});
    assert.equal(response.status, 200);
    return response.json();
  };
  for (const path of ['/admin/', '/admin/index.html', '/workshop/']) {
    const page = await app.request(path);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('cache-control') || '', /no-store/);
    assert.match(page.headers.get('x-robots-tag') || '', /noindex/);
    assert.match(await page.text(), /id="login"/);
  }
  const missingSlash = await app.request('/admin', {redirect: 'manual'});
  assert.equal(missingSlash.status, 308);
  assert.equal(missingSlash.headers.get('location'), '/admin/');
  assert.equal((await app.request('/api/workshop/overview')).status, 401);
  assert.deepEqual(await overview(), {
    orders: {new: 0, active: 0, completed: 0}, telegram: {configured: false, pending: 0, retrying: 0, sent: 0}
  });
  const refs = [];
  for (let i = 0; i < 5; i++) refs.push((await (await submit(app)).json()).reference);
  const [fresh, quoted, active, completed, closed] = refs;
  for (const ref of [quoted, active, completed]) {
    await workshopApi(app, '/' + ref + '/quote', {key, body: {amount: '100', currency: 'GEL'}});
  }
  for (const ref of [active, completed]) {
    await workshopApi(app, '/' + ref + '/status', {key, body: {status: 'confirmed'}});
  }
  const confirmed = await (await workshopApi(app, '/' + active + '/status', {key, body: {status: 'confirmed'}})).json();
  assert.deepEqual(confirmed.notifications.map(event => event.event), ['inquiry_received', 'order_confirmed']);
  assert.ok(confirmed.notifications.every(event => event.state === 'pending'));
  for (const status of ['in_progress', 'ready', 'collected']) {
    await workshopApi(app, '/' + completed + '/status', {key, body: {status}});
  }
  await workshopApi(app, '/' + closed + '/status', {key, body: {status: 'closed'}});
  assert.deepEqual(await overview(), {
    orders: {new: 2, active: 1, completed: 1}, telegram: {configured: false, pending: 7, retrying: 0, sent: 0}
  });
  for (const [view, expected] of Object.entries({all: [closed, completed, active, quoted, fresh], new: [quoted, fresh], active: [active], completed: [completed]})) {
    const items = await (await workshopApi(app, '?view=' + view, {key})).json();
    assert.deepEqual(items.items.map(item => item.reference), expected);
  }
  const part1 = await (await workshopApi(app, '?view=new&limit=1', {key})).json();
  const part2 = await (await workshopApi(app, '?view=new&limit=1&offset=1', {key})).json();
  assert.equal(part1.hasMore, true);
  assert.equal(part2.hasMore, false);
  assert.equal(part2.items[0].reference, fresh);
  for (const query of ['?view=invalid', '?view=new&view=active']) {
    await workshopApi(app, query, {key, status: 400});
  }
});
