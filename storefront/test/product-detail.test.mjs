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
