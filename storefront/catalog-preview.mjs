import { catalogCards, catalogCopy, catalogCount, catalogFilters, catalogLink, catalogOptions, catalogSelection } from './public/catalog-copy.js';
import { escapeHtml } from './public/html.js';
import { normalizeLanguage, supportedLanguages } from './public/locales.js';
import { renderStudioFooter, renderStudioHeader } from './public/studio-nav.js';

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

// A static host cannot evaluate GET queries. With scripts off, native selects
// and CSS can still filter every card because the complete collection is in the HTML.
function staticFilters(copy, selection, language) {
  const fields = ['kind', 'metal', 'form'];
  const names = {kind: copy.type, metal: copy.metal, form: copy.form};
  const controls = fields.map(key => '<label>' + escapeHtml(names[key]) +
    '<select id="native-' + key + '">' + catalogOptions(copy, selection, key, language, false) + '</select></label>').join('');
  const rules = [];
  for (const key of fields) {
    for (const value of Object.keys(selection.counts[key]).filter(Boolean)) {
      rules.push('.catalog-page:has(#native-' + key + ' option[value="' + value + '"]:checked) #catalog-grid li:not([data-' +
        key + '="' + value + '"]){display:none}');
    }
  }
  const hasMatch = selection.results.map(study => {
    const values = {kind: study.type, metal: study.metal, form: study.designForm};
    return '.catalog-page' + fields.map(key => ':has(#native-' + key + ' :is(option[value=""],option[value="' +
      values[key] + '"]):checked)').join('') + ' .catalog-native-empty';
  });
  if (hasMatch.length) rules.push(hasMatch.join(',') + '{display:none}');
  return '<noscript><style>.catalog-index,.catalog-meta,#catalog-form{display:none}' + rules.join('') + '</style>' +
    '<form class="catalog-facets catalog-native-facets">' + controls + '<button type="reset">' + escapeHtml(copy.reset) +
    '</button></form><p class="catalog-native-empty catalog-find">' + escapeHtml(copy.empty) + '</p></noscript>';
}

export function renderCatalogPreview(template, {language = 'en', params, siteUrl, assetOrigin, catalogOnly = false,
  languageLink = code => localizedPath('/catalog.html', code),
  studyLink = (id, code) => localizedPath('/piece.html?id=' + id, code)} = {}) {
  language = normalizeLanguage(language);
  const copy = catalogCopy[language], selection = catalogSelection(language, params || new URLSearchParams());
  const base = languageLink(language), title = copy.title + ' · Mirséa';
  const links = {catalogOnly, link: path => localizedPath(path, language), logoUrl: '/assets/wordmark.svg',
    languageLink: code => catalogLink(languageLink(code), selection)};
  const cards = catalogCards(selection.results, id => studyLink(id, language), id => '/assets/' + id + '.webp');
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
  const advanced = Number(Boolean(selection.metal)) + Number(Boolean(selection.form));
  const filtered = Boolean(selection.q || selection.kind || selection.item || advanced);
  const staticFallback = params ? '' : '<noscript><p class="catalog-find">' + escapeHtml(copy.find) + '</p></noscript>';
  const hiddenLocale = new URL(base, 'https://studio.invalid').searchParams.get('lang');
  return template.replace(/<html lang="[^"]*"/, '<html lang="' + language + '"')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + escapeHtml(copy.description) + '">')
    .replace(/(\bdata-c="(\w+)"[^>]*>)([^<]*)/g, (match, opening, key) => Object.hasOwn(copy, key) ? opening + escapeHtml(copy[key]) : match)
    .replace('id="catalog-search-box"', 'id="catalog-search-box"' + (selection.q ? ' open' : ''))
    .replace('id="catalog-form"', () => 'id="catalog-form" action="' + escapeHtml(base.split('?')[0]) + '"')
    .replace('placeholder="Name, metal or finish"', () => 'placeholder="' + escapeHtml(copy.hint) + '" value="' + escapeHtml(selection.q) + '"')
    .replace('id="search-kind" disabled', () => selection.kind ? 'id="search-kind" value="' + selection.kind + '"' : 'id="search-kind" disabled')
    .replace('id="search-item" disabled', () => selection.item ? 'id="search-item" value="' + escapeHtml(selection.item) + '"' : 'id="search-item" disabled')
    .replace('id="search-language" disabled', () => hiddenLocale ? 'id="search-language" value="' + escapeHtml(hiddenLocale) + '"' : 'id="search-language" disabled')
    .replace('<!--static-search-fallback-->', () => staticFallback)
    .replace('<!--static-filter-fallback-->', () => params ? '' : staticFilters(copy, selection, language))
    .replace('<nav id="catalog-kind" aria-label="Jewelry type"></nav>', () => '<nav id="catalog-kind" aria-label="' + escapeHtml(copy.type) + '">' + catalogFilters(copy, selection, base) + '</nav>')
    .replace(/(<select id="catalog-metal"[^>]*>)<\/select>/, (_, tag) => tag + catalogOptions(copy, selection, 'metal', language) + '</select>')
    .replace(/(<select id="catalog-form-factor"[^>]*>)<\/select>/, (_, tag) => tag + catalogOptions(copy, selection, 'form', language) + '</select>')
    .replace('id="catalog-refinements"', 'id="catalog-refinements"' + (advanced ? ' open' : ''))
    .replace('<span id="catalog-active"></span>', '<span id="catalog-active">' + (advanced ? ' (' + advanced + ')' : '') + '</span>')
    .replace('<p id="catalog-count" role="status"></p>', () => '<p id="catalog-count" role="status">' + escapeHtml(catalogCount(language, selection.results.length)) + '</p>')
    .replace('id="catalog-reset" href="/catalog.html" hidden', () => 'id="catalog-reset" href="' + escapeHtml(base) + '"' + (filtered ? '' : ' hidden'))
    .replace('<p id="catalog-status" role="status"></p>', () => '<p id="catalog-status" role="status">' + (cards ? '' : escapeHtml(copy.empty)) + '</p>')
    .replace('<ul id="catalog-grid" class="catalog-grid"></ul>', () => '<ul id="catalog-grid" class="catalog-grid">' + cards + '</ul>')
    .replace('<header id="studio-header"></header>', () => '<header id="studio-header">' + renderStudioHeader(language, links) + '</header>')
    .replace('<footer id="studio-footer"></footer>', () => '<footer id="studio-footer">' + renderStudioFooter(language, links) + '</footer>')
    .replace('</head>', () => metadata.join('\n') + '\n</head>');
}
