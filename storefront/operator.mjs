import { writeFileSync } from 'node:fs';
import { dataDirectory, publicRoot } from './paths.mjs';
import { realpathSync } from 'node:fs';
import { basename, dirname, resolve, sep } from 'node:path';
import { openStore } from './store.mjs';

process.umask(0o077);
const [command, reference, value, extra] = process.argv.slice(2);
const store = openStore(dataDirectory);
try {
  if (command === 'list') {
    const rows = store.db.prepare(`SELECT i.reference, i.status, i.created_at,
      CASE WHEN n.sent_at IS NOT NULL THEN 'sent' WHEN n.attempts>0 THEN 'retrying' ELSE 'pending' END AS telegram
      FROM inquiries i JOIN notification_queue n USING(reference) ORDER BY created_at DESC`).all();
    console.table(rows);
  } else if (command === 'show') {
    const row = store.db.prepare('SELECT reference,status,details,photo_type,created_at,quote_amount,quote_currency,carrier_url FROM inquiries WHERE reference=?').get(reference);
    if (!row) throw new Error('Unknown inquiry reference.');
    console.log(JSON.stringify({...row, details: JSON.parse(row.details)}, null, 2));
  } else if (command === 'recover') {
    console.log(store.recoverTrackingCode(reference));
  } else if (command === 'quote') {
    store.advance(reference, 'quoted', { amount: value, currency: extra });
    console.log('Quote recorded.');
  } else if (command === 'set') {
    store.advance(reference, value, { carrierUrl: extra });
    console.log('Milestone recorded.');
  } else if (command === 'photo' && value) {
    const row = store.db.prepare('SELECT photo,photo_type FROM inquiries WHERE reference=?').get(reference);
    if (!row?.photo) throw new Error('No reference photo available.');
    const dest = resolve(realpathSync(dirname(value)), basename(value));
    if (dest.startsWith(publicRoot + sep)) throw new Error('Choose a path outside the public storefront.');
    writeFileSync(dest, row.photo, { flag: 'wx', mode: 0o600 });
    console.log('Private reference saved (' + row.photo_type + ').');
  } else {
    throw new Error('Use list | show REF | recover REF | photo REF PRIVATE_FILE | quote REF AMOUNT CURRENCY | set REF STAGE [HTTPS_CARRIER_URL]');
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  store.close();
}
