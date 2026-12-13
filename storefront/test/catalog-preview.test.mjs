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

function render(language, query = '') {
  return renderCatalogPreview(template, {language, params: new URLSearchParams(query)});
}

test('all four languages have native cards for Mirséa’s three studies before JavaScript runs', () => {
  for (const language of languages) {
    const html = render(language);
    const studies = getStudies(language);
    const results = cards(html);
    assert.equal(results.length, 3);
    assert.match(html, new RegExp('<html\\b[^>]*lang="' + language + '"'));
    assert.ok(html.includes('<meta name="description" content="' + catalogCopy[language].description + '">'));
    assert.doesNotMatch(html, /Ti[\s-]?Amo|SofiVa|Your[\s-]?Gold|catalog-data\//i);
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

test('permalinks recognize owned study IDs and ignore obsolete vendor IDs', () => {
  const selected = cards(render('en', 'item=soft-edge'));
  assert.equal(selected.length, 1);
  assert.ok(selected[0].includes('Soft Edge'));
  const old = render('en', 'item=tiamo%2F212');
  assert.deepEqual(cards(old), cards(render('en')));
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
