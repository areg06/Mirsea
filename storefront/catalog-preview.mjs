import { cardAttributes, catalogCards, catalogCopy, catalogCount, catalogFacets, catalogFilters, catalogLink,
  catalogOptions, catalogSelection, pagination } from './public/catalog-copy.js';
import { escapeHtml } from './public/html.js';
import { normalizeLanguage, supportedLanguages } from './public/locales.js';
import { renderStudioFooter, renderStudioHeader } from './public/studio-nav.js';

export { catalogPageSize } from './public/catalog-copy.js';

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

// All titles are present in this separate light index. Native selectors intersect
// the factual tags while ordinary links open each full product document.
function renderNativeIndex(copy, selection, language, links, gridLink) {
  const fields = {kind: copy.type, metal: copy.metal, stone: copy.stone, form: copy.form};
  const controls = Object.entries(fields).map(([key, label]) => '<label>' + escapeHtml(label) +
    '<select id="native-' + key + '">' + catalogOptions(copy, selection, key, language, false) + '</select></label>').join('');
  const rules = [];
  for (const [key, values] of Object.entries(catalogFacets)) {
    for (const value of Object.keys(values).filter(Boolean)) {
      rules.push('.catalog-page:has(#native-' + key + ' option[value="' + value + '"]:checked) #catalog-native-list li:not([data-' +
        key + '~="' + value + '"]){display:none}');
    }
  }
  const combinations = new Set();
  const items = selection.results.map(row => {
    const selector = '.catalog-page' + Object.keys(fields).map(key => {
      const options = ['', ...row.tags[key]].map(value => 'option[value="' + value + '"]').join(',');
      return ':has(#native-' + key + ' :is(' + options + '):checked)';
    }).join('');
    combinations.add(selector + ' .catalog-native-empty');
    const url = (row.study ? links.studyLink : links.productLink)(row.id);
    return '<li' + cardAttributes(row) + '><a href="' + escapeHtml(url) + '">' + escapeHtml(row.name) +
      (row.sku ? ' <small>' + escapeHtml(row.sku) + '</small>' : '') + '</a></li>';
  });
  if (combinations.size) rules.push([...combinations].join(',') + '{display:none}');
  return '<main id="main" class="catalog-page catalog-native section-wrap"><style>' + rules.join('') + '</style>' +
    '<header class="catalog-heading"><h1>' + escapeHtml(copy.indexTitle) + '</h1><a href="' + escapeHtml(gridLink) + '">' +
    escapeHtml(copy.grid) + '</a></header><p class="catalog-find">' + escapeHtml(copy.find) + '</p>' +
    '<form class="catalog-facets catalog-native-facets">' + controls + '<button type="reset">' + escapeHtml(copy.reset) +
    '</button></form><p class="catalog-native-empty">' + escapeHtml(copy.empty) + '</p><ul id="catalog-native-list">' + items.join('') + '</ul></main>';
}

export function renderCatalogPreview(template, {language = 'en', params, siteUrl, assetOrigin, catalogOnly = false,
  products, staticPage = 1, nativeIndex = false, pageLink,
  languageLink = code => localizedPath('/catalog.html', code),
  studyLink = (id, code) => localizedPath('/piece.html?id=' + encodeURIComponent(id), code),
  productLink = (id, code) => localizedPath('/product.html?id=' + encodeURIComponent(id), code),
  browseLink = code => '/catalog/browse-' + code + '.html'} = {}) {
  language = normalizeLanguage(language);
  const query = params || new URLSearchParams(), copy = catalogCopy[language];
  const selection = catalogSelection(language, query, products, staticPage);
  const base = pageLink ? pageLink(1, language) : languageLink(language);
  const title = (nativeIndex ? copy.indexTitle : copy.title) + ' · Mirséa';
  const links = {catalogOnly, link: path => localizedPath(path, language), logoUrl: '/assets/wordmark.svg',
    languageLink: code => params ? catalogLink(languageLink(code), selection) : languageLink(code)};
  const destinations = {studyLink: id => studyLink(id, language), productLink: id => productLink(id, language),
    imageLink: file => '/' + file, copy};
  const pageHref = page => !params && pageLink ? pageLink(page, language) : catalogLink(base, {...selection, page});
  const metadata = [
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + escapeHtml(title) + '">',
    '<meta property="og:description" content="' + escapeHtml(copy.description) + '">'
  ];
  if (siteUrl) {
    metadata.push('<link rel="canonical" href="' + escapeHtml(siteUrl) + '">', '<meta property="og:url" content="' + escapeHtml(siteUrl) + '">');
    for (const code of [...supportedLanguages, 'x-default']) {
      const href = new URL(languageLink(code === 'x-default' ? 'en' : code), siteUrl).href;
      metadata.push('<link rel="alternate" hreflang="' + code + '" href="' + escapeHtml(href) + '">');
    }
  }
  if (assetOrigin) metadata.push('<meta property="og:image" content="' + escapeHtml(assetOrigin.replace(/\/$/, '') + '/assets/soft-edge.webp') + '">');
  const chrome = template.replace(/<html lang="[^"]*"/, '<html lang="' + language + '"')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + escapeHtml(copy.description) + '">')
    .replace(/(\bdata-c="(\w+)"[^>]*>)([^<]*)/g, (match, opening, key) => Object.hasOwn(copy, key) ? opening + escapeHtml(copy[key]) : match)
    .replace('<header id="studio-header"></header>', () => '<header id="studio-header">' + renderStudioHeader(language, links) + '</header>')
    .replace('<footer id="studio-footer"></footer>', () => '<footer id="studio-footer">' + renderStudioFooter(language, links) + '</footer>')
    .replace('</head>', () => metadata.join('\n') + '\n</head>');
  if (nativeIndex) {
    return chrome.replace('src="/catalog.js"', 'src="/studio.js"')
      .replace(/<main\b[\s\S]*?<\/main>/, () => renderNativeIndex(copy, selection, language, destinations, base));
  }
  const advanced = ['metal', 'stone', 'form'].filter(key => selection[key]).length;
  const fallback = !params ? '<noscript><style>.catalog-index,#catalog-search-box{display:none}</style><p class="catalog-index-link"><a href="' +
    escapeHtml(browseLink(language)) + '">' + escapeHtml(copy.browse) + '</a></p></noscript>' : '';
  const hiddenLocale = new URL(base, 'https://studio.invalid').searchParams.get('lang');
  return chrome.replace('id="catalog-search-box"', 'id="catalog-search-box"' + (selection.q ? ' open' : ''))
    .replace('id="catalog-form"', () => 'id="catalog-form" action="' + escapeHtml(base.split('?')[0]) + '"')
    .replace('placeholder="Name, reference, metal or stone"', () => 'placeholder="' + escapeHtml(copy.hint) + '" value="' + escapeHtml(selection.q) + '"')
    .replace('id="search-kind" disabled', () => selection.kind ? 'id="search-kind" value="' + selection.kind + '"' : 'id="search-kind" disabled')
    .replace('id="search-item" disabled', () => selection.item ? 'id="search-item" value="' + escapeHtml(selection.item) + '"' : 'id="search-item" disabled')
    .replace('id="search-language" disabled', () => hiddenLocale ? 'id="search-language" value="' + escapeHtml(hiddenLocale) + '"' : 'id="search-language" disabled')
    .replace('<!--static-search-fallback-->', '').replace('<!--static-filter-fallback-->', () => fallback)
    .replace('<nav id="catalog-kind" aria-label="Jewelry type"></nav>', () => '<nav id="catalog-kind" aria-label="' + escapeHtml(copy.type) + '">' + catalogFilters(copy, selection, base) + '</nav>')
    .replace(/(<select id="catalog-(metal|stone|form-factor)"[^>]*>)<\/select>/g, (_, tag, key) =>
      tag + catalogOptions(copy, selection, key === 'form-factor' ? 'form' : key, language) + '</select>')
    .replace('id="catalog-refinements"', 'id="catalog-refinements"' + (advanced ? ' open' : ''))
    .replace('<span id="catalog-active"></span>', '<span id="catalog-active">' + (advanced ? ' (' + advanced + ')' : '') + '</span>')
    .replace('<p id="catalog-count" role="status"></p>', () => '<p id="catalog-count" role="status">' + escapeHtml(catalogCount(language, selection.results.length)) + '</p>')
    .replace('id="catalog-reset" href="/catalog.html" hidden', () => 'id="catalog-reset" href="' + escapeHtml(base) + '"' + (selection.filtered ? '' : ' hidden'))
    .replace('<p id="catalog-status" role="status"></p>', () => '<p id="catalog-status" role="status">' + (selection.results.length ? '' : escapeHtml(copy.empty)) + '</p>')
    .replace('<ul id="catalog-grid" class="catalog-grid"></ul>', () => '<ul id="catalog-grid" class="catalog-grid">' + catalogCards(selection.visible, destinations) + '</ul>')
    .replace('<nav id="catalog-pagination" class="catalog-pagination" aria-label="Collection pages"></nav>', () =>
      '<nav id="catalog-pagination" class="catalog-pagination" aria-label="' + escapeHtml(copy.pagination) + '">' + pagination(copy, selection, pageHref, language) + '</nav>');
}
