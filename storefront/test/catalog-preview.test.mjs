import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { renderCatalogPreview } from '../catalog-preview.mjs';
import { catalogCopy } from '../public/catalog-copy.js';
import { getStudies } from '../public/studies.js';

const template = await readFile(new URL('../public/catalog.html', import.meta.url), 'utf8');
const site = 'https://studio.example';
const languages = ['en', 'hy', 'ka', 'ru'];

function cards(html) {
  const list = html.match(/<ul\b[^>]*\bid="catalog-grid"[^>]*>([\s\S]*?)<\/ul>/);
  assert.ok(list, 'catalog results are a native HTML list');
  return Array.from(list[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g), match => match[1]);
}

function links(markup, base = site) {
  return Array.from(markup.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g), match => new URL(match[1].replaceAll('&amp;', '&'), base));
}

function render(language, query = '', options = {}) {
  return renderCatalogPreview(template, {language, params: new URLSearchParams(query), ...options});
}

test('all four languages have native cards for Mirséa’s three studies before JavaScript runs', () => {
  for (const language of languages) {
    const html = render(language);
    const studies = getStudies(language);
    const results = cards(html);
    assert.equal(results.length, 3);
    assert.match(html, new RegExp('<html\\b[^>]*lang="' + language + '"'));
    assert.ok(html.includes('<meta name="description" content="' + catalogCopy[language].description + '">'));
    assert.doesNotMatch(html, /Ti[\s-]?Amo|SofiVa|Your[\s-]?Gold/i);
    for (const study of studies) {
      const result = results.find(markup => markup.includes('<h3>' + study.name + '</h3>'));
      assert.ok(result, 'missing localized study ' + study.id);
      assert.ok(result.includes('src="/assets/' + study.id + '.webp"'));
      assert.ok(result.includes('alt="' + study.alt + '"'));
      assert.ok(result.includes(study.spec));
      assert.doesNotMatch(result, /catalog-price|priceCurrency|[$€£֏₾]\s*\d/);
      const destinations = links(result);
      assert.ok(destinations.length);
      for (const url of destinations) {
        assert.equal(url.origin, site);
        assert.equal(url.pathname, '/piece.html');
        assert.equal(url.searchParams.get('id'), study.id);
        assert.equal(url.searchParams.get('lang') || 'en', language);
      }
    }
  }
});

test('search and jewelry type combine, with a localized empty result and a way back', () => {
  for (const language of languages) {
    const [ring] = getStudies(language);
    const query = new URLSearchParams({q: ring.name, kind: 'ring'});
    const matching = cards(render(language, query));
    assert.equal(matching.length, 1);
    assert.ok(matching[0].includes(ring.name));
    query.set('kind', 'pendant');
    const empty = render(language, query);
    assert.deepEqual(cards(empty), []);
    assert.ok(empty.includes(catalogCopy[language].empty));
    const reset = [...empty.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)]
      .map(match => match[0]).find(anchor => anchor.includes(catalogCopy[language].reset));
    assert.ok(reset, 'empty results offer a reset link without JavaScript');
    assert.doesNotMatch(reset, /<a\b[^>]*\bhidden\b/);
    const [clearUrl] = links(reset);
    assert.equal(clearUrl.pathname, '/catalog.html');
    assert.equal(clearUrl.searchParams.get('lang') || 'en', language);
    assert.ok(!clearUrl.searchParams.has('q') && !clearUrl.searchParams.has('kind'));
  }
});

test('permalinks recognize study IDs and ignore unknown item IDs', () => {
  const selected = cards(render('en', 'item=soft-edge'));
  assert.equal(selected.length, 1);
  assert.ok(selected[0].includes('Soft Edge'));
  const unknown = render('en', 'item=unknown-item');
  assert.deepEqual(cards(unknown), cards(render('en')));
});

test('nested static catalogs honor the study resolver and advertise matching language URLs', () => {
  const root = new URL('/Mirsea/', site);
  const languageLink = language => './' + language + '.html';
  const studyLink = (id, language) => '../studies/' + id + '/' + language + '.html';
  for (const language of languages) {
    const canonical = new URL('catalog/' + language + '.html', root);
    const html = renderCatalogPreview(template, {language, siteUrl: canonical.href, assetOrigin: root.href,
      catalogOnly: true, languageLink, studyLink});
    assert.ok(html.includes('<link rel="canonical" href="' + canonical.href + '">'));
    for (const alternate of [...languages, 'x-default']) {
      const resolved = new URL(languageLink(alternate === 'x-default' ? 'en' : alternate), canonical);
      assert.ok(html.includes('hreflang="' + alternate + '" href="' + resolved.href + '"'));
    }
    for (const study of getStudies(language)) {
      const result = cards(html).find(markup => markup.includes('<h3>' + study.name + '</h3>'));
      assert.ok(result.includes('href="' + studyLink(study.id, language) + '"'));
      assert.equal(links(result, canonical)[0].href, new URL('studies/' + study.id + '/' + language + '.html', root).href);
    }
  }
});

function selectedIds(query, language = 'en') {
  return cards(render(language, query)).map(card => links(card)[0].searchParams.get('id'));
}

function facetOptions(html, selectId) {
  const select = html.match(new RegExp('<select\\b[^>]*\\bid="' + selectId + '"[^>]*>([\\s\\S]*?)</select>'));
  assert.ok(select, selectId + ' is a native select');
  return new Map([...select[1].matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)].map(([, attrs, label]) => {
    const value = attrs.match(/\bvalue="([^"]*)"/)[1];
    return [value, {selected: /\bselected\b/.test(attrs), label}];
  }));
}

test('pictured metal and form combine with type, search and owned study IDs', () => {
  const cases = [
    ['metal=gold', ['soft-edge', 'fold-pendant']],
    ['kind=ring&metal=gold', ['soft-edge']],
    ['kind=ring&metal=silver&form=pair', ['parallel-bands']],
    ['kind=pendant&metal=gold&form=fold', ['fold-pendant']],
    ['metal=silver&form=fold', []],
    ['kind=ring&form=single-band&q=edge&item=soft-edge', ['soft-edge']],
    ['metal=silver&form=pair&q=edge', []],
    ['metal=gold&form=single-band&item=parallel-bands', []]
  ];
  for (const [query, expected] of cases) assert.deepEqual(selectedIds(query), expected, query);
});

test('native form state and language links preserve active facets', () => {
  const study = getStudies('hy').find(item => item.id === 'parallel-bands');
  const params = new URLSearchParams({kind: 'ring', metal: 'silver', form: 'pair', q: study.name, item: study.id});
  const html = render('hy', params);
  const form = html.match(/<form\b[^>]*\bid="catalog-form"[^>]*>[\s\S]*?<\/form>/)[0];
  assert.match(form, /\baction="\/catalog\.html"/);
  assert.match(form, /\bmethod="get"/i);
  for (const [name, value] of [['kind', 'ring'], ['lang', 'hy'], ['item', study.id]]) {
    const hidden = form.match(new RegExp('<input\\b[^>]*\\bname="' + name + '"[^>]*>'))[0];
    assert.match(hidden, /\btype="hidden"/);
    assert.ok(hidden.includes('value="' + value + '"'));
    assert.doesNotMatch(hidden, /\bdisabled\b/);
  }
  for (const [selectId, wanted] of [['catalog-metal', 'silver'], ['catalog-form-factor', 'pair']]) {
    const options = facetOptions(html, selectId);
    if (!form.includes('id="' + selectId + '"')) {
      const select = html.match(new RegExp('<select\\b[^>]*\\bid="' + selectId + '"[^>]*>'))[0];
      assert.ok(select.includes('form="catalog-form"'), 'external controls submit with the native search form');
    }
    assert.deepEqual([...options].filter(([, opt]) => opt.selected).map(([value]) => value), [wanted]);
  }
  const languageOptions = [...html.matchAll(/<a\b[^>]*\bhreflang="([a-z]+)"[^>]*>/g)];
  assert.deepEqual(new Set(languageOptions.map(([, locale]) => locale)), new Set(languages));
  for (const [anchor, locale] of languageOptions) {
    const [destination] = links(anchor);
    assert.equal(destination.searchParams.get('lang') || 'en', locale);
    for (const [key, value] of params) assert.equal(destination.searchParams.get(key), value, key);
  }
});

test('option counts show matches after changing only that facet, including ways out of zero results', () => {
  const cases = [
    {query: 'kind=ring&metal=gold', metals: {gold: 1, silver: 1}, forms: {'single-band': 1, pair: 0, fold: 0}, types: {ring: 1, pendant: 1}},
    {query: 'kind=ring&form=pair', metals: {gold: 0, silver: 1}, forms: {'single-band': 1, pair: 1, fold: 0}, types: {ring: 1, pendant: 0}},
    {query: 'metal=silver&form=fold', metals: {gold: 1, silver: 0}, forms: {'single-band': 0, pair: 1, fold: 0}, types: {ring: 0, pendant: 0}},
    {query: 'q=edge&item=soft-edge', metals: {gold: 1, silver: 0}, forms: {'single-band': 1, pair: 0, fold: 0}, types: {ring: 1, pendant: 0}}
  ];
  for (const {query, metals, forms, types} of cases) {
    const html = render('en', query);
    for (const [id, counts] of [['catalog-metal', metals], ['catalog-form-factor', forms]]) {
      const options = facetOptions(html, id);
      for (const [key, count] of Object.entries(counts)) {
        assert.ok(options.get(key)?.label.endsWith(' (' + count + ')'), `${query}: ${key} should offer ${count} matches`);
      }
    }
    for (const [kind, count] of Object.entries(types)) {
      const link = html.match(new RegExp('<a\\b[^>]*\\bdata-kind="' + kind + '"[^>]*>([\\s\\S]*?)</a>'));
      assert.ok(link, 'category link for ' + kind);
      assert.match(link[1], new RegExp('<span\\b[^>]*class="facet-count"[^>]*>\\s*' + count + '\\s*</span>'), query + ': ' + kind);
    }
  }
});

function product(number, fields = {}) {
  const hash = number.toString(16).padStart(20, '0');
  return {
    id: 'm-' + hash, title: 'Marquise ' + number, language: 'en', kind: 'earrings',
    sku: 'INDEX-' + number, photos: ['photos/' + hash.slice(0, 2) + '/' + hash + '.webp'],
    material: 'White gold', stones: 'Diamonds', metalTags: ['white-gold'], stoneTags: ['diamond'], ...fields
  };
}

const collection = [
  product(11, {title: 'Arc & Curve', metalTags: ['white-gold', 'rose-gold']}),
  product(12, {title: 'Серьги Овал', language: 'ru', stones: 'Сапфиры', stoneTags: ['sapphire']}),
  product(13, {kind: 'bracelet', material: 'Platinum', metalTags: ['platinum']}),
  product(14, {kind: 'necklace', material: '', stones: '', metalTags: [], stoneTags: []})
];

function productIds(markup) {
  return cards(markup).flatMap(card => {
    const address = links(card)[0];
    return address.pathname === '/product.html' ? [address.searchParams.get('id')] : [];
  });
}

test('catalog product cards open local, language-specific details alongside all three studies', () => {
  for (const language of languages) {
    const products = collection.map(row => ({...row, source: 'Retailer example', url: 'https://retailer.example/buy'}));
    const html = render(language, '', {products});
    assert.equal(cards(html).length, products.length + getStudies(language).length);
    assert.deepEqual(new Set(productIds(html)), new Set(products.map(row => row.id)));
    assert.doesNotMatch(html, /Retailer example|retailer\.example|name="(?:retailer|partner|source)"/i);
    for (const card of cards(html)) {
      const [url] = links(card);
      assert.equal(url.origin, site);
      assert.equal(url.searchParams.get('lang') || 'en', language);
      assert.ok(['/product.html', '/piece.html'].includes(url.pathname));
      const image = card.match(/<img\b[^>]*\bsrc="([^"]+)"/);
      assert.ok(image, 'each fixture and study has a photographed or illustrated card');
      assert.equal(new URL(image[1], site).origin, site);
    }
    const first = cards(html).find(card => links(card)[0].searchParams.get('id') === products[0].id);
    assert.ok(first?.includes('Arc &amp; Curve'), 'imported titles are rendered as text');
  }
});

test('jewelry types combine with documented metal and stone tags, text, references and item deep links', () => {
  const [twoTone, sapphire, platinum, unspecified] = collection;
  const matches = (query, language = 'en') => productIds(render(language, query, {products: collection}));
  assert.deepEqual(matches('kind=earrings&metal=gold&stone=diamond'), [twoTone.id]);
  assert.deepEqual(matches('kind=earrings&metal=rose-gold&stone=diamond'), [twoTone.id]);
  assert.deepEqual(matches('kind=earrings&metal=white-gold&stone=sapphire'), [sapphire.id]);
  assert.deepEqual(matches('kind=bracelet&metal=platinum&stone=diamond'), [platinum.id]);
  assert.deepEqual(matches('kind=necklace'), [unspecified.id]);
  assert.deepEqual(matches('kind=necklace&stone=diamond'), []);
  assert.deepEqual(matches('kind=bracelet&metal=rose-gold'), []);
  assert.deepEqual(matches('kind=earrings&q=index-12'), [sapphire.id]);
  assert.deepEqual(matches(new URLSearchParams({q: 'овал'}), 'ru'), [sapphire.id]);
  assert.deepEqual(matches(new URLSearchParams({item: platinum.id})), [platinum.id]);
  assert.deepEqual(matches('form=single-band'), [], 'study-specific shapes are never assumed for imported jewelry');
  for (const language of languages) {
    const params = new URLSearchParams('kind=earrings&metal=white-gold&stone=sapphire');
    const html = render(language, params, {products: collection});
    const options = [...html.matchAll(/<a\b[^>]*\bhreflang="([a-z]+)"[^>]*>/g)];
    assert.equal(options.length, languages.length);
    for (const [anchor, locale] of options) {
      const [destination] = links(anchor);
      assert.equal(destination.searchParams.get('lang') || 'en', locale);
      for (const [key, value] of params) assert.equal(destination.searchParams.get(key), value);
    }
  }
});

test('native pagination reaches every matching product once and preserves the active filter and language', () => {
  const products = Array.from({length: 76}, (_, i) => product(i + 1));
  const options = {products};
  let params = new URLSearchParams({kind: 'earrings'}), seen = [];
  for (let page = 1; page <= 3; page++) {
    const html = render('hy', params, options);
    const ids = productIds(html);
    assert.equal(ids.length, page < 3 ? 36 : 4, 'page ' + page);
    seen.push(...ids);
    const next = links(html).find(link => link.searchParams.get('page') === String(page + 1)
      && link.searchParams.get('kind') === 'earrings' && link.searchParams.get('lang') === 'hy');
    if (page < 3) {
      assert.ok(next, 'page can be opened using an ordinary localized link');
      params = next.searchParams;
    } else assert.equal(next, undefined);
  }
  assert.equal(new Set(seen).size, products.length);
  assert.deepEqual(new Set(seen), new Set(products.map(row => row.id)));
});

test('static catalog slices have real inter-page and local product links before JavaScript runs', () => {
  const language = 'ka', products = Array.from({length: 72}, (_, i) => product(i + 1));
  const pageLink = (page, code) => '/browse/' + code + '/' + page + '.html';
  const productLink = (id, code) => '/jewelry/' + id + '/' + code + '.html';
  const options = {language, products, pageLink, productLink, languageLink: code => pageLink(1, code)};
  const first = renderCatalogPreview(template, options);
  const second = renderCatalogPreview(template, {...options, staticPage: 2});
  const third = renderCatalogPreview(template, {...options, staticPage: 3});
  const pages = [first, second, third].map(cards);
  assert.deepEqual(pages.map(page => page.length), [36, 36, 3]);
  const destinations = pages.flat().map(card => links(card)[0].href);
  assert.equal(new Set(destinations).size, 75);
  for (const product of products) assert.ok(destinations.includes(new URL(productLink(product.id, language), site).href));
  assert.ok(links(first).some(link => link.pathname === pageLink(2, language)));
  assert.ok(links(second).some(link => link.pathname === pageLink(3, language)));
});

test('the JavaScript-free index contains every destination and offers the four combinable factual filters', () => {
  const products = Array.from({length: 38}, (_, i) => product(i + 1));
  const language = 'ru', browseLink = code => '/catalog/browse-' + code + '.html';
  const photoPage = renderCatalogPreview(template, {products, language, browseLink});
  const fallback = Array.from(photoPage.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g), match => match[1]).join('');
  assert.ok(links(fallback).some(link => link.pathname === browseLink(language)));
  const index = renderCatalogPreview(template, {products, language, nativeIndex: true});
  const listing = index.match(/<ul\b[^>]*\bid="catalog-native-list"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(listing);
  const urls = links(listing);
  assert.equal(urls.length, products.length + 3);
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length);
  assert.ok(urls.every(url => url.origin === site && url.searchParams.get('lang') === language));
  assert.deepEqual(new Set(urls.filter(url => url.pathname === '/product.html').map(url => url.searchParams.get('id'))),
    new Set(products.map(product => product.id)));
  for (const [key, code] of [['kind', 'earrings'], ['metal', 'white-gold'], ['stone', 'diamond'], ['form', 'pair']]) {
    assert.ok(facetOptions(index, 'native-' + key).has(code));
    assert.ok(index.includes('[data-' + key + '~="' + code + '"]'), 'native selection changes visible results for ' + key);
  }
  assert.match(index, /<button\b[^>]*\btype="reset"/);
  assert.doesNotMatch(listing, /<img\b/);
});

test('native catalog cards reserve image space and put the retry action outside the detail link', () => {
  const source = product(11), alternate = 'photos/aa/aabbcc.webp';
  const missing = product(12, {photos: []});
  const remoteAlternate = product(14, {photos: [...source.photos, 'https://media.example/photo.avif']});
  const products = [{...source, photos: [...source.photos, alternate]}, missing, remoteAlternate];
  for (const language of languages) {
    const html = render(language, '', {products});
    assert.match(html, /href="\/product-image\.css"/);
    assert.ok(!html.includes('media.example/photo.avif'));
    const entries = cards(html);
    for (const study of getStudies(language)) {
      assert.ok(html.includes('data-catalog-key="' + language + '/' + study.id + '"'));
    }
    const first = entries.find(card => links(card)[0].searchParams.get('id') === source.id);
    const blank = entries.find(card => links(card)[0].searchParams.get('id') === missing.id);
    assert.match(first, /data-product-image data-image-state="loading"/);
    assert.ok(first.includes('data-catalog-alternate="' + alternate + '"'));
    assert.match(first, /<img[^>]*loading="lazy"[^>]*width="480" height="480"/);
    assert.ok(first.includes('<span data-image-fallback>' + catalogCopy[language].photo + '</span>'));
    assert.equal(links(first).length, 1);
    assert.ok(!first.match(/<a\b[^>]*>[\s\S]*?<\/a>/)[0].includes('<button'));
    assert.match(first, /<\/a>\s*<div[^>]*>\s*<button type="button" data-catalog-image-retry/);
    assert.match(blank, /data-product-image data-image-state="error"/);
    assert.doesNotMatch(blank, /<img\b|data-catalog-image-retry/);
  }
});
