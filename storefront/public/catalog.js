import { language, localLink } from './studio.js';
import { catalogCopy, formatCatalogPrice } from './catalog-copy.js';

const copy = catalogCopy[language];
const manifestUrl = new URL('catalog-data/index.json', import.meta.url);
const dataRoot = new URL('./', manifestUrl);
const kinds = ['ring', 'earrings', 'pendant', 'necklace', 'bracelet', 'other'];
const batch = 24;
const el = id => document.getElementById(id);
const form = el('catalog-filters'), search = el('catalog-search'), partners = el('catalog-source'), types = el('catalog-kind');
const grid = el('catalog-grid'), more = el('catalog-more'), count = el('catalog-count'), message = el('catalog-message');
const previewCards = Array.from(grid.children);
const dialog = el('catalog-detail'), retry = el('catalog-retry');
const number = new Intl.NumberFormat(language);
const groups = new Map(), byKey = new Map();
let sources = [], filtered = [], shown = 0, photos = [], currentPhoto = 0;
let ready = false, partial = false, openedFromGrid = false, lastCard;
let source = '', kind = '';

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
  a.append(node('span', '', 'catalog-external'));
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
  for (const [key, value] of [['q', search.value], ['source', source], ['kind', kind]]) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  url.searchParams.delete('item');
  history.replaceState(null, '', url);
  refreshLanguages();
}

document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.description;
for (const element of document.querySelectorAll('[data-c]')) element.textContent = copy[element.dataset.c];
for (const element of document.querySelectorAll('[data-aria-c]')) element.setAttribute('aria-label', copy[element.dataset.ariaC]);
search.placeholder = copy.searchHint;
search.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 200);
for (const key of ['', ...kinds]) {
  const a = node('a', key ? copy[key] : copy.allJewelry);
  a.dataset.kind = key;
  types.append(a);
}
function renderControls() {
  for (const a of types.children) {
    const url = new URL(location.href);
    if (a.dataset.kind) url.searchParams.set('kind', a.dataset.kind); else url.searchParams.delete('kind');
    url.searchParams.delete('item');
    a.href = url.href;
    if (kind === a.dataset.kind) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
  for (const radio of partners.querySelectorAll('input')) radio.checked = radio.value === source;
  el('catalog-reset').hidden = !search.value && !source && !kind;
  el('search-label').textContent = search.value || copy.search;
  el('source-label').textContent = sources.find(item => item.id === source)?.name || copy.partners;
  el('search-toggle').toggleAttribute('data-active', Boolean(search.value));
  el('source-toggle').toggleAttribute('data-active', Boolean(source));
  el('search-toggle').setAttribute('aria-label', search.value ? copy.search + ' · ' + search.value : copy.search);
  el('source-toggle').setAttribute('aria-label', source ? copy.source + ' · ' + el('source-label').textContent : copy.partners);
}
function revealPanel(name) {
  for (const key of ['search', 'source']) {
    const selected = key === name;
    el(key + '-panel').hidden = !selected;
    el(key + '-toggle').setAttribute('aria-expanded', String(selected));
  }
}
function openLinkedSearch() {
  if (!ready || location.hash !== '#catalog-search' || dialog.open) return;
  revealPanel('search');
  search.focus();
}
window.addEventListener('hashchange', openLinkedSearch);
el('studio-header').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || link.hash !== '#catalog-search' || event.button !== 0 ||
    event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  // The shared masthead also links here from other pages. Within the catalog,
  // retain the visitor's current collection and partner when opening search.
  event.preventDefault();
  const url = new URL(location.href); url.hash = 'catalog-search';
  history.replaceState(history.state, '', url); refreshLanguages(); openLinkedSearch();
});
for (const key of ['search', 'source']) {
  el(key + '-toggle').addEventListener('click', () => {
    const open = el(key + '-panel').hidden;
    revealPanel(open ? key : '');
    if (open) (key === 'search' ? search : partners.querySelector('input:checked'))?.focus();
  });
}
function closePanel() {
  const trigger = document.querySelector('#catalog-actions [aria-expanded="true"]');
  if (trigger) { revealPanel(''); trigger.focus(); }
}
form.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.preventDefault(); closePanel();
});
types.addEventListener('click', event => {
  const link = event.target.closest('a[data-kind]');
  if (!ready || !link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault(); kind = link.dataset.kind; revealPanel(''); updateFiltersUrl(); filterEntries();
});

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
  const caption = node('div', undefined, 'catalog-card-caption'); caption.append(node('h3', primary.title));
  if (prices.size === 1 && primary.price) caption.append(node('p', primary.price, 'catalog-price'));
  a.append(stage, caption, node('p', names, 'catalog-source-name'));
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
  const terms = searchText(search.value).split(' ').filter(Boolean);
  filtered = [];
  for (const listings of groups.values()) {
    const candidates = source ? listings.filter(entry => entry.source.id === source) : listings;
    const primary = candidates.find(entry => (!kind || entry.kind === kind) && terms.every(term => entry.search.includes(term)));
    if (primary) filtered.push({primary, listings: candidates});
  }
  grid.replaceChildren(); shown = 0; appendBatch();
  message.textContent = [partial && copy.partial, !filtered.length && copy.empty].filter(Boolean).join(' ');
  renderControls();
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
  for (const button of el('gallery-thumbs').children) button.setAttribute('aria-pressed', String(Number(button.dataset.photo) === currentPhoto));
  const strip = el('gallery-thumbs'), selected = strip.children[currentPhoto];
  if (selected) {
    const delta = selected.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    if (delta < 0 || delta + selected.offsetWidth > strip.clientWidth) strip.scrollLeft += delta - 10;
  }
}
function renderThumbnails() {
  const strip = el('gallery-thumbs'); strip.replaceChildren(); strip.hidden = photos.length < 2;
  if (strip.hidden) return;
  for (const [i, photo] of photos.entries()) {
    const button = node('button'), img = node('img'); button.type = 'button'; button.dataset.photo = i;
    button.setAttribute('aria-label', copy.images + ' · ' + template(copy.imageCount, {n: i + 1, total: photos.length}));
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      if (photo.original && img.src !== photo.original) img.src = photo.original;
      else button.replaceChildren(node('span', number.format(i + 1)));
    });
    img.src = photo.src; button.append(img); strip.append(button);
  }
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
  el('detail-credit').textContent = [...new Set(listings.map(entry => entry.source.name))].join(' · ');
  const facts = el('detail-facts'); facts.replaceChildren();
  const stoneSpecs = primary.row.specifications?.Diamonds || primary.row.specifications?.Gemstones;
  for (const [label, value] of [[copy.brand, primary.row.brand], [copy.categoryDetail, primary.row.category || copy[primary.kind]],
    [copy.material, primary.row.material], [copy.stones, stoneSpecs ? '' : primary.row.stones], [copy.sku, primary.row.sku]]) {
    if (!text(value) || (label === copy.brand && text(value) === primary.source.name)) continue;
    fact(facts, label, text(value));
  }
  showSpecifications(primary, listings.length > 1);
  const sellers = el('detail-sellers'); sellers.replaceChildren();
  const single = listings.length === 1;
  sellers.classList.toggle('single-listing', single);
  el('detail-sellers-title').hidden = single;
  for (const entry of listings) {
    const li = node('li');
    if (!single || !entry.url) li.append(node('strong', entry.source.name));
    if (entry.price) li.append(node('p', copy.sourcePrice + ' · ' + entry.price, 'catalog-seller-price'));
    if (entry.url) li.append(linkTo(entry.url, single ? copy.viewAt.replace('{name}', () => entry.source.name) : copy.visit, 'catalog-seller-actions'));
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
  renderThumbnails();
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
  kind = kinds.includes(params.get('kind')) ? params.get('kind') : '';
  source = sources.some(source => source.id === params.get('source')) ? params.get('source') : '';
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
    partners.replaceChildren();
    for (const item of [{name: copy.allSources, id: ''}, ...sources]) {
      const label = node('label'), radio = node('input');
      radio.type = 'radio'; radio.name = 'partner'; radio.value = item.id;
      label.append(radio, node('span', item.name)); partners.append(label);
    }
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
    form.hidden = el('catalog-actions').hidden = false;
    openLinkedSearch();
  } catch {
    message.textContent = copy.loadError; retry.hidden = false;
    const params = new URLSearchParams(location.search);
    const unfiltered = ['q', 'source', 'kind', 'item'].every(field => !params.get(field));
    grid.replaceChildren(...(unfiltered ? previewCards : [])); more.hidden = true;
  } finally { form.removeAttribute('aria-busy'); }
}

form.addEventListener('submit', e => { e.preventDefault(); closePanel(); });
form.addEventListener('input', event => {
  if (ready) {
    if (event.target.name === 'partner') source = event.target.value;
    updateFiltersUrl(); filterEntries();
  }
  else if (event.target === search) {
    const url = new URL(location.href);
    if (search.value) url.searchParams.set('q', search.value); else url.searchParams.delete('q');
    history.replaceState(null, '', url); refreshLanguages();
  }
});
el('catalog-reset').addEventListener('click', () => {
  search.value = source = kind = ''; updateFiltersUrl(); filterEntries();
  revealPanel(''); types.querySelector('a').focus();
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
el('gallery-thumbs').addEventListener('click', event => {
  const button = event.target.closest('button[data-photo]');
  if (button) displayPhoto(Number(button.dataset.photo));
});
dialog.addEventListener('keydown', e => {
  if (photos.length < 2 || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); displayPhoto(currentPhoto + (e.key === 'ArrowRight' ? 1 : -1));
  if (el('gallery-thumbs').contains(document.activeElement)) el('gallery-thumbs').children[currentPhoto]?.focus();
});
window.addEventListener('popstate', () => {
  if (!ready) return;
  openedFromGrid = Boolean(history.state?.catalogItem); syncItem();
});
load();
