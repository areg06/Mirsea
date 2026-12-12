import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { test } from 'node:test';
import { buildPages } from '../build-pages.mjs';
import { supportedLanguages } from '../public/locales.js';
import { getStudies } from '../public/studies.js';
import { applyPagesRoute, pagesFile } from '../public/pages-paths.js';

const site = new URL('https://areg06.github.io/Mirsea/');
const brandDownloads = ['brand/Mirsea-Brand-Book.pdf', 'brand/Mirsea-Logobook.pdf', 'brand/Mirsea-Brand-Files.zip'];
const campaign = [
  'index.html', 'index.css', 'plan.html', 'captions.html', 'grid.jpg', 'brand-book-cover.jpg',
  'calendar.csv', 'Mirsea-Social-Calendar.xlsx', 'Mirsea-Social-Launch.zip',
  'feed/p01.jpg', 'feed/p02.jpg', 'feed/p03.jpg', 'feed/p04.jpg', 'feed/p05.jpg',
  'feed/p06.jpg', 'feed/p07.jpg', 'feed/p08.jpg', 'feed/p09.jpg',
  'vertical/r01.mp4', 'vertical/s01.jpg', 'vertical/s02.jpg', 'vertical/s03.jpg'
].map(name => 'social/' + name);

test('Pages export contains public catalog files and complete, localized share links under the project path', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mirsea-pages-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const output = join(temp, 'pages');
  await mkdir(output);
  await writeFile(join(output, 'stale-output.txt'), 'old generated artifact');
  await buildPages(output);
  const files = (await readdir(output, {recursive: true})).map(name => name.split(sep).join('/'));
  const releaseEntries = files.filter(name => name.startsWith('social/') || name.startsWith('brand/'));
  assert.deepEqual(releaseEntries.sort(), [...brandDownloads, ...campaign, 'social/feed', 'social/vertical'].sort());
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
  const socialLinks = new Set();
  const hubLinks = new Set();
  for (const name of files.filter(name => name.endsWith('.html'))) {
    const html = await readFile(join(output, name), 'utf8');
    if (!name.startsWith('social/')) assert.ok(html.includes('data-pages-base="/Mirsea/"'), name);
    for (const [, , address] of html.matchAll(/\b(?:href|src|poster)=(["'])([^"']+)\1/g)) {
      const url = new URL(address.replaceAll('&amp;', '&'), new URL(name, site));
      if (url.origin !== site.origin) continue;
      assert.ok(url.pathname.startsWith(site.pathname), name + ' links outside the project: ' + address);
      const target = url.pathname.slice(site.pathname.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
      await access(join(output, target));
      if (name.startsWith('social/')) {
        socialLinks.add(target);
        if (url.hash && target.endsWith('.html')) {
          const document = target === name ? html : await readFile(join(output, target), 'utf8');
          const anchor = decodeURIComponent(url.hash.slice(1));
          const ids = [...document.matchAll(/\bid=(["'])([^"']+)\1/g)].map(match => match[2]);
          assert.ok(ids.includes(anchor), name + ' links to a missing section: ' + address);
        }
      }
      if (name === 'social/index.html') hubLinks.add(target);
    }
  }
  for (const document of ['social/plan.html', 'social/captions.html']) {
    assert.ok(hubLinks.has(document), 'Hub is missing a link to ' + document);
  }
  const stylesheet = await readFile(join(output, 'social/index.css'), 'utf8');
  for (const [, , address] of stylesheet.matchAll(/url\(\s*(["']?)([^"'()\s]+)\1\s*\)/g)) {
    const url = new URL(address, new URL('social/index.css', site));
    if (url.origin !== site.origin) continue;
    assert.ok(url.pathname.startsWith(site.pathname), 'Hub stylesheet references a file outside the project: ' + address);
    const target = url.pathname.slice(site.pathname.length);
    await access(join(output, target));
    socialLinks.add(target);
  }
  for (const publication of [...brandDownloads, ...campaign.filter(name => name !== 'social/index.html')]) {
    assert.ok(socialLinks.has(publication), 'Campaign hub and documents have no link to ' + publication);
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
