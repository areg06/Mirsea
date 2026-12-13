import { assetUrl, language, localLink } from './studio.js';
import { catalogCards, catalogCopy, catalogCount, catalogFilters, catalogLink, catalogOptions, catalogSelection } from './catalog-copy.js';

const copy = catalogCopy[language], base = localLink('/catalog.html');
const panel = document.getElementById('catalog-search-box'), search = document.getElementById('catalog-search');
const form = document.getElementById('catalog-form'), searchKind = document.getElementById('search-kind');
const refinements = document.getElementById('catalog-refinements'), metal = document.getElementById('catalog-metal');
const designForm = document.getElementById('catalog-form-factor'), item = document.getElementById('search-item');
const types = document.getElementById('catalog-kind'), reset = document.getElementById('catalog-reset');
const grid = document.getElementById('catalog-grid'), status = document.getElementById('catalog-status');
let selection, editingSearch = false;

document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.description;
for (const element of document.querySelectorAll('[data-c]')) element.textContent = copy[element.dataset.c];
types.setAttribute('aria-label', copy.type);
search.placeholder = copy.hint;

function syncLanguageLinks() {
  const hash = ['#catalog-search', '#kind-all', '#kind-ring', '#kind-pendant'].includes(location.hash) ? location.hash : '';
  for (const option of document.querySelectorAll('.language-option')) {
    option.href = catalogLink(localLink('/catalog.html', option.hreflang), selection, hash);
  }
}
function openSearch() {
  if (location.hash !== '#catalog-search') return;
  panel.open = true;
  search.focus();
}

function render(preserveSearch = false) {
  const params = new URLSearchParams(location.search);
  selection = catalogSelection(language, params);
  if (!preserveSearch) search.value = selection.q;
  searchKind.value = selection.kind; searchKind.disabled = !selection.kind;
  item.value = selection.item; item.disabled = !selection.item;
  metal.innerHTML = catalogOptions(copy, selection, 'metal', language);
  designForm.innerHTML = catalogOptions(copy, selection, 'form', language);
  const advanced = Number(Boolean(selection.metal)) + Number(Boolean(selection.form));
  document.getElementById('catalog-active').textContent = advanced ? ' (' + advanced + ')' : '';
  reset.hidden = !selection.q && !selection.kind && !selection.item && !advanced;
  reset.href = base;
  if (selection.q) panel.open = true;
  // Update navigation in place so keyboard focus stays on the selected type.
  if (!types.children.length) types.innerHTML = catalogFilters(copy, selection, base);
  for (const a of types.children) {
    const kind = a.dataset.kind;
    a.href = catalogLink(base, {...selection, kind});
    if (kind === selection.kind) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    const n = document.createElement('span'); n.className = 'facet-count'; n.textContent = selection.counts.kind[kind];
    a.replaceChildren(document.createTextNode((kind ? copy[kind] : copy.all) + ' '), n);
  }
  grid.innerHTML = catalogCards(selection.results,
    id => localLink('/piece.html?id=' + id), id => assetUrl('assets/' + id + '.webp'));
  status.textContent = selection.results.length ? '' : copy.empty;
  document.getElementById('catalog-count').textContent = catalogCount(language, selection.results.length);
  syncLanguageLinks();
}
function changeFilters(values, preserveSearch = false) {
  const target = catalogLink(base, values);
  if (new URL(target, location.href).href !== location.href) {
    if (preserveSearch && editingSearch) history.replaceState(null, '', target);
    else history.pushState(null, '', target);
  }
  editingSearch = preserveSearch;
  render(preserveSearch);
}
form.addEventListener('submit', event => {
  event.preventDefault(); changeFilters({...selection, q: search.value, metal: metal.value, form: designForm.value});
  if (event.submitter?.closest('#catalog-refinements')) {
    refinements.open = false;
    refinements.querySelector('summary').focus();
  }
});
search.addEventListener('input', () => {
  // Leave the native editing selection and any unfinished composition alone.
  changeFilters({...selection, q: search.value}, true);
});
search.addEventListener('blur', () => { editingSearch = false; });
for (const field of [metal, designForm]) {
  field.addEventListener('change', () => changeFilters({...selection, metal: metal.value, form: designForm.value}));
}
types.addEventListener('click', event => {
  const link = event.target.closest('a[data-kind]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); changeFilters({...selection, kind: link.dataset.kind});
});
reset.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); changeFilters({});
  types.querySelector('a').focus();
});
panel.addEventListener('toggle', () => { if (panel.open) search.focus(); });
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault(); panel.open = false; panel.querySelector('summary').focus();
  }
});
document.getElementById('studio-header').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || link.hash !== '#catalog-search' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.replaceState(history.state, '', catalogLink(base, selection, '#catalog-search'));
  syncLanguageLinks(); openSearch();
});
function restore() {
  editingSearch = false; render();
  refinements.open = Boolean(selection.metal || selection.form);
  openSearch();
}
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', () => { syncLanguageLinks(); openSearch(); });
restore();
