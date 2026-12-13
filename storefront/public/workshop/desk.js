const byId = id => document.getElementById(id);
const labels = {
  received: 'Received', quoted: 'Quoted', confirmed: 'Confirmed', in_progress: 'In the workshop',
  ready: 'Ready', dispatched: 'Dispatched', delivered: 'Delivered', collected: 'Collected', closed: 'Closed'
};
const hints = {
  confirmed: 'Record this after the customer accepts the quote and agreed terms.',
  in_progress: 'Record when work on the piece begins.',
  ready: 'Record when the piece is ready for dispatch or collection.',
  dispatched: 'Record the handoff to the carrier. The customer can see the carrier link.',
  collected: 'Record the customer’s collection of the piece.',
  delivered: 'Record the completed delivery.',
  closed: 'This closes the record and ends further milestone updates.'
};
const channelNames = { telegram: 'Telegram', whatsapp: 'WhatsApp', email: 'Email' };
const fullDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tbilisi'
});
const languageNames = { en: 'English', hy: 'Armenian', ka: 'Georgian', ru: 'Russian' };
const notificationNames = { sent: 'Sent', retrying: 'Retrying delivery', pending: 'Queued' };
const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Tbilisi'
});
const endpoint = '/api/workshop/inquiries';
const pageSize = 30;
let accessKey = '';
const viewNames = { all: 'All records', new: 'Open inquiries', active: 'Active orders', completed: 'Completed orders' };
const filterButtons = document.querySelectorAll('[data-view]');
let view = 'all';
let listRequest, detailRequest, overviewRequest;
let records = [], pageOffset = 0, hasMore = false;
let selected = '', record = null, photoUrl = '';
let linkedRef = '';
function readLinkedInquiry() {
  const reference = /^#(M-[A-F0-9]{16})$/.exec(location.hash)?.[1];
  if (!reference) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (accessKey && !byId('workspace').hidden) openRecord(reference, true);
  else linkedRef = reference;
}
readLinkedInquiry();
window.addEventListener('hashchange', readLinkedInquiry);

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function message(id, text = '', error = false) {
  const node = byId(id);
  node.textContent = text;
  node.classList.toggle('error', error);
}
function time(iso, formatter) {
  const value = el('time', formatter.format(new Date(iso)));
  value.dateTime = iso;
  return value;
}
function setStatus(node, status) {
  node.textContent = labels[status] || status;
  node.dataset.stage = status;
}
function hideImage() {
  byId('photo').hidden = true;
  byId('reference-image').removeAttribute('src');
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = '';
  byId('photo-toggle').textContent = 'Show reference image';
  byId('photo-toggle').setAttribute('aria-expanded', 'false');
}
function hideTracking() {
  byId('tracking').hidden = true;
  byId('tracking-url').value = '';
  byId('tracking-toggle').textContent = 'Show customer tracking link';
  byId('tracking-toggle').setAttribute('aria-expanded', 'false');
}
function clearRecord() {
  record = null;
  byId('sheet').hidden = true;
  for (const id of ['ref', 'current-status', 'piece-title', 'received-at', 'description', 'specs',
    'contact-value', 'contact-channel', 'history', 'next', 'quote-summary', 'stage-hint', 'notifications']) {
    byId(id).replaceChildren();
  }
  byId('amount').value = '';
  byId('currency').value = '';
  byId('carrier').value = '';
  byId('contact').hidden = true;
  byId('contact-toggle').textContent = 'Show contact';
  byId('contact-toggle').setAttribute('aria-expanded', 'false');
  hideImage();
  hideTracking();
  message('action-note');
}
function lock(note = 'Desk locked.', error = false) {
  listRequest?.abort();
  detailRequest?.abort();
  overviewRequest?.abort();
  accessKey = '';
  view = 'all';
  updateFilter();
  clearOverview();
  records = [];
  pageOffset = 0;
  hasMore = false;
  selected = '';
  clearRecord();
  byId('records').replaceChildren();
  byId('key').value = '';
  byId('login').querySelector('button').disabled = false;
  byId('workspace').classList.remove('reading');
  byId('workspace').hidden = true;
  byId('login').removeAttribute('aria-busy');
  byId('gate').hidden = false;
  byId('lock').hidden = true;
  byId('more').hidden = true;
  byId('back').hidden = true;
  byId('review-note').textContent = 'Select a record to review its brief.';
  message('list-message');
  message('gate-note', note, error);
  byId('key').focus();
}
byId('lock').addEventListener('click', () => { linkedRef = ''; lock(); });
window.addEventListener('pagehide', () => { linkedRef = ''; lock(); });

async function api(path, signal, { body, image = false } = {}) {
  const headers = { Authorization: 'Bearer ' + accessKey };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST', headers,
      body: body === undefined ? undefined : JSON.stringify(body), signal,
      cache: 'no-store', mode: 'same-origin', credentials: 'omit', redirect: 'error'
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Connection interrupted. Refresh the record before retrying a change.');
  }
  signal.throwIfAborted();
  if (!response.ok) {
    if (response.status === 401) lock('The access key was rejected. Enter the current workshop key.', true);
    if (response.status === 503) throw new Error('The workshop desk is unavailable. Check the server setup or try again later.');
    const info = await response.json().catch(() => ({}));
    throw new Error(info.error || 'The desk could not complete this request.');
  }
  return image ? response.blob() : response.json();
}
function updateFilter() {
  byId('inbox-heading').textContent = viewNames[view];
  byId('clear-view').hidden = view === 'all';
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
}

function clearOverview() {
  for (const button of filterButtons) button.querySelector('strong').textContent = '';
  for (const state of ['pending', 'retrying', 'sent']) byId('telegram-' + state).textContent = '';
  byId('telegram-setup').textContent = '';
  byId('delivery-overview').hidden = true;
  message('overview-note');
}

async function loadOverview() {
  overviewRequest?.abort();
  overviewRequest = new AbortController();
  const { signal } = overviewRequest;
  message('overview-note', 'Loading order counts…');
  try {
    const data = await api('/api/workshop/overview', signal);
    if (signal.aborted) return;
    for (const button of filterButtons) {
      button.querySelector('strong').textContent = data.orders[button.dataset.view];
    }
    for (const state of ['pending', 'retrying', 'sent']) {
      byId('telegram-' + state).textContent = data.telegram[state];
    }
    byId('telegram-setup').textContent = data.telegram.configured ? 'Configured' : 'Setup required';
    byId('telegram-setup').classList.toggle('attention', !data.telegram.configured);
    byId('delivery-overview').hidden = false;
    message('overview-note');
  } catch (error) {
    if (signal.aborted) return;
    clearOverview();
    message('overview-note', 'Dashboard totals unavailable. ' + error.message, true);
  }
}

function changeView(nextView) {
  view = nextView;
  updateFilter();
  detailRequest?.abort();
  selected = '';
  clearRecord();
  byId('workspace').classList.remove('reading');
  byId('back').hidden = true;
  byId('review-note').textContent = 'Select a record to review its brief.';
  records = [];
  pageOffset = 0;
  hasMore = false;
  drawList();
  loadList();
}
for (const button of filterButtons) {
  button.addEventListener('click', () => changeView(button.dataset.view === view ? 'all' : button.dataset.view));
}
byId('clear-view').addEventListener('click', () => changeView('all'));

function drawList() {
  const nodes = records.map(item => {
    const li = el('li');
    const button = el('button', undefined, 'record');
    button.type = 'button';
    button.setAttribute('aria-current', String(item.reference === selected));
    const lower = el('span', undefined, 'bottom');
    const stage = el('span', undefined, 'status');
    setStatus(stage, item.status);
    lower.append(stage, time(item.createdAt, shortDate));
    button.append(el('span', item.reference, 'record-ref'), lower);
    button.addEventListener('click', () => openRecord(item.reference, true));
    li.append(button);
    return li;
  });
  byId('records').replaceChildren(...nodes);
  byId('more').hidden = !hasMore;
}
async function loadList({ append = false, login = false } = {}) {
  listRequest?.abort();
  listRequest = new AbortController();
  const { signal } = listRequest;
  const offset = append ? pageOffset : 0;
  const params = new URLSearchParams({ view, limit: pageSize, offset });
  byId('more').disabled = byId('refresh').disabled = true;
  message(login ? 'gate-note' : 'list-message', login ? 'Unlocking desk…' : 'Loading inquiries…');
  try {
    const data = await api(endpoint + '?' + params, signal);
    if (signal.aborted) return;
    records = Array.from(new Map([...(append ? records : []), ...data.items].map(row => [row.reference, row])).values());
    pageOffset = offset + data.items.length;
    hasMore = data.hasMore;
    byId('gate').hidden = true;
    byId('workspace').hidden = false;
    byId('lock').hidden = false;
    const empty = view === 'all' ? 'No inquiries yet. New requests will appear here.' : 'No records in this view.';
    message('list-message', records.length ? '' : empty);
    drawList();
    if (login) {
      loadOverview();
      byId('overview-heading').focus();
      if (linkedRef) {
        const reference = linkedRef;
        linkedRef = '';
        await openRecord(reference, true);
      }
    }
  } catch (error) {
    if (signal.aborted) return;
    if (login) lock(error.message, true);
    else message('list-message', error.message, true);
  } finally {
    if (!signal.aborted) byId('more').disabled = byId('refresh').disabled = false;
  }
}
byId('login').addEventListener('submit', async event => {
  event.preventDefault();
  accessKey = byId('key').value.trim();
  byId('key').value = '';
  byId('login').querySelector('button').disabled = true;
  byId('login').setAttribute('aria-busy', 'true');
  await loadList({ login: true });
  byId('login').removeAttribute('aria-busy');
});
byId('refresh').addEventListener('click', () => {
  loadOverview();
  loadList();
  if (selected) openRecord(selected, false);
});
byId('reload').addEventListener('click', () => openRecord(selected, true));
byId('more').addEventListener('click', () => loadList({ append: true }));
byId('back').addEventListener('click', () => {
  detailRequest?.abort();
  selected = '';
  clearRecord();
  byId('workspace').classList.remove('reading');
  byId('back').hidden = true;
  byId('review-note').textContent = 'Select a record to review its brief.';
  drawList();
  byId('inbox-heading').focus();
});
function recordPath(reference, suffix = '') {
  return endpoint + '/' + encodeURIComponent(reference) + suffix;
}
async function openRecord(reference, focus) {
  detailRequest?.abort();
  detailRequest = new AbortController();
  const { signal } = detailRequest;
  clearRecord();
  selected = reference;
  drawList();
  byId('workspace').classList.add('reading');
  byId('back').hidden = false;
  byId('review-note').textContent = 'Loading inquiry…';
  try {
    const data = await api(recordPath(reference), signal);
    if (signal.aborted) return;
    renderRecord(data);
    if (focus) byId('piece-title').focus();
  } catch (error) {
    if (signal.aborted) return;
    byId('review-note').textContent = error.message + ' ';
    const retry = el('button', 'Retry', 'plain');
    retry.type = 'button';
    retry.addEventListener('click', () => openRecord(reference, focus));
    byId('review-note').append(retry);
  }
}
function renderRecord(data) {
  clearRecord();
  record = data;
  const details = data.details;
  byId('review-note').replaceChildren();
  byId('sheet').hidden = false;
  byId('ref').textContent = data.reference;
  setStatus(byId('current-status'), data.status);
  byId('piece-title').textContent = details.piece || 'Custom commission';
  byId('received-at').textContent = 'Received ' + fullDate.format(new Date(data.createdAt)) + ' · Tbilisi time';
  byId('description').textContent = details.description;
  const fields = { material: 'Metal', bandStyle: 'Ring style', bandProfile: 'Band profile', bandWidth: 'Band width',
    bandFinish: 'Surface finish', bandStone: 'Stone color', size: 'Size', engraving: 'Engraving',
    budget: 'Customer budget', targetDate: 'Requested date' };
  const facts = { ...details };
  if (details.bandWidth) facts.bandWidth = details.bandWidth + ' mm';
  if (details.language) {
    fields.language = 'Inquiry language';
    facts.language = languageNames[details.language] || details.language;
  }
  for (const [key, label] of Object.entries(fields)) {
    if (!facts[key]) continue;
    const pair = el('div');
    pair.append(el('dt', label), el('dd', facts[key]));
    byId('specs').append(pair);
  }
  const events = [
    ['inquiry_received', 'Inquiry received'],
    ['order_confirmed', 'Order confirmed']
  ];
  for (const [event, label] of events) {
    const notice = data.notifications?.find(item => item.event === event);
    let status = 'No alert recorded';
    if (notice) {
      status = notificationNames[notice.state] || notice.state;
      if (notice.state === 'sent' && notice.sentAt) {
        status += ' · ' + fullDate.format(new Date(notice.sentAt));
      } else if (notice.attempts) {
        status += ' · ' + notice.attempts + (notice.attempts === 1 ? ' attempt' : ' attempts');
      }
    }
    const pair = el('div');
    const value = el('dd', status);
    if (notice) value.dataset.state = notice.state;
    pair.append(el('dt', label), value);
    byId('notifications').append(pair);
  }
  byId('photo-toggle').disabled = false;
  byId('photo-toggle').hidden = !data.photoType;
  byId('tracking-toggle').disabled = false;
  byId('contact-toggle').textContent = 'Show ' + (channelNames[details.replyChannel] || 'reply') + ' contact';
  const canQuote = ['received', 'quoted'].includes(data.status);
  byId('quote').hidden = !canQuote;
  byId('quote').querySelector('fieldset').disabled = false;
  byId('quote-legend').textContent = data.quoteAmount ? 'Revise quote' : 'Record a quote';
  byId('quote-summary').textContent = data.quoteAmount ? data.quoteAmount + ' ' + data.quoteCurrency : '';
  byId('amount').value = data.quoteAmount || '';
  byId('currency').value = data.quoteCurrency || 'GEL';
  byId('stage').querySelector('fieldset').disabled = false;
  const stages = [...data.nextStatuses];
  if (data.status === 'dispatched') stages.push('dispatched');
  byId('stage').hidden = !stages.length;
  byId('terminal').hidden = canQuote || stages.length > 0;
  byId('next').add(new Option('Choose a milestone', ''));
  for (const stage of stages) {
    const label = stage === data.status ? 'Update carrier link' : labels[stage];
    byId('next').add(new Option(label || stage, stage));
  }
  updateStage();
  for (const entry of [...data.history].reverse()) {
    const row = el('li');
    row.append(el('span', labels[entry.status] || entry.status), time(entry.at, fullDate));
    byId('history').append(row);
  }
}
function updateStage() {
  const next = byId('next').value;
  const dispatch = next === 'dispatched';
  const editLink = dispatch && record?.status === next;
  byId('carrier-label').hidden = !dispatch;
  byId('carrier').disabled = !dispatch;
  byId('carrier').required = editLink;
  byId('carrier').value = dispatch ? record?.carrierUrl || '' : '';
  byId('stage-hint').textContent = editLink ? 'The revised carrier link will appear on the customer’s tracker.' : hints[next] || '';
  byId('stage').querySelector('button').textContent = editLink ? 'Save carrier link' : next === 'closed' ? 'Close inquiry' : 'Record milestone';
}
byId('next').addEventListener('change', updateStage);
async function save(path, body) {
  const { signal } = detailRequest;
  const reference = record.reference;
  for (const fieldset of byId('actions').querySelectorAll('fieldset')) fieldset.disabled = true;
  message('action-note', 'Saving…');
  try {
    const data = await api(recordPath(reference, path), signal, { body });
    if (signal.aborted) return;
    renderRecord(data);
    loadList();
    loadOverview();
    message('action-note', path === '/quote' ? 'Quote saved.' : 'Milestone saved.');
  } catch (error) {
    if (!signal.aborted) message('action-note', error.message, true);
  } finally {
    if (!signal.aborted) for (const fieldset of byId('actions').querySelectorAll('fieldset')) fieldset.disabled = false;
  }
}
byId('quote').addEventListener('submit', event => {
  event.preventDefault();
  if (Number(byId('amount').value) <= 0) {
    message('action-note', 'Enter an amount greater than zero.', true);
    byId('amount').focus();
    return;
  }
  save('/quote', { amount: byId('amount').value, currency: byId('currency').value.toUpperCase() });
});
byId('stage').addEventListener('submit', event => {
  event.preventDefault();
  const body = { status: byId('next').value };
  if (body.status === 'dispatched' && byId('carrier').value) {
    const url = new URL(byId('carrier').value);
    if (url.protocol !== 'https:' || url.username || url.password) {
      message('action-note', 'Enter an HTTPS carrier link without a username or password.', true);
      return;
    }
    body.carrierUrl = url.href;
  }
  save('/status', body);
});
byId('contact-toggle').addEventListener('click', () => {
  const show = byId('contact').hidden;
  const { name, replyChannel, contact } = record.details;
  const channel = channelNames[replyChannel] || 'Reply';
  byId('contact').hidden = !show;
  byId('contact-channel').textContent = show ? [name, channel].filter(Boolean).join(' · ') : '';
  byId('contact-value').textContent = show ? contact : '';
  byId('contact-toggle').textContent = show ? 'Hide contact' : 'Show ' + channel + ' contact';
  byId('contact-toggle').setAttribute('aria-expanded', String(show));
});
byId('photo-toggle').addEventListener('click', async () => {
  if (photoUrl) return hideImage();
  const { signal } = detailRequest;
  const original = record;
  byId('photo-toggle').disabled = true;
  byId('photo-toggle').textContent = 'Loading reference…';
  try {
    const blob = await api(recordPath(original.reference, '/photo'), signal, { image: true });
    if (signal.aborted || record !== original) return;
    photoUrl = URL.createObjectURL(blob);
    byId('reference-image').src = photoUrl;
    byId('photo').hidden = false;
    byId('photo-toggle').textContent = 'Hide reference image';
    byId('photo-toggle').setAttribute('aria-expanded', 'true');
  } catch (error) {
    if (!signal.aborted && record === original) {
      hideImage();
      message('action-note', error.message, true);
    }
  } finally {
    if (!signal.aborted && record === original) byId('photo-toggle').disabled = false;
  }
});
byId('tracking-toggle').addEventListener('click', async () => {
  if (!byId('tracking').hidden) return hideTracking();
  const { signal } = detailRequest;
  const original = record;
  byId('tracking-toggle').disabled = true;
  try {
    const result = await api(recordPath(original.reference, '/tracking'), signal, { body: {} });
    if (signal.aborted || record !== original) return;
    const url = new URL('/track.html', location.origin);
    if (original.details.language !== 'en' && Object.hasOwn(languageNames, original.details.language)) url.searchParams.set('lang', original.details.language);
    url.hash = new URLSearchParams({ code: result.trackingCode });
    byId('tracking-url').value = url.href;
    byId('tracking').hidden = false;
    byId('tracking-toggle').textContent = 'Hide customer tracking link';
    byId('tracking-toggle').setAttribute('aria-expanded', 'true');
  } catch (error) {
    if (!signal.aborted && record === original) message('action-note', error.message, true);
  } finally {
    if (!signal.aborted && record === original) byId('tracking-toggle').disabled = false;
  }
});
byId('copy').addEventListener('click', async () => {
  const original = record;
  try {
    await navigator.clipboard.writeText(byId('tracking-url').value);
    if (record === original) message('action-note', 'Customer tracking link copied.');
  } catch {
    if (record !== original) return;
    byId('tracking-url').select();
    message('action-note', 'Link selected. Use your device’s copy command.');
  }
});
