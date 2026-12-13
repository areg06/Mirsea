import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { loadCatalogPreview, renderCatalogPreview } from '../catalog-preview.mjs';
import { catalogCopy } from '../public/catalog-copy.js';

const template = await readFile(new URL('../public/catalog.html', import.meta.url), 'utf8');

test('the initial catalog interleaves and groups native listings, preserving currency and escaping source data', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'mirsea-catalog-preview-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  assert.deepEqual(await loadCatalogPreview(directory), []);
  const sources = ['a', 'b'].map(id => ({id, name: 'Partner ' + id, file: id + '.json'}));
  const publish = (file, data) => writeFile(join(directory, file), JSON.stringify(data));
  await publish('index.json', {sources});
  const rows = Array.from({length: 15}, (_, i) => ({
    id: String(i), group: 'g' + i, title: 'Ring ' + i, url: 'https://a.example/p/' + i,
    photos: ['photos/ab/ring.webp'], price: 25, currencySymbol: '$'
  }));
  rows[0].title = '<Ring & setting>';
  await publish('a.json', rows);
  await publish('b.json', [
    {id: 'b', title: 'Pendant', url: 'https://b.example/p/b', images: ['https://media.example/pendant.jpg']},
    {...rows[0], url: 'https://b.example/p/0', currency: 'USD'},
    {id: 'x', title: 'Bad destination', url: 'javascript:alert(1)'}
  ]);
  const catalogData = await loadCatalogPreview(directory);
  assert.equal(catalogData.length, 12);
  assert.deepEqual(catalogData.slice(0, 3).map(row => row.title), ['<Ring & setting>', 'Pendant', 'Ring 1']);
  for (const language of ['en', 'hy', 'ka', 'ru']) {
    const html = renderCatalogPreview(template, {catalogData, language, assetBase: '/Mirsea/catalog-data/',
      assetOrigin: 'https://studio.example/Mirsea', siteUrl: 'https://studio.example/Mirsea/catalog.html'});
    const grid = html.match(/<ul id="catalog-grid"[^>]*>([\s\S]*?)<\/ul>/)[1];
    assert.equal(grid.match(/<li\b/g).length, 12);
    const first = grid.split('</li>')[0];
    assert.ok(first.includes('&lt;Ring &amp; setting&gt;') && first.includes('https://b.example/p/0'));
    assert.ok(!first.includes('catalog-price'), 'two partners supplied different currency evidence');
    assert.match(grid, /src="\/Mirsea\/catalog-data\/photos\/ab\/ring\.webp"/);
    assert.match(grid, /src="https:\/\/media\.example\/pendant\.jpg"/);
    assert.ok(grid.includes('$25') && !grid.includes('javascript:'));
    assert.ok(html.includes('<html lang="' + language + '"') && html.includes(catalogCopy[language].title));
    assert.ok(html.includes('property="og:image" content="https://studio.example/Mirsea/assets/soft-edge-detail.webp"'));
    assert.match(html, /class="language-option"/);
  }
  for (const query of ['q=pendant', 'source=a', 'kind=ring', 'item=a%2F0']) {
    const html = renderCatalogPreview(template, {catalogData, params: new URLSearchParams(query)});
    assert.match(html, /id="catalog-grid"[^>]*><\/ul>/);
  }
});
