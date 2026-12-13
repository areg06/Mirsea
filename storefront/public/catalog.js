import { assetUrl, language, localLink } from './studio.js';
import { observeProductImages, releaseProductImages, retryProductImage, setProductImageAlternates } from './product-image.js';
import { catalogIndexFile, catalogPageFile } from './pages-paths.js';
import { catalogCardKey, catalogCards, catalogCopy, catalogPhoto, catalogCount, catalogFilters, catalogLink, catalogOptions, catalogSelection,
  pagination } from './catalog-copy.js';

const copy = catalogCopy[language], base = localLink('/catalog.html');
const pages = Boolean(document.documentElement.dataset.pagesBase);
const el = id => document.getElementById(id);
const panel = el('catalog-search-box'), search = el('catalog-search'), form = el('catalog-form');
const fields = {metal: el('catalog-metal'), stone: el('catalog-stone'), form: el('catalog-form-factor')};
const refinements = el('catalog-refinements'), types = el('catalog-kind'), reset = el('catalog-reset');
const grid = el('catalog-grid'), pager = el('catalog-pagination'), error = el('catalog-error');
let products, selection, editingSearch = false;
const configuredAlternates = new WeakMap();
const destinations = {
  studyLink: id => localLink('/piece.html?id=' + encodeURIComponent(id)),
  productLink: id => localLink('/product.html?id=' + encodeURIComponent(id)),
  imageLink: assetUrl, copy
};

function currentPage() {
  const match = pages && /\/catalog\/pages\/[a-z]+\/(\d+)\.html$/.exec(location.pathname);
  return match ? Number(match[1]) : 1;
}
function address(values, destinationLanguage = language, hash = '') {
  const filtered = Boolean(values.q || values.item || values.kind || values.metal || values.stone || values.form);
  if (pages && !filtered && values.page > 1) return localLink('/' + catalogPageFile(destinationLanguage, values.page), destinationLanguage) + hash;
  return catalogLink(localLink('/catalog.html', destinationLanguage), values, hash);
}
function syncLanguageLinks() {
  const hash = location.hash === '#catalog-search' ? location.hash : '';
  for (const option of document.querySelectorAll('.language-option')) option.href = address(selection, option.hreflang, hash);
}
function openSearch() {
  if (location.hash !== '#catalog-search') return;
  panel.open = true; search.focus();
}
function configureAlternate(frame, photo) {
  const alternate = catalogPhoto(photo, assetUrl);
  if (!alternate || configuredAlternates.get(frame) === alternate) return;
  setProductImageAlternates(frame, [alternate]);
  configuredAlternates.set(frame, alternate);
}
function observeCards(root) {
  for (const frame of root.querySelectorAll('[data-catalog-alternate]')) configureAlternate(frame, frame.dataset.catalogAlternate);
  observeProductImages(root);
}
grid.addEventListener('click', event => {
  const retry = event.target.closest('button[data-catalog-image-retry]');
  if (!retry) return;
  const card = retry.closest('li');
  if (retry === document.activeElement) card.querySelector('.piece-card').focus({preventScroll:true});
  retryProductImage(card.querySelector('[data-product-image]'));
});
observeCards(grid);

// Keep matching SSR and filtered tiles connected. Replacing their images on each
// keystroke can cancel an in-flight download or discard a visitor’s retry.
function updateCards(rows) {
  const keyed = new Map(), wanted = new Set(rows.map(catalogCardKey));
  for (const card of Array.from(grid.children)) {
    const key = card.dataset.catalogKey;
    if (wanted.has(key)) keyed.set(key, card);
    else {
      releaseProductImages(card);
      card.remove();
    }
  }
  const missing = rows.filter(row => !keyed.has(catalogCardKey(row)));
  const added = [];
  if (missing.length) {
    const template = document.createElement('template');
    template.innerHTML = catalogCards(missing, destinations);
    for (const card of template.content.children) {
      added.push(card);
      keyed.set(card.dataset.catalogKey, card);
    }
  }
  rows.forEach((row, position) => {
    const card = keyed.get(catalogCardKey(row));
    const current = grid.children[position];
    if (card !== current) grid.insertBefore(card, current || null);
    if (row.alternatePhoto) configureAlternate(card.querySelector('[data-product-image]'), row.alternatePhoto);
  });
  for (const card of added) observeCards(card);
}
function render(preserveSearch = false) {
  selection = catalogSelection(language, new URLSearchParams(location.search), products, currentPage());
  if (!preserveSearch) search.value = selection.q;
  for (const [key, hidden] of [['kind', el('search-kind')], ['item', el('search-item')]]) {
    hidden.value = selection[key]; hidden.disabled = !selection[key];
  }
  for (const [key, control] of Object.entries(fields)) control.innerHTML = catalogOptions(copy, selection, key, language);
  const advanced = Object.keys(fields).filter(key => selection[key]).length;
  el('catalog-active').textContent = advanced ? ' (' + advanced + ')' : '';
  reset.hidden = !selection.filtered; reset.href = base;
  if (selection.q) panel.open = true;
  const previousType = types.contains(document.activeElement) ? document.activeElement.dataset.kind : null;
  types.innerHTML = catalogFilters(copy, selection, base);
  if (previousType != null) Array.from(types.children).find(link => link.dataset.kind === previousType)?.focus({preventScroll:true});
  updateCards(selection.visible);
  el('catalog-status').textContent = selection.results.length ? '' : copy.empty;
  el('catalog-count').textContent = catalogCount(language, selection.results.length);
  pager.innerHTML = pagination(copy, selection, page => address({...selection, page}), language);
  syncLanguageLinks();
}
function change(values, typing = false) {
  const href = address(values);
  if (new URL(href, location.href).href !== location.href) {
    if (typing && editingSearch) history.replaceState(null, '', href);
    else history.pushState(null, '', href);
  }
  editingSearch = typing; render(typing);
}
function normalClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
form.addEventListener('submit', event => {
  if (!selection) return;
  event.preventDefault();
  const values = Object.fromEntries(Object.entries(fields).map(([key, control]) => [key, control.value]));
  change({...selection, ...values, q: search.value, page: 1});
  if (event.submitter?.closest('#catalog-refinements')) {
    refinements.open = false; refinements.querySelector('summary').focus();
  }
});
search.addEventListener('input', () => { if (selection) change({...selection, q: search.value, page: 1}, true); });
search.addEventListener('blur', () => { editingSearch = false; });
for (const [key, field] of Object.entries(fields)) {
  field.addEventListener('change', () => { if (selection) change({...selection, [key]: field.value, page: 1}); });
}
types.addEventListener('click', event => {
  const link = event.target.closest('a[data-kind]');
  if (!link || !selection || !normalClick(event)) return;
  event.preventDefault(); change({...selection, kind: link.dataset.kind, page: 1});
});
reset.addEventListener('click', event => {
  if (!selection || !normalClick(event)) return;
  event.preventDefault(); change({}); types.querySelector('a').focus();
});
pager.addEventListener('click', event => {
  const link = event.target.closest('a[data-page]');
  if (!selection || !link || !normalClick(event)) return;
  event.preventDefault(); change({...selection, page: Number(link.dataset.page)});
  el('catalog-results-title').focus(); grid.scrollIntoView({block: 'start'});
});
panel.addEventListener('toggle', () => { if (panel.open) search.focus(); });
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); panel.open = false; panel.querySelector('summary').focus(); }
});
el('studio-header').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link?.hash !== '#catalog-search' || !normalClick(event)) return;
  event.preventDefault();
  const target = new URL(location.href); target.hash = 'catalog-search';
  history.replaceState(history.state, '', target); if (selection) syncLanguageLinks(); openSearch();
});
function restore() {
  if (!products) return;
  editingSearch = false; render(); refinements.open = Object.keys(fields).some(key => selection[key]); openSearch();
}
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', () => { if (selection) syncLanguageLinks(); openSearch(); });

async function readCatalogFile(file) {
  const response = await fetch(new URL('catalog-data/' + file, import.meta.url));
  if (!response.ok) throw new Error('Catalog data is unavailable.');
  return response.json();
}
async function restoreLegacyProduct() {
  const key = new URLSearchParams(location.search).get('item');
  if (!key?.includes('/') || key.length > 160 || !globalThis.crypto?.subtle) return false;
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    const hashed = Array.from(new Uint8Array(digest).subarray(0, 12), item => item.toString(16).padStart(2, '0')).join('');
    const aliases = await readCatalogFile('aliases.json');
    if (!/^m-[a-f\d]+$/.test(aliases[hashed])) return false;
    location.replace(destinations.productLink(aliases[hashed])); return true;
  } catch { return false; }
}
async function load() {
  error.hidden = true;
  try {
    if (await restoreLegacyProduct()) return;
    const initialQuery = search.value;
    const records = await readCatalogFile('products.json');
    if (!Array.isArray(records)) throw new Error('The catalog must contain product records.');
    products = records;
    const typed = search.value; restore();
    if (typed !== initialQuery) { search.value = typed; change({...selection, q: typed, page: 1}, true); }
  } catch {
    // Keep native SSR cards and pagination reachable if the client fetch fails.
    error.hidden = false;
    const native = error.querySelector('a');
    if (native && pages) { native.href = localLink('/' + catalogIndexFile(language)); native.hidden = false; }
  }
}
el('catalog-retry').addEventListener('click', load);
document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.description;
for (const element of document.querySelectorAll('[data-c]')) element.textContent = copy[element.dataset.c];
types.setAttribute('aria-label', copy.type); pager.setAttribute('aria-label', copy.pagination);
search.placeholder = copy.hint; openSearch(); load();
