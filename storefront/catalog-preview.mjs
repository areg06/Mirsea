import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogCopy, formatCatalogPrice } from './public/catalog-copy.js';
import { escapeHtml } from './public/html.js';
import { normalizeLanguage, supportedLanguages } from './public/locales.js';
import { renderStudioHeader, renderStudioFooter } from './public/studio-nav.js';

const defaultLimit = 12;
const filters = ['q', 'source', 'kind', 'item'];
const noScript = {
  en: 'Open a piece below to visit its original listing. Enable JavaScript to search and filter the full catalog.',
  hy: 'Բացեք զարդը՝ գործընկերոջ կայքում այն դիտելու համար։ Ամբողջ կատալոգում որոնելու և զտիչներից օգտվելու համար միացրեք JavaScript-ը։',
  ka: 'სამკაულის გვერდის სანახავად აირჩიეთ ნამუშევარი. მთელ კატალოგში ძიებისა და ფილტრაციისთვის ჩართეთ JavaScript.',
  ru: 'Выберите украшение, чтобы открыть его в магазине. Включите JavaScript для поиска и фильтрации по всему каталогу.'
};

function secureUrl(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function cover(row) {
  for (const path of row.photos || []) {
    if (typeof path !== 'string') continue;
    if (/^photos\/[\w./-]+$/.test(path) && path.split('/').every(part => part && !part.startsWith('.'))) return path;
    const url = secureUrl(path);
    if (url) return url;
  }
  return (row.images || []).map(secureUrl).find(Boolean) || '';
}

// Interleave partners in the same order as the client. Collect all listings of
// the selected pieces so relative prices and partner credits agree on first paint.
function selectCards(sources, lists) {
  const cards = new Map();
  const lengths = lists.map(list => list.length);
  for (let i = 0; i < Math.max(0, ...lengths); i++) {
    for (const [sourceIndex, list] of lists.entries()) {
      const row = list[i];
      if (!row?.id || !row.title) continue;
      const source = sources[sourceIndex];
      const key = row.group ? 'shared:' + row.group : source.id + '/' + row.id;
      const url = secureUrl(row.url);
      if (!url) continue;
      if (!cards.has(key)) {
        if (cards.size === defaultLimit) continue;
        cards.set(key, {title: row.title, photo: '', listings: []});
      }
      const card = cards.get(key);
      if (!card.photo) card.photo = cover(row);
      if (!card.listings.some(listing => listing.url === url)) {
        card.listings.push({name: source.name, url, price: row.price, currency: row.currency, currencySymbol: row.currencySymbol});
      }
    }
  }
  return [...cards.values()];
}

export async function loadCatalogPreview(directory) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(directory, 'index.json'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const sources = manifest.sources;
  if (!Array.isArray(sources) || sources.some(source => !source?.id || !source.name || !/^[\w-]+\.json$/.test(source.file))) {
    throw new Error('Invalid catalog source manifest');
  }
  const lists = await Promise.all(sources.map(async source => {
    const list = JSON.parse(await readFile(join(directory, source.file), 'utf8'));
    if (!Array.isArray(list)) throw new Error('Invalid catalog list: ' + source.file);
    return list;
  }));
  return selectCards(sources, lists);
}

function previewCard(card, language, assetBase) {
  const copy = catalogCopy[language];
  const [primary] = card.listings;
  const photo = card.photo.startsWith('photos/') ? assetBase.replace(/\/$/, '') + '/' + card.photo : card.photo;
  const stage = photo
    ? '<div class="catalog-stage"><img src="' + escapeHtml(photo) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>'
    : '<div class="catalog-stage missing"><span>' + escapeHtml(copy.noPhoto) + '</span></div>';
  const sellers = card.listings.map(item => '<a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.name) + '</a>');
  const prices = new Set(card.listings.map(row => JSON.stringify([row.currency || row.currencySymbol || '', formatCatalogPrice(row, language)])));
  const price = prices.size === 1 ? formatCatalogPrice(primary, language) : '';
  const caption = '<div class="catalog-card-caption"><h3>' + escapeHtml(card.title) + '</h3>' +
    (price ? '<p class="catalog-price">' + escapeHtml(price) + '</p>' : '') + '</div>';
  return '<li data-catalog-preview><div class="catalog-card"><a href="' + escapeHtml(primary.url) + '">' + stage +
    caption + '</a><p class="catalog-source-name">' + escapeHtml(copy.source) + ' · ' +
    sellers.join(' · ') + '</p></div></li>';
}

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

export function renderCatalogPreview(template, {catalogData = [], language = 'en', assetBase = '/catalog-data/',
  siteUrl, assetOrigin, params, catalogOnly = false, languageLink = code => localizedPath('/catalog.html', code)} = {}) {
  language = normalizeLanguage(language);
  const copy = catalogCopy[language];
  const navigation = {catalogOnly, link: path => localizedPath(path, language), logoUrl: '/assets/wordmark.svg', languageLink};
  const filtered = params && filters.some(key => params.get(key));
  const cards = filtered ? '' : catalogData.map(card => previewCard(card, language, assetBase)).join('');
  const fallback = filtered
    ? '<a href="' + escapeHtml(navigation.link('/catalog.html')) + '">' + escapeHtml(copy.title) + '</a>'
    : escapeHtml(cards ? noScript[language] : copy.loadError);
  const title = copy.title + ' · Mirséa';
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
  if (assetOrigin) metadata.push('<meta property="og:image" content="' + escapeHtml(assetOrigin.replace(/\/$/, '') + '/assets/soft-edge-detail.webp') + '">');
  if (!params && cards) {
    // A static host has one HTML file for every query. Hide its default cards
    // before first paint when the browser is opening a filtered or product URL.
    metadata.push('<style>html[data-catalog-route] [data-catalog-preview]{display:none}</style>',
      '<script>if (["q","source","kind","item"].some(key => new URLSearchParams(location.search).get(key))) document.documentElement.setAttribute("data-catalog-route","")</script>');
  }
  return template.replace(/<html lang="[^"]*"/, '<html lang="' + language + '"')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + escapeHtml(copy.description) + '">')
    .replace(/(\bdata-c="(\w+)"[^>]*>)([^<]*)/g, (match, opening, key) => Object.hasOwn(copy, key) ? opening + escapeHtml(copy[key]) : match)
    .replace(/<[^<>]+\bdata-aria-c="(\w+)"[^<>]*>/g, (tag, key) => Object.hasOwn(copy, key)
      ? tag.replace(/\baria-label="[^"]*"/, () => 'aria-label="' + escapeHtml(copy[key]) + '"') : tag)
    .replace(/<noscript><p>[^<]*<\/p><\/noscript>/, () => '<noscript><p>' + fallback + '</p></noscript>')
    .replace('<header id="studio-header"></header>', () => '<header id="studio-header">' + renderStudioHeader(language, navigation) + '</header>')
    .replace('<footer id="studio-footer"></footer>', () => '<footer id="studio-footer">' + renderStudioFooter(language, navigation) + '</footer>')
    .replace(/(<ul\b[^>]*\bid="catalog-grid"[^>]*>)\s*<\/ul>/, (_, start) => start + cards + '</ul>')
    .replace('</head>', () => metadata.join('\n') + '\n</head>');
}
