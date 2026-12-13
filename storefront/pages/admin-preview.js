import { adminLocale } from '../admin-locale.js';
import { catalogFile, pagesFile } from '../pages-paths.js';
import { translations } from './admin-preview-copy.js';

const locale = adminLocale(translations);
const {t} = locale;
// These fictional records live only in the public catalog. The private desk uses the service API.
const records = [
  {
    reference: 'SAMPLE-106', title: 'Fold pendant', image: 'fold-pendant',
    metal: 'Gold · Polished', quote: null, inquiryAlert: 'Queued',
    brief: 'A small pendant that sits near the collarbone. The buyer would like to compare two chain lengths before choosing.',
    history: [['received', '2026-12-12']]
  },
  {
    reference: 'SAMPLE-105', title: 'Soft Edge band', image: 'soft-edge',
    metal: 'Gold · Satin', quote: 650, inquiryAlert: 'Sent', confirmationAlert: 'Sent',
    brief: 'A rounded 4 mm band with a satin surface. Keep the inside smooth and leave the engraving area clear.',
    history: [['received', '2026-12-09'], ['quoted', '2026-12-10'], ['confirmed', '2026-12-10'], ['in_progress', '2026-12-12']]
  },
  {
    reference: 'SAMPLE-104', title: 'Engraved silver band', image: 'parallel-bands',
    metal: 'Silver · Brushed', quote: 280, inquiryAlert: 'Sent',
    brief: 'A flat band with a brushed finish. The buyer is reviewing the quote and the placement of a short inscription.',
    history: [['received', '2026-12-08'], ['quoted', '2026-12-10']]
  },
  {
    reference: 'SAMPLE-103', title: 'Parallel bands', image: 'parallel-bands',
    metal: 'Silver · Brushed', quote: 520, inquiryAlert: 'Sent', confirmationAlert: 'Retrying delivery',
    brief: 'Two bands with matching profiles and different widths. The buyer has approved the pair for production.',
    history: [['received', '2026-12-06'], ['quoted', '2026-12-08'], ['confirmed', '2026-12-12']]
  },
  {
    reference: 'SAMPLE-102', title: 'Fold pendant with a longer chain', image: 'fold-pendant',
    metal: 'Gold · Polished', quote: null, inquiryAlert: 'Sent',
    brief: 'A longer version of the pendant. The buyer closed the request before asking the workshop for a quote.',
    history: [['received', '2026-12-03'], ['closed', '2026-12-05']]
  },
  {
    reference: 'SAMPLE-101', title: 'Soft Edge wedding band', image: 'soft-edge',
    metal: 'Gold · Polished', quote: 710, inquiryAlert: 'Sent', confirmationAlert: 'Sent',
    brief: 'A narrow polished band with a rounded edge. The buyer collected the finished piece at the workshop.',
    history: [['received', '2026-11-23'], ['quoted', '2026-11-25'], ['confirmed', '2026-11-26'],
      ['in_progress', '2026-11-29'], ['ready', '2026-12-04'], ['collected', '2026-12-05']]
  }
];

const stages = {
  received: 'Inquiry received', quoted: 'Quote recorded', confirmed: 'Order confirmed', in_progress: 'In the workshop',
  ready: 'Ready', dispatched: 'Dispatched', collected: 'Collected', delivered: 'Delivered', closed: 'Closed'
};
const buckets = {
  open: ['received', 'quoted'],
  active: ['confirmed', 'in_progress', 'ready', 'dispatched'],
  completed: ['collected', 'delivered']
};
const status = order => order.history.at(-1)[0];
const dateFormat = () => new Intl.DateTimeFormat(locale.locale, {day: 'numeric', month: 'short', timeZone: 'UTC'});
const byId = id => document.getElementById(id);
const filters = [...byId('filters').querySelectorAll('button')];
const queue = byId('records');
const narrow = matchMedia('(max-width:760px)');
let selected;

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function dateNode(value) {
  const node = element('time', dateFormat().format(new Date(value + 'T12:00:00Z')));
  node.dateTime = value;
  return node;
}

function matching(filter) {
  return filter === 'all' ? records : records.filter(order => buckets[filter].includes(status(order)));
}

function showRecord(order, moveToDetail) {
  selected = order;
  for (const button of queue.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.reference === order.reference));
  }
  byId('reference').textContent = order.reference;
  byId('piece-name').textContent = t(order.title);
  const stage = status(order);
  byId('current-stage').textContent = t(stages[stage]);
  byId('current-stage').dataset.stage = stage;
  byId('piece-image').src = '../assets/' + order.image + '.webp';
  byId('brief').textContent = t(order.brief);
  byId('metal').textContent = t(order.metal);
  byId('quote').textContent = order.quote === null ? t('No quote recorded') : new Intl.NumberFormat(locale.locale).format(order.quote) + ' GEL';
  byId('history').replaceChildren(...order.history.map(([stage, at]) => {
    const row = element('li');
    row.append(element('span', t(stages[stage])), dateNode(at));
    return row;
  }));
  const confirmation = order.confirmationAlert ?? (status(order) === 'closed' ? 'Closed before confirmation' : 'Awaiting order confirmation');
  const alerts = [['Inquiry received', order.inquiryAlert], ['Order confirmed', confirmation]];
  byId('alerts').replaceChildren(...alerts.map(([trigger, delivery]) => {
    const row = element('div');
    const state = element('dd', t(delivery));
    if (delivery === 'Retrying delivery') state.dataset.state = 'retry';
    row.append(element('dt', t(trigger)), state);
    return row;
  }));
  byId('announcement').textContent = t('Showing {reference}, {title}.', {reference: order.reference, title: t(order.title)});
  if (moveToDetail && narrow.matches) {
    byId('piece-name').focus({preventScroll: true});
    byId('record').scrollIntoView({block: 'start'});
  }
}

function filterQueue(filter) {
  const subset = matching(filter);
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  queue.replaceChildren(...subset.map(order => {
    const row = element('li');
    const button = element('button', undefined, 'record-button');
    button.type = 'button';
    button.dataset.reference = order.reference;
    button.setAttribute('aria-controls', 'record');
    const meta = element('span', undefined, 'record-meta');
    meta.append(element('span', order.reference, 'record-label'), dateNode(order.history[0][1]));
    const stage = status(order);
    const statusLabel = element('span', t(stages[stage]), 'record-stage');
    statusLabel.dataset.stage = stage;
    button.append(meta, element('span', t(order.title), 'record-name'), statusLabel);
    button.addEventListener('click', () => showRecord(order, true));
    row.append(button);
    return row;
  }));
  showRecord(subset.includes(selected) ? selected : subset[0], false);
}

for (const button of filters) {
  button.querySelector('span').textContent = matching(button.dataset.filter).length;
  button.addEventListener('click', () => filterQueue(button.dataset.filter));
}
byId('back-to-records').addEventListener('click', () => {
  const current = queue.querySelector('[aria-pressed="true"]');
  current?.focus({preventScroll: true});
  byId('queue-title').scrollIntoView({block: 'start'});
});
function localNavigation() {
  document.querySelector('.mast-inner > a').href = '../' + pagesFile(null, locale.language);
  document.querySelector('.mast nav a').href = '../' + catalogFile(locale.language);
}
localNavigation();
locale.onChange(() => {
  localNavigation();
  filterQueue(filters.find(button => button.getAttribute('aria-pressed') === 'true').dataset.filter);
});
filterQueue('active');
byId('workspace').hidden = false;
