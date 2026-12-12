import { createHash, createHmac, randomBytes } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const nextStatuses = {
  received: ['quoted', 'closed'],
  quoted: ['confirmed', 'closed'],
  confirmed: ['in_progress', 'closed'],
  in_progress: ['ready', 'closed'],
  ready: ['dispatched', 'collected', 'closed'],
  dispatched: ['delivered'],
  delivered: [], collected: [], closed: []
};

export function openStore(dataDirectory) {
  mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
  const filename = join(dataDirectory, 'mirsea.sqlite');
  const db = new DatabaseSync(filename);
  chmodSync(filename, 0o600);
  db.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS inquiries (
      reference TEXT PRIMARY KEY, retry_key TEXT UNIQUE NOT NULL, payload_hash TEXT NOT NULL,
      tracking_hash TEXT UNIQUE NOT NULL, details TEXT NOT NULL,
      photo BLOB, photo_type TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL,
      quote_amount TEXT, quote_currency TEXT, carrier_url TEXT
    );
    CREATE TABLE IF NOT EXISTS milestones (
      id INTEGER PRIMARY KEY, reference TEXT NOT NULL REFERENCES inquiries(reference),
      status TEXT NOT NULL, at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS milestones_by_reference ON milestones(reference, id);
    CREATE INDEX IF NOT EXISTS inquiries_by_date ON inquiries(created_at);
    CREATE TABLE IF NOT EXISTS notification_queue (
      reference TEXT PRIMARY KEY REFERENCES inquiries(reference), available_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, lease TEXT, sent_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS notification_due ON notification_queue(available_at) WHERE sent_at IS NULL;
  `);
  db.prepare("INSERT OR IGNORE INTO settings VALUES ('tracking-secret', ?)").run(randomBytes(32).toString('hex'));
  const secret = Buffer.from(db.prepare("SELECT value FROM settings WHERE name='tracking-secret'").get().value, 'hex');
  const trackingCode = reference => createHmac('sha256', secret).update(reference).digest('base64url');
  function transaction(action) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  const milestone = db.prepare('INSERT INTO milestones(reference,status,at) VALUES (?,?,?)');
  const history = reference => db.prepare('SELECT status,at FROM milestones WHERE reference=? ORDER BY id').all(reference);
  return {
    db, close: () => db.close(), history,
    nextStatuses: status => nextStatuses[status].filter(item => item !== 'quoted'),
    listInquiries(limit = -1, offset = 0) {
      return db.prepare(`SELECT i.reference, i.status, i.created_at,
        CASE WHEN n.sent_at IS NOT NULL THEN 'sent' WHEN n.attempts>0 THEN 'retrying' ELSE 'pending' END AS telegram
        FROM inquiries i JOIN notification_queue n USING(reference)
        ORDER BY i.created_at DESC,i.rowid DESC LIMIT ? OFFSET ?`).all(limit, offset);
    },
    getInquiry(reference) {
      const row = db.prepare('SELECT reference,status,details,photo_type,created_at,quote_amount,quote_currency,carrier_url FROM inquiries WHERE reference=?').get(reference);
      if (!row) throw new RequestError(404, 'Unknown inquiry reference.');
      return {...row, details: JSON.parse(row.details)};
    },
    getPhoto(reference) {
      const row = db.prepare('SELECT photo,photo_type FROM inquiries WHERE reference=?').get(reference);
      if (!row?.photo) throw new RequestError(404, 'No reference photo available.');
      return row;
    },
    recoverTrackingCode(reference) {
      const record = db.prepare('SELECT tracking_hash FROM inquiries WHERE reference=?').get(reference ?? '');
      if (!record) throw new RequestError(404, 'Unknown inquiry reference.');
      const code = trackingCode(reference);
      if (digest(code) !== record.tracking_hash) throw new Error('Restore the tracking secret from the matching database backup.');
      return code;
    },
    receive(retryKey, details, photo) {
      const payloadHash = digest(JSON.stringify([details, photo?.originalHash ?? null]));
      return transaction(() => {
        const previous = db.prepare('SELECT reference,payload_hash FROM inquiries WHERE retry_key=?').get(retryKey);
        if (previous && previous.payload_hash !== payloadHash) throw new RequestError(409, 'This submission key already belongs to a different request.');
        const reference = previous?.reference ?? 'M-' + randomBytes(8).toString('hex').toUpperCase();
        const code = trackingCode(reference);
        if (!previous) {
          const at = new Date().toISOString();
          db.prepare(`INSERT INTO inquiries(reference,retry_key,payload_hash,tracking_hash,details,photo,photo_type,status,created_at)
            VALUES (?,?,?,?,?,?,?,'received',?)`).run(reference, retryKey, payloadHash, digest(code), JSON.stringify(details), photo?.bytes ?? null, photo?.type ?? null, at);
          milestone.run(reference, 'received', at);
          db.prepare('INSERT INTO notification_queue(reference,available_at) VALUES (?,?)').run(reference, Date.now());
        }
        return { created: !previous, receipt: { reference, trackingCode: code, status: 'received' } };
      });
    },
    track(code) {
      const row = db.prepare('SELECT reference,status,carrier_url FROM inquiries WHERE tracking_hash=?').get(digest(code));
      if (!row) throw new RequestError(404, 'Tracking code not found.');
      const milestones = history(row.reference);
      const result = { reference: row.reference, status: row.status, updatedAt: milestones.at(-1).at, history: milestones };
      if (row.carrier_url && ['dispatched', 'delivered'].includes(row.status)) result.carrierUrl = row.carrier_url;
      return result;
    },
    advance(reference, status, { amount, currency, carrierUrl } = {}) {
      return transaction(() => {
        const record = db.prepare('SELECT status,quote_amount,quote_currency,carrier_url FROM inquiries WHERE reference=?').get(reference);
        if (!record) throw new RequestError(404, 'Unknown inquiry reference.');
        if (!Object.hasOwn(nextStatuses, status)) throw new RequestError(400, 'Choose a known milestone.');
        if (status === 'quoted' && (!/^\d{1,10}(\.\d{1,2})?$/.test(amount ?? '') || Number(amount) <= 0 || !/^[A-Z]{3}$/.test(currency ?? ''))) {
          throw new RequestError(400, 'Use quote with a positive decimal amount and a three-letter currency.');
        }
        if (carrierUrl) {
          const url = URL.parse(carrierUrl);
          if (status !== 'dispatched' || url?.protocol !== 'https:' || url.username || url.password || carrierUrl.length > 2048) {
            throw new RequestError(400, 'Use an HTTPS carrier tracking URL at dispatch.');
          }
        }
        if (record.status === status && (status !== 'quoted' || (record.quote_amount === amount && record.quote_currency === currency)) &&
            (!carrierUrl || record.carrier_url === carrierUrl)) return;
        if (!nextStatuses[record.status].includes(status) && !(record.status === status && ['quoted', 'dispatched'].includes(status))) {
          throw new RequestError(409, 'This milestone cannot follow the current stage (' + record.status + ').');
        }
        db.prepare(`UPDATE inquiries SET status=?, quote_amount=coalesce(?,quote_amount),
          quote_currency=coalesce(?,quote_currency), carrier_url=coalesce(?,carrier_url) WHERE reference=?`)
          .run(status, amount ?? null, currency ?? null, carrierUrl ?? null, reference);
        milestone.run(reference, status, new Date().toISOString());
      });
    }
  };
}
