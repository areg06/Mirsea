import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { openStore } from '../store.mjs';
import { processNextNotification } from '../telegram.mjs';

const operator = fileURLToPath(new URL('../operator.mjs', import.meta.url));
const brief = { description: 'Private sketch', name: 'Sample buyer', contact: 'buyer@example.test' };
const config = { token: 'fake', chatId: 'test', workshopEnabled: true, publicOrigin: 'https://shop.example' };
const ok = () => Response.json({ ok: true });
const quote = { amount: '120', currency: 'GEL' };

async function directory(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mirsea-events-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('migrating keeps old delivery receipts, scheduled retries and active leases exactly once', async t => {
  const dir = await directory(t);
  const initial = openStore(dir);
  const sent = initial.receive('old-sent', brief).receipt.reference;
  const pending = initial.receive('old-pending', brief).receipt.reference;
  const retry = initial.receive('old-retry', brief).receipt.reference;
  const leased = initial.receive('old-lease', brief).receipt.reference;
  initial.advance(sent, 'quoted', quote);
  initial.advance(sent, 'confirmed');

  initial.db.exec(`DROP TABLE notification_queue;
    CREATE TABLE notification_queue (
      reference TEXT PRIMARY KEY REFERENCES inquiries(reference), available_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, lease TEXT, sent_at INTEGER
    );
    CREATE INDEX notification_due ON notification_queue(available_at) WHERE sent_at IS NULL;`);
  const oldRow = initial.db.prepare('INSERT INTO notification_queue VALUES (?,?,?,?,?)');
  oldRow.run(sent, 1110, 3, null, 1000);
  oldRow.run(pending, 2000, 0, null, null);
  oldRow.run(retry, 3000, 4, null, null);
  oldRow.run(leased, 4000, 2, 'old-worker-lease', null);
  initial.close();

  for (let opening = 0; opening < 2; opening++) {
    const store = openStore(dir);
    try {
      store.advance(sent, 'confirmed');
      assert.deepEqual(store.notificationOverview(), { pending: 1, retrying: 2, sent: 1 });
      assert.deepEqual(store.notificationsFor(sent), [
        { event: 'inquiry_received', state: 'sent', attempts: 3, sentAt: new Date(1000).toISOString() }
      ]);
      assert.deepEqual(store.notificationsFor('unknown'), []);
      const migrated = store.db.prepare('SELECT reference,available_at,attempts,lease,sent_at FROM notification_queue ORDER BY rowid').all();
      assert.deepEqual(migrated.map(row => Object.values(row)), [
        [sent, 1110, 3, null, 1000], [pending, 2000, 0, null, null],
        [retry, 3000, 4, null, null], [leased, 4000, 2, 'old-worker-lease', null]
      ]);
      assert.equal(await processNextNotification(store, config, () => assert.fail('nothing due'), 1999), false);
      assert.equal(store.listInquiries().length, 4);
    } finally {
      store.close();
    }
  }
});

test('confirmation and its notification commit together, including CLI transitions and retries', async t => {
  const dir = await directory(t);
  const store = openStore(dir);
  try {
    assert.deepEqual(store.notificationOverview(), { pending: 0, retrying: 0, sent: 0 });
    const { receipt } = store.receive('rollback', brief);
    const { reference } = receipt;
    assert.deepEqual(store.receive('rollback', brief).receipt, receipt);
    store.advance(reference, 'quoted', quote);
    store.db.exec(`CREATE TRIGGER fail_confirmation BEFORE INSERT ON notification_queue
      WHEN NEW.event='order_confirmed' BEGIN SELECT RAISE(ABORT, 'test queue failure'); END`);
    assert.throws(() => store.advance(reference, 'confirmed'), /test queue failure/);
    assert.equal(store.getInquiry(reference).status, 'quoted');
    assert.deepEqual(store.history(reference).map(row => row.status), ['received', 'quoted']);
    assert.equal(store.notificationsFor(reference).length, 1);
    store.db.exec('DROP TRIGGER fail_confirmation');

    for (let i = 0; i < 2; i++) {
      execFileSync(process.execPath, [operator, 'set', reference, 'confirmed'], {env: {MIRSEA_DATA_DIR: dir}});
    }
    store.advance(reference, 'confirmed');
    // An intake-only worker still running during upgrade cannot assign one lease to both events.
    assert.throws(() => store.db.prepare('UPDATE notification_queue SET lease=? WHERE reference=?')
      .run('legacy-worker-lease', reference), /UNIQUE constraint/);
    store.receive('still-pending', brief);
    assert.deepEqual(store.history(reference).map(row => row.status), ['received', 'quoted', 'confirmed']);
    assert.deepEqual(store.notificationsFor(reference).map(row => row.event), ['inquiry_received', 'order_confirmed']);
    assert.deepEqual(store.listInquiries(-1, 0, ['quoted', 'confirmed']).map(row => row.reference), [reference]);
    assert.deepEqual(store.listInquiries(1, 1, ['confirmed']), []);
    assert.equal(store.listInquiries().length, 2);
    assert.deepEqual(store.notificationOverview(), { pending: 3, retrying: 0, sent: 0 });
  } finally {
    store.close();
  }
});

test('a throttled receipt does not block its confirmation or inherit the confirmation delivery state', async t => {
  const store = openStore(await directory(t));
  try {
    const { reference } = store.receive('out-of-order', brief).receipt;
    store.advance(reference, 'quoted', quote);
    store.advance(reference, 'confirmed');
    const texts = [];
    const send = async (_, options) => {
      const payload = JSON.parse(options.body);
      texts.push(payload.text);
      assert.equal(payload.link_preview_options.is_disabled, true);
      return texts.length === 1 ? Response.json({ok: false, parameters: {retry_after: 120}}, {status: 429}) : ok();
    };
    const now = Date.now();
    assert.equal(await processNextNotification(store, config, send, now), true);
    assert.equal(await processNextNotification(store, config, send, now), true);
    assert.equal(await processNextNotification(store, config, send, now + 119999), false);
    assert.deepEqual(store.notificationsFor(reference), [
      { event: 'inquiry_received', state: 'retrying', attempts: 1, sentAt: null },
      { event: 'order_confirmed', state: 'sent', attempts: 1, sentAt: new Date(now).toISOString() }
    ]);
    assert.equal(store.listInquiries()[0].telegram, 'retrying');
    assert.equal(await processNextNotification(store, config, send, now + 120000), true);
    assert.equal(await processNextNotification(store, config, send, now + 120000), false);
    const receiptText = 'New Mirséa inquiry · ' + reference + '\nhttps://shop.example/workshop/#' + reference;
    const confirmationText = 'Mirséa order confirmed · ' + reference + '\nhttps://shop.example/admin/#' + reference;
    assert.deepEqual(texts, [receiptText, confirmationText, receiptText]);
    assert.equal(store.notificationsFor(reference)[0].attempts, 2);
    assert.deepEqual(store.notificationOverview(), { pending: 0, retrying: 0, sent: 2 });
    assert.equal(store.listInquiries()[0].telegram, 'sent');
  } finally {
    store.close();
  }
});

test('separate workers claim different events, and an expired worker cannot overwrite the newer receipt', async t => {
  const dir = await directory(t);
  const first = openStore(dir);
  const second = openStore(dir);
  try {
    const { reference } = first.receive('workers', brief).receipt;
    const now = Date.now();
    const original = Promise.withResolvers();
    const lateFirstAttempt = processNextNotification(first, config, () => original.promise, now);
    first.advance(reference, 'quoted', quote);
    first.advance(reference, 'confirmed');
    const bothDue = Math.max(now, Date.now());
    const texts = [];
    const send = async (_, request) => { texts.push(JSON.parse(request.body).text); return ok(); };
    const noDesk = {token: 'fake', chatId: 'test'};
    assert.equal(await processNextNotification(second, noDesk, send, bothDue), true);
    assert.equal(await processNextNotification(second, noDesk, send, bothDue), false);
    assert.equal(await processNextNotification(second, noDesk, send, now + 60000), true);
    original.resolve(Response.json({ ok: false }, { status: 503 }));
    assert.equal(await lateFirstAttempt, true);
    assert.deepEqual(texts, ['Mirséa order confirmed · ' + reference, 'New Mirséa inquiry · ' + reference]);
    assert.deepEqual(first.notificationsFor(reference).map(row => [row.state, row.attempts]), [['sent', 2], ['sent', 1]]);
    assert.equal(await processNextNotification(first, noDesk, send, now + 180000), false);
  } finally {
    first.close();
    second.close();
  }
});
