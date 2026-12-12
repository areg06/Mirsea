import { randomUUID } from 'node:crypto';

export async function processNextNotification(store, {token, chatId, workshopEnabled, publicOrigin}, fetchImpl = fetch, now = Date.now()) {
  if (!token || !chatId) return false;
  const lease = randomUUID();
  const row = store.db.prepare(`UPDATE notification_queue
    SET lease=?, available_at=?, attempts=attempts+1 WHERE reference=(
      SELECT reference FROM notification_queue WHERE sent_at IS NULL AND available_at<=?
      ORDER BY available_at LIMIT 1
    ) RETURNING reference, attempts`).get(lease, now + 60000, now);
  if (!row) return false;
  let delay = Math.min(3600000, 10000 * 2 ** Math.min(row.attempts - 1, 9));
  try {
    let text = 'New Mirséa inquiry · ' + row.reference;
    if (workshopEnabled && publicOrigin) {
      text += '\n' + new URL('/workshop/#' + encodeURIComponent(row.reference), publicOrigin).href;
    }
    const response = await fetchImpl('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(12000)
    });
    const body = await response.json();
    if (response.ok && body.ok) {
      store.db.prepare('UPDATE notification_queue SET sent_at=?, lease=NULL WHERE reference=? AND lease=?').run(now, row.reference, lease);
      return true;
    }
    if (Number.isSafeInteger(body?.parameters?.retry_after)) delay = Math.max(delay, body.parameters.retry_after * 1000);
  } catch {
    // A network failure or timeout leaves the durable notice available for another pass.
  }
  store.db.prepare('UPDATE notification_queue SET available_at=?, lease=NULL WHERE reference=? AND lease=?').run(now + delay, row.reference, lease);
  return true;
}
