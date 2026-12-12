import { randomUUID } from 'node:crypto';

export async function processNextNotification(store, {token, chatId, workshopEnabled, publicOrigin}, fetchImpl = fetch, now = Date.now()) {
  if (!token || !chatId) return false;
  const lease = randomUUID();
  const row = store.db.prepare(`UPDATE notification_queue
    SET lease=?, available_at=?, attempts=attempts+1 WHERE rowid=(
      SELECT rowid FROM notification_queue WHERE sent_at IS NULL AND available_at<=?
      ORDER BY available_at,rowid LIMIT 1
    ) RETURNING reference, event, attempts`).get(lease, now + 60000, now);
  if (!row) return false;
  let delay = Math.min(3600000, 10000 * 2 ** Math.min(row.attempts - 1, 9));
  try {
    const confirmed = row.event === 'order_confirmed';
    let text = (confirmed ? 'Mirséa order confirmed · ' : 'New Mirséa inquiry · ') + row.reference;
    if (workshopEnabled && publicOrigin) {
      const path = confirmed ? '/admin/#' : '/workshop/#';
      text += '\n' + new URL(path + encodeURIComponent(row.reference), publicOrigin).href;
    }
    const response = await fetchImpl('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(12000)
    });
    const body = await response.json();
    if (response.ok && body.ok) {
      store.db.prepare('UPDATE notification_queue SET sent_at=?, lease=NULL WHERE reference=? AND event=? AND lease=?').run(now, row.reference, row.event, lease);
      return true;
    }
    if (Number.isSafeInteger(body?.parameters?.retry_after)) delay = Math.max(delay, body.parameters.retry_after * 1000);
  } catch {
    // A network failure or timeout leaves the durable notice available for another pass.
  }
  store.db.prepare('UPDATE notification_queue SET available_at=?, lease=NULL WHERE reference=? AND event=? AND lease=?').run(now + delay, row.reference, row.event, lease);
  return true;
}
