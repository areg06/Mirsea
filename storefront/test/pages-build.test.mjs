import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildPages } from '../build-pages.mjs';
import { supportedLanguages } from '../public/locales.js';
import { getStudies } from '../public/studies.js';
import { applyPagesRoute, pagesFile } from '../public/pages-paths.js';

const site = new URL('https://areg06.github.io/Mirsea/');

test('Pages export contains public catalog files and complete, localized share links under the project path', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mirsea-pages-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const output = join(temp, 'pages');
  await buildPages(output);
  await writeFile(join(output, 'stale-output.txt'), 'old generated artifact');
  await buildPages(output);
  const files = await readdir(output, {recursive: true});
  for (const name of ['band-studio.html', 'band-studio.js', 'band-studio.css', 'band-copy.js', 'band-design.js', 'band-renderer.js', 'ru.html']) {
    assert.ok(files.includes(name), 'Pages export is missing ' + name);
  }
  for (const name of files.filter(name => name.endsWith('.js'))) {
    const script = await readFile(join(output, name), 'utf8');
    for (const [, source] of script.matchAll(/\bfrom\s+['"](\.[^'"]+\.js)['"]/g)) {
      const url = new URL(source, new URL(name, site));
      assert.ok(url.pathname.startsWith(site.pathname), name + ' imports outside the project');
      await access(join(output, url.pathname.slice(site.pathname.length)));
    }
  }
  for (const restricted of ['workshop', 'forms.js', 'server.mjs', 'operator.mjs', '.git', '.env', 'stale-output.txt']) {
    assert.ok(!files.includes(restricted));
  }
  for (const name of files.filter(name => name.endsWith('.html'))) {
    const html = await readFile(join(output, name), 'utf8');
    assert.ok(html.includes('data-pages-base="/Mirsea/"'), name);
    for (const [, address] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(address.replaceAll('&amp;', '&'), new URL(name, site));
      if (url.origin !== site.origin) continue;
      assert.ok(url.pathname.startsWith(site.pathname), name + ' links outside the project: ' + address);
      await access(join(output, url.pathname.slice(site.pathname.length) || 'index.html'));
    }
  }
  for (const language of supportedLanguages) {
    for (const study of [null, ...getStudies(language)]) {
      const path = pagesFile(study?.id, language) || 'index.html';
      const html = await readFile(join(output, path), 'utf8');
      assert.ok(html.includes('lang="' + language + '"'));
      const canonical = new URL(pagesFile(study?.id, language), site).href;
      assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
      assert.ok(html.includes('rel="alternate" hreflang="ru" href="' + new URL(pagesFile(study?.id, 'ru'), site).href + '"'));
      assert.ok(html.includes('property="og:image" content="' + new URL('assets/' + (study?.id || 'hero') + '.webp', site).href + '"'));
      if (study) assert.ok(html.includes('data-study="' + study.id + '"'));
    }
  }
  for (const name of ['commission.html', 'track.html']) {
    const page = await readFile(join(output, name), 'utf8');
    assert.doesNotMatch(page, /<form\b|\/forms\.js|\/api\//);
  }
});

test('catalog navigation preserves piece, language, material and section under the Pages prefix', () => {
  const address = new URL('piece.html?id=soft-edge&material=silver', site);
  applyPagesRoute(address, site.pathname, 'ka');
  assert.equal(address.href, 'https://areg06.github.io/Mirsea/studies/soft-edge/ka.html?material=silver');
  applyPagesRoute(address, site.pathname, 'hy');
  assert.equal(address.href, 'https://areg06.github.io/Mirsea/studies/soft-edge/hy.html?material=silver');
  const home = new URL('#collection', site);
  applyPagesRoute(home, site.pathname, 'ka');
  assert.equal(home.href, 'https://areg06.github.io/Mirsea/ka.html#collection');
  applyPagesRoute(home, site.pathname, 'ru');
  assert.equal(home.href, 'https://areg06.github.io/Mirsea/ru.html#collection');
  applyPagesRoute(address, site.pathname, 'ru');
  assert.equal(address.href, 'https://areg06.github.io/Mirsea/studies/soft-edge/ru.html?material=silver');
  applyPagesRoute(address, site.pathname, 'ka');
  assert.equal(address.href, 'https://areg06.github.io/Mirsea/studies/soft-edge/ka.html?material=silver');
  const tool = new URL('band-studio.html?lang=ru', site);
  applyPagesRoute(tool, site.pathname, 'ru');
  assert.equal(tool.href, 'https://areg06.github.io/Mirsea/band-studio.html?lang=ru');
});
