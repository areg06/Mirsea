import { language, localLink } from './studio.js';
import { catalogCopy, formatCatalogPrice } from './catalog-copy.js';

const copy = catalogCopy[language];
const manifestUrl = new URL('catalog-data/index.json', import.meta.url);
const dataRoot = new URL('./', manifestUrl);
const kinds = ['ring', 'earrings', 'pendant', 'necklace', 'bracelet', 'other'];
const batch = 24;
const el = id => document.getElementById(id);
const form = el('catalog-filters'), search = el('catalog-search'), sourceSelect = el('catalog-source'), kindSelect = el('catalog-kind');
const grid = el('catalog-grid'), more = el('catalog-more'), count = el('catalog-count'), message = el('catalog-message');
const previewCards = Array.from(grid.children);
const dialog = el('catalog-detail'), retry = el('catalog-retry');
const number = new Intl.NumberFormat(language);
const groups = new Map(), byKey = new Map();
let sources = [], filtered = [], shown = 0, photos = [], currentPhoto = 0;
let ready = false, partial = false, openedFromGrid = false, lastCard;

function node(tag, value, css) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  if (css) element.className = css;
  return element;
}
function text(value) {
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(', ');
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}
function searchText(value) {
  return value.normalize('NFKC').toLocaleLowerCase(language).replace(/\s+/g, ' ').trim();
}
function webUrl(value) {
  if (!text(value)) return '';
  try {
    const url = new URL(text(value));
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* An unpublished link has no destination. */ }
  return '';
}
function dataUrl(value) {
  if (!text(value)) return '';
  try {
    const url = new URL(text(value), dataRoot);
    if (url.origin === dataRoot.origin && url.pathname.startsWith(dataRoot.pathname)) return url.href;
  } catch { /* Ignore a malformed path in the catalog snapshot. */ }
  return '';
}
function template(value, terms) {
  return value.replace(/\{(\w+)\}/g, (_, key) => number.format(terms[key]));
}
function linkTo(url, label, css) {
  const a = node('a', label, css);
  a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.append(node('span', ' ↗'));
  a.lastChild.setAttribute('aria-hidden', 'true');
  return a;
}
function refreshLanguages() {
  for (const link of document.querySelectorAll('.language-option')) link.href = localLink(location.href, link.hreflang);
}
function itemUrl(key) {
  const url = new URL(location.href);
  url.searchParams.set('item', key);
  return url;
}
function updateFiltersUrl() {
  const url = new URL(location.href);
  for (const [key, value] of [['q', search.value], ['source', sourceSelect.value], ['kind', kindSelect.value]]) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  url.searchParams.delete('item');
  history.replaceState(null, '', url);
  refreshLanguages();
}

document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.description;
for (const element of document.querySelectorAll('[data-c]')) element.textContent = copy[element.dataset.c];
search.placeholder = copy.searchHint;
search.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 200);
kindSelect.add(new Option(copy.allKinds, ''));
for (const kind of kinds) kindSelect.add(new Option(copy[kind], kind));

function galleryFor(entry) {
  const local = Array.isArray(entry.row.photos) ? entry.row.photos : [];
  const originals = Array.isArray(entry.row.images) ? entry.row.images : [];
  const gallery = [];
  for (let i = 0; i < Math.max(local.length, originals.length); i++) {
    const original = webUrl(originals[i]);
    const src = dataUrl(local[i]) || webUrl(local[i]) || original;
    if (src) gallery.push({src, original, title: entry.title});
  }
  return gallery;
}
function showPicture(stage, photo, lazy) {
  stage.replaceChildren(); stage.classList.remove('missing');
  const unavailable = () => {
    stage.classList.add('missing');
    stage.replaceChildren(node('span', copy.noPhoto));
  };
  if (!photo) { unavailable(); return; }
  const img = node('img');
  img.alt = lazy ? '' : photo.title;
  img.loading = lazy ? 'lazy' : 'eager';
  img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => {
    if (!stage.contains(img)) return;
    if (photo.original && img.src !== photo.original) img.src = photo.original;
    else unavailable();
  });
  stage.append(img); img.src = photo.src;
}

function card({primary, listings}) {
  const li = node('li'), a = node('a', undefined, 'catalog-card');
  a.href = itemUrl(primary.key).href; a.dataset.key = primary.key;
  a.setAttribute('aria-haspopup', 'dialog');
  const stage = node('div', undefined, 'catalog-stage');
  const cover = primary.gallery[0] || listings.find(entry => entry.gallery.length)?.gallery[0];
  showPicture(stage, cover, true);
  const names = [...new Set(listings.map(entry => entry.source.name))].join(' · ');
  const prices = new Set(listings.map(({row, price}) => [row.currency || row.currencySymbol || '', price].join('|')));
  a.append(stage, node('h3', primary.title), node('p', names, 'catalog-source-name'));
  if (prices.size === 1 && primary.price) a.append(node('p', primary.price, 'catalog-price'));
  li.append(a);
  return li;
}
function appendBatch(focusFirst = false) {
  const end = Math.min(shown + batch, filtered.length), fragment = document.createDocumentFragment();
  for (let i = shown; i < end; i++) fragment.append(card(filtered[i]));
  const first = fragment.firstElementChild?.firstElementChild;
  grid.append(fragment); shown = end;
  more.hidden = shown >= filtered.length;
  count.textContent = filtered.length ? template(copy.count, {shown, total: filtered.length}) : '';
  if (focusFirst && first) first.focus();
}
function filterEntries() {
  const source = sourceSelect.value, kind = kindSelect.value;
  const terms = searchText(search.value).split(' ').filter(Boolean);
  filtered = [];
  for (const listings of groups.values()) {
    const candidates = source ? listings.filter(entry => entry.source.id === source) : listings;
    const primary = candidates.find(entry => (!kind || entry.kind === kind) && terms.every(term => entry.search.includes(term)));
    if (primary) filtered.push({primary, listings: candidates});
  }
  grid.replaceChildren(); shown = 0; appendBatch();
  message.textContent = [partial && copy.partial, !filtered.length && copy.empty].filter(Boolean).join(' ');
  el('catalog-reset').disabled = !search.value && !source && !kind;
}

function displayPhoto(index) {
  if (!photos.length) return;
  currentPhoto = (index + photos.length) % photos.length;
  const photo = photos[currentPhoto];
  showPicture(el('detail-picture'), photo, false);
  el('gallery-count').textContent = template(copy.imageCount, {n: currentPhoto + 1, total: photos.length});
  const original = el('gallery-original');
  original.hidden = !photo.original;
  if (photo.original) original.href = photo.original; else original.removeAttribute('href');
}
function fact(list, label, value) {
  if (!value) return;
  const pair = node('div'); pair.append(node('dt', label), node('dd', value)); list.append(pair);
}
const specNumbers = new Intl.NumberFormat(language, {maximumFractionDigits: 10});
function measure(value, unit = '') {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? specNumbers.format(numeric) + (unit ? ' ' + unit : '') : '';
}
function showSpecifications(primary, multipleSources) {
  const {row} = primary, list = el('spec-facts'), panel = el('detail-specifications');
  list.replaceChildren(); panel.open = false;
  for (const [key, label] of [['Ceramic', copy.ceramic], ['Diamonds', copy.diamonds], ['Gemstones', copy.gemstones]]) {
    fact(list, label, text(row.specifications?.[key]));
  }
  fact(list, copy.weight, measure(row.weightGrams ?? row.weight, copy.grams));
  const sizes = row.sizes ?? row.size;
  const values = (Array.isArray(sizes) ? sizes : [sizes]).map(value => typeof value === 'number' ? measure(value) : text(value)).filter(Boolean);
  fact(list, copy.sizes, values.join(', '));
  const weights = [];
  for (const [size, grams] of Object.entries(row.weightsBySizeGrams || row.weights || {})) {
    const weight = measure(grams, copy.grams);
    if (weight) weights.push(copy.size + ' ' + (measure(size) || size) + ' — ' + weight);
  }
  fact(list, copy.sizeWeight, weights.join(' · '));
  for (const stone of Array.isArray(row.stoneDetails) ? row.stoneDetails : []) {
    if (!stone || typeof stone !== 'object') continue;
    const details = [];
    for (const [label, value] of [[copy.origin, stone.origin], [copy.cut, stone.shape], [copy.color, stone.color], [copy.quantity, measure(stone.count)]]) {
      if (text(value)) details.push(label + ' · ' + text(value));
    }
    const carats = measure(stone.carat, copy.carats);
    if (carats) details.push(carats);
    fact(list, text(stone.name) || copy.stones, details.join(' / '));
  }
  el('spec-source').textContent = multipleSources ? copy.source + ' · ' + primary.source.name : '';
  panel.hidden = !list.childElementCount;
}
function openDetail(primary) {
  const all = groups.get(primary.group), listings = [primary, ...all.filter(entry => entry !== primary)];
  el('catalog-item-title').textContent = primary.title;
  const facts = el('detail-facts'); facts.replaceChildren();
  const stoneSpecs = primary.row.specifications?.Diamonds || primary.row.specifications?.Gemstones;
  for (const [label, value] of [[copy.brand, primary.row.brand], [copy.categoryDetail, primary.row.category || copy[primary.kind]],
    [copy.material, primary.row.material], [copy.stones, stoneSpecs ? '' : primary.row.stones], [copy.sku, primary.row.sku]]) {
    if (!text(value) || (label === copy.brand && text(value) === primary.source.name)) continue;
    fact(facts, label, text(value));
  }
  showSpecifications(primary, listings.length > 1);
  const sellers = el('detail-sellers'); sellers.replaceChildren();
  for (const entry of listings) {
    const li = node('li'); li.append(node('strong', entry.source.name));
    if (entry.price) li.append(node('p', copy.sourcePrice + ' · ' + entry.price, 'catalog-seller-price'));
    if (entry.url) li.append(linkTo(entry.url, copy.visit, 'catalog-seller-actions'));
    sellers.append(li);
  }
  const seen = new Set();
  photos = listings.flatMap(entry => entry.gallery).filter(photo => {
    const key = photo.original || photo.src;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  el('detail-gallery').hidden = !photos.length;
  el('detail-gallery-tools').hidden = photos.length < 2;
  displayPhoto(0);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeDetail() {
  if (openedFromGrid) { history.back(); return; }
  const url = new URL(location.href); url.searchParams.delete('item');
  history.replaceState(null, '', url); syncItem();
}
function syncItem() {
  const item = new URLSearchParams(location.search).get('item');
  const entry = byKey.get(item);
  if (entry) openDetail(entry);
  else {
    if (dialog.open) {
      dialog.close();
      if (lastCard?.isConnected) lastCard.focus({preventScroll: true});
    }
    if (item && ready) message.textContent = copy.noItem;
    openedFromGrid = false;
  }
  refreshLanguages();
}
function restoreFilters() {
  const params = new URLSearchParams(location.search);
  search.value = (params.get('q') || '').slice(0, 200);
  kindSelect.value = kinds.includes(params.get('kind')) ? params.get('kind') : '';
  sourceSelect.value = sources.some(source => source.id === params.get('source')) ? params.get('source') : '';
}
function addEntries(lists) {
  groups.clear(); byKey.clear();
  // Interleave the sources in their published order so each appears in the opening selection.
  const count = Math.max(0, ...lists.map(list => list.length));
  for (let i = 0; i < count; i++) {
    for (let s = 0; s < lists.length; s++) {
      const row = lists[s][i], source = sources[s];
      if (!row || !text(row.id) || !text(row.title)) continue;
      const key = source.id + '/' + text(row.id);
      if (byKey.has(key)) continue;
      const group = text(row.group) ? 'shared:' + text(row.group) : 'single:' + key;
      const kind = kinds.includes(row.kind) ? row.kind : 'other';
      const entry = {row, source, key, group, kind, title: text(row.title), url: webUrl(row.url), price: formatCatalogPrice(row, language)};
      entry.search = searchText([entry.title, source.name, row.brand, row.category, copy[kind], row.material, row.stones, row.sku].map(text).join(' '));
      entry.gallery = galleryFor(entry);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(entry); byKey.set(key, entry);
    }
  }
}
async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Catalog file unavailable');
  return response.json();
}
async function load() {
  ready = false; retry.hidden = true; count.textContent = ''; message.textContent = copy.loading;
  form.setAttribute('aria-busy', 'true');
  try {
    const manifest = await readJson(manifestUrl);
    if (!Array.isArray(manifest.sources)) throw new Error('Invalid catalog index');
    sources = manifest.sources.filter(source => source && text(source.id) && text(source.name) && dataUrl(source.file));
    if (sources.length !== manifest.sources.length) throw new Error('Invalid catalog source');
    sourceSelect.replaceChildren(new Option(copy.allSources, ''));
    for (const source of sources) sourceSelect.add(new Option(source.name, source.id));
    const responses = await Promise.allSettled(sources.map(async source => {
      const rows = await readJson(dataUrl(source.file));
      if (!Array.isArray(rows)) throw new Error('Invalid catalog file');
      return rows;
    }));
    partial = responses.some(result => result.status === 'rejected');
    if (responses.length && responses.every(result => result.status === 'rejected')) throw new Error('Catalog unavailable');
    addEntries(responses.map(result => result.status === 'fulfilled' ? result.value : []));
    retry.hidden = !partial;
    restoreFilters(); ready = true; filterEntries(); syncItem();
  } catch {
    message.textContent = copy.loadError; retry.hidden = false;
    const params = new URLSearchParams(location.search);
    const unfiltered = ['q', 'source', 'kind', 'item'].every(field => !params.get(field));
    grid.replaceChildren(...(unfiltered ? previewCards : [])); more.hidden = true;
  } finally { form.removeAttribute('aria-busy'); }
}

form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', event => {
  if (ready) { updateFiltersUrl(); filterEntries(); }
  else if (event.target === search) {
    const url = new URL(location.href);
    if (search.value) url.searchParams.set('q', search.value); else url.searchParams.delete('q');
    history.replaceState(null, '', url); refreshLanguages();
  }
});
el('catalog-reset').addEventListener('click', () => {
  search.value = sourceSelect.value = kindSelect.value = ''; updateFiltersUrl(); filterEntries(); search.focus();
});
more.addEventListener('click', () => appendBatch(document.activeElement === more));
retry.addEventListener('click', load);
grid.addEventListener('click', e => {
  const link = e.target.closest('a[data-key]');
  if (!link || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.button !== 0) return;
  e.preventDefault(); lastCard = link; openedFromGrid = true;
  history.pushState({catalogItem: true}, '', link.href); syncItem();
});
el('catalog-close').addEventListener('click', closeDetail);
dialog.addEventListener('cancel', e => { e.preventDefault(); closeDetail(); });
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDetail();
});
el('gallery-prev').addEventListener('click', () => displayPhoto(currentPhoto - 1));
el('gallery-next').addEventListener('click', () => displayPhoto(currentPhoto + 1));
dialog.addEventListener('keydown', e => {
  if (photos.length < 2 || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); displayPhoto(currentPhoto + (e.key === 'ArrowRight' ? 1 : -1));
});
window.addEventListener('popstate', () => {
  if (!ready) return;
  openedFromGrid = Boolean(history.state?.catalogItem); syncItem();
});
load();
