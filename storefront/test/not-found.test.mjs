import assert from 'node:assert/strict';
import { test } from 'node:test';
import { notFoundFile, renderNotFound } from '../not-found.mjs';
import { supportedLanguages } from '../public/locales.js';

test('recovery pages use local design and home links even from nested missing URLs', () => {
  const site = 'https://example.test/Mirsea/';
  const absent = new URL('old/gallery/nested/file.webp', site);
  for (const language of supportedLanguages) {
    const html = renderNotFound({language, pagesBase: '/Mirsea/'});
    assert.ok(html.includes('<html lang="' + language + '">'));
    assert.ok(html.includes('name="robots" content="noindex"'));
    const main = html.split('<main id="main"')[1].split('</main>')[0];
    const links = [...main.matchAll(/href="([^"]+)"/g)].map(match => new URL(match[1], absent).href);
    assert.deepEqual(links, [
      new URL(language === 'en' ? 'catalog.html' : 'catalog/' + language + '.html', site).href,
      new URL(language === 'en' ? '' : language + '.html', site).href
    ]);
    for (const code of supportedLanguages) assert.ok(html.includes('href="/Mirsea/' + notFoundFile(code) + '"'));
    assert.ok(!html.includes('http-equiv="refresh"'));
  }
});

test('the Node recovery page uses localized internal routes', () => {
  const html = renderNotFound({language: 'ru'});
  assert.ok(html.includes('href="/catalog.html?lang=ru"'));
  assert.ok(html.includes('href="/?lang=ru"'));
  assert.ok(html.includes('href="/404.html?lang=ka"'));
});
