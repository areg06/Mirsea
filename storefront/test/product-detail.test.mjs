import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderProductPage } from '../public/product-detail.js';

const source = {
  id: 'm-gallery-fixture', kind: 'ring', language: 'en', title: 'Example ring',
  category: 'Rings', sku: 'R-20', material: '14k white gold',
  photos: ['photos/20/abc.webp', 'https://images.example/another.avif'],
  price: 1250, currencySymbol: '$'
};

test('every product photo has a native view and only inline image requests go off site', () => {
  for (const language of ['en', 'hy', 'ka', 'ru']) {
    const html = renderProductPage(source, {language, assetOrigin: 'https://studio.example/Mirsea'});
    assert.ok(html.includes('<html lang="' + language + '">'));
    assert.ok(html.includes('<meta name="referrer" content="no-referrer">'));
    assert.ok(html.includes('property="og:image" content="https://studio.example/Mirsea/catalog-data/photos/20/abc.webp"'));
    assert.ok(html.includes('>R-20<'));
    assert.ok(html.includes('https://images.example/another.avif'));
    assert.doesNotMatch(html, /<a\b[^>]*href="https?:/);
    assert.ok(html.includes('id="photo-1" data-view') && html.includes('id="photo-2" data-view'));
    assert.ok(html.includes('href="#photo-1" data-thumb') && html.includes('href="#photo-2" data-thumb'));
    assert.ok(html.includes('class="product-price"') && html.includes('$'));
    assert.doesNotMatch(html, /USD/);
  }
});

test('a single photo has a native figure and inspector without inert next or previous controls', () => {
  const html = renderProductPage({...source, photos: source.photos.slice(0, 1), price: null});
  assert.ok(html.includes('id="photo-1" data-view') && html.includes('aria-haspopup="dialog"'));
  assert.doesNotMatch(html, /data-step=|data-thumb|class="product-price"/);
});

test('the source images stay native while gallery loading and retry controls are localized', () => {
  const retries = {
    en: 'Reload photo', hy: 'Կրկին բեռնել լուսանկարը', ka: 'ფოტოს ხელახლა ჩატვირთვა', ru: 'Загрузить фото ещё раз'
  };
  for (const [language, retry] of Object.entries(retries)) {
    const html = renderProductPage(source, {language});
    assert.match(html, /rel="stylesheet" href="\/product-image\.css"/);
    assert.equal((html.match(/data-product-image data-image-state="loading"/g) || []).length, 4);
    const plates = Array.from(html.matchAll(/<figure class="product-view"[\s\S]+?<\/figure>/g), match => match[0]);
    const thumbs = Array.from(html.matchAll(/<a href="#photo-[^"]+" data-thumb[\s\S]+?<\/a>/g), match => match[0]);
    assert.equal(plates.length, 2);
    assert.equal(thumbs.length, 2);
    for (const [index, url] of ['/catalog-data/photos/20/abc.webp', source.photos[1]].entries()) {
      assert.ok(plates[index].includes('<img src="' + url + '"'));
      assert.ok(plates[index].includes('data-retry-photo>' + retry));
      assert.match(thumbs[index], /data-image-fallback aria-hidden="true">\d<\/span>/);
      assert.doesNotMatch(thumbs[index], /<button/);
    }
    assert.match(html, /class="product-large-surface" data-product-image>/);
    assert.match(html, /<img data-large alt="" referrerpolicy="no-referrer">/);
    assert.ok(html.slice(html.indexOf('<dialog')).includes('data-retry-photo>' + retry));
  }
});
