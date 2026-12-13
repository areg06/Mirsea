import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { test } from 'node:test';
import { buildPages } from '../build-pages.mjs';
import { serviceDestination, validateServiceOrigin } from '../public/pages-service.js';
import { supportedLanguages } from '../public/locales.js';
import products from '../public/catalog-data/products.json' with {type: 'json'};
import { catalogPageSize } from '../catalog-preview.mjs';
import { getStudies } from '../public/studies.js';
import { applyPagesRoute, catalogFile, catalogIndexFile, catalogPageFile, pagesFile, productFile, toolFile } from '../public/pages-paths.js';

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
  await buildPages(output, {serviceOrigin: ''});
  const files = (await readdir(output, {recursive: true})).map(name => name.split(sep).join('/'));
  const exported = new Set(files);
  const releaseEntries = files.filter(name => name.startsWith('social/') || name.startsWith('brand/'));
  const socialLocales = ['hy', 'ka', 'ru'].flatMap(code =>
    ['social/' + code + '.html', 'social/plan-' + code + '.html', 'social/captions-' + code + '.html']);
  assert.deepEqual(releaseEntries.sort(), [...brandDownloads, ...campaign, ...socialLocales, 'social/feed', 'social/vertical'].sort());
  for (const name of ['band-studio.html', 'band-studio.js', 'band-studio.css', 'band-copy.js', 'band-design.js', 'band-renderer.js', 'ru.html']) {
    assert.ok(files.includes(name), 'Pages export is missing ' + name);
  }
  for (const name of files.filter(name => name.endsWith('.js'))) {
    const script = await readFile(join(output, name), 'utf8');
    for (const [, source] of script.matchAll(/\bfrom\s+['"](\.[^'"]+\.js)['"]/g)) {
      const url = new URL(source, new URL(name, site));
      assert.ok(url.pathname.startsWith(site.pathname), name + ' imports outside the project');
      assert.ok(exported.has(url.pathname.slice(site.pathname.length)), name + ': missing ' + url.pathname);
    }
  }
  for (const restricted of ['workshop', 'forms.js', 'server.mjs', 'operator.mjs', '.git', '.env', 'stale-output.txt']) {
    assert.ok(!files.includes(restricted));
  }
  const socialLinks = new Set();
  const hubLinks = new Set();
  for (const name of files.filter(name => name.endsWith('.html'))) {
    const html = await readFile(join(output, name), 'utf8');
    // The image CDN retains its technical hostname. Storefront text, accessible
    // labels, metadata and navigation must not identify or link to a retailer.
    const publicCopy = html.replace(/\bsrc="https:\/\/[^"]*"/gi, '')
      .replace(/<meta\b[^>]*(?:(?:name|property)="(?:og:image|twitter:image)"|content="https:\/\/[^"]+\.(?:avif|webp|jpg|jpeg|png)")[^>]*>/gi, '');
    assert.doesNotMatch(publicCopy, /ti[ -]?amo|sofiva|your[ -]?gold/i, name);
    if (!name.startsWith('social/') && !/^404[./]/.test(name)) assert.ok(html.includes('data-pages-base="/Mirsea/"'), name);
    for (const [, candidates] of html.matchAll(/\b(?:srcset|imagesrcset)="([^"]+)"/g)) {
      for (const candidate of candidates.split(',')) {
        const [address] = candidate.trim().split(/\s+/);
        const url = new URL(address, new URL(name, site));
        if (url.origin !== site.origin) continue;
        assert.ok(url.pathname.startsWith(site.pathname), name + ' loads an image outside the project: ' + address);
        assert.ok(exported.has(url.pathname.slice(site.pathname.length)), name + ': missing ' + url.pathname);
      }
    }
    for (const [, , address] of html.matchAll(/\b(?:href|src|poster)=(["'])([^"']+)\1/g)) {
      const url = new URL(address.replaceAll('&amp;', '&'), new URL(name, site));
      if (url.origin !== site.origin) continue;
      assert.ok(url.pathname.startsWith(site.pathname), name + ' links outside the project: ' + address);
      const target = url.pathname.slice(site.pathname.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(exported.has(target), name + ': missing ' + target);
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
  const canonicalPages = [];
  const manifest = JSON.parse(await readFile(join(output, 'catalog-data/index.json'), 'utf8'));
  assert.equal(manifest.count, products.length);
  assert.equal(products.length, 1726);
  const images = new Set(products.flatMap(row => row.photos));
  assert.equal(images.size, manifest.localImages + manifest.remoteImages);
  for (const image of images) {
    if (!image.startsWith('https://')) assert.ok(exported.has('catalog-data/' + image), image);
  }
  for (const former of ['sofiva.json', 'your-gold.json', 'tiamo.json']) {
    assert.ok(!exported.has('catalog-data/' + former));
  }
  for (const language of supportedLanguages) {
    const catalogPath = catalogFile(language);
    const catalogUrl = new URL(catalogPath, site).href;
    const catalog = await readFile(join(output, catalogPath), 'utf8');
    assert.ok(catalog.includes('rel="canonical" href="' + catalogUrl + '"'));
    assert.ok(catalog.includes('lang="' + language + '"'));
    canonicalPages.push(catalogUrl);
    assert.ok(exported.has(catalogIndexFile(language)));
    const totalPages = Math.ceil((products.length + getStudies(language).length) / catalogPageSize);
    for (let page = 2; page <= totalPages; page++) {
      const path = catalogPageFile(language, page);
      assert.ok(exported.has(path), path);
      canonicalPages.push(new URL(path, site).href);
    }
    for (const row of products) {
      const path = productFile(row.id, language);
      assert.ok(exported.has(path), path);
      canonicalPages.push(new URL(path, site).href);
    }
    for (const item of getStudies(language)) {
      assert.ok(catalog.includes(item.name));
      assert.ok(catalog.includes('/assets/' + item.id + '.webp'));
    }
    for (const tool of ['studio', 'commission', 'track', 'admin']) {
      const html = await readFile(join(output, toolFile(tool, language)), 'utf8');
      assert.ok(html.includes('lang="' + language + '"'), tool + ' ' + language);
    }
    canonicalPages.push(new URL(toolFile('studio', language), site).href);
    const guidePath = 'guide/' + language + '.html';
    const guideUrl = new URL(guidePath, site).href;
    canonicalPages.push(guideUrl);
    const guide = await readFile(join(output, guidePath), 'utf8');
    assert.ok(guide.includes('lang="' + language + '"'));
    assert.ok(guide.includes('rel="canonical" href="' + guideUrl + '"'));
    assert.ok(guide.includes('property="og:url" content="' + guideUrl + '"'));
    assert.ok(guide.includes('property="og:image" content="' + site.href + 'assets/guide/gold-rounded-5.webp"'));
    for (const code of [...supportedLanguages, 'x-default']) {
      const expected = new URL('guide/' + (code === 'x-default' ? 'en' : code) + '.html', site).href;
      assert.ok(guide.includes('rel="alternate" hreflang="' + code + '" href="' + expected + '"'));
    }
    for (const study of [null, ...getStudies(language)]) {
      const path = pagesFile(study?.id, language) || 'index.html';
      const html = await readFile(join(output, path), 'utf8');
      assert.ok(html.includes('lang="' + language + '"'));
      const canonical = new URL(pagesFile(study?.id, language), site).href;
      canonicalPages.push(canonical);
      assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
      assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
      assert.ok(html.includes('rel="alternate" hreflang="ru" href="' + new URL(pagesFile(study?.id, 'ru'), site).href + '"'));
      assert.ok(html.includes('property="og:image" content="' + new URL('assets/' + (study?.id || 'campaign-desktop') + '.webp', site).href + '"'));
      if (study) {
        assert.ok(html.includes('data-study="' + study.id + '"'));
        assert.ok(html.includes('<h1>' + study.name + '</h1>'));
        assert.ok(html.includes('<p>' + study.body + '</p>'));
        assert.ok(html.includes('<dd>' + study.detail + '</dd>'));
        assert.ok(html.includes('href="/Mirsea/assets/' + study.id + '-detail.webp"'));
      } else {
        assert.ok(html.includes('href="/Mirsea/' + guidePath + '"'));
        assert.ok(html.includes('href="/Mirsea/' + catalogPath + '"'));
        assert.ok(html.includes('href="/Mirsea/' + catalogPath + '#catalog-search"'));
        assert.match(html, /<source\b[^>]*srcset="\/Mirsea\/assets\/campaign-mobile\.webp"/);
        const cards = [...html.matchAll(/<a class="piece-card"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
        assert.deepEqual(cards.map(card => card[1]), getStudies(language).map(item => '/Mirsea/' + pagesFile(item.id, language)));
        for (const [index, item] of getStudies(language).entries()) {
          assert.ok(cards[index][2].includes('<h3>' + item.name + '</h3>'));
          assert.ok(cards[index][2].includes('<p>' + item.spec + '</p>'));
        }
      }
    }
  }
  const sitemap = await readFile(join(output, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.equal(new Set(locations).size, locations.length);
  assert.deepEqual(locations.sort(), canonicalPages.sort());
  assert.deepEqual(files.filter(name => name.startsWith('admin/')).sort(), [
    'admin/admin-preview-copy.js', 'admin/admin-preview.css', 'admin/admin-preview.js',
    ...supportedLanguages.map(code => toolFile('admin', code)).sort()
  ]);
  assert.ok(!files.includes('service-forward.js'));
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
  assert.equal(tool.href, 'https://areg06.github.io/Mirsea/studio/ru.html');
  const guide = new URL('guide.html?lang=hy#sizing', site);
  const catalog = new URL('catalog.html?lang=hy&kind=ring', site);
  for (const language of supportedLanguages) {
    applyPagesRoute(guide, site.pathname, language);
    assert.equal(guide.href, site.href + 'guide/' + language + '.html#sizing');
    applyPagesRoute(catalog, site.pathname, language);
    assert.equal(catalog.href, new URL(catalogFile(language) + '?kind=ring', site).href);
  }
});


test('Pages routes carry reviewed design choices and private fragments only to their intended service pages', () => {
  const origin = 'https://workshop.example';
  assert.equal(validateServiceOrigin(origin + '/', site.origin), origin);
  assert.equal(validateServiceOrigin('', site.origin), '');
  for (const value of [site.origin, site.origin + '/', 'http://workshop.example', origin + '/api', origin + '?', origin + '#',
    'https://member@workshop.example', origin + '?lang=ka', 'invalid']) {
    assert.throws(() => validateServiceOrigin(value, site.origin));
  }
  for (const language of supportedLanguages) {
    const source = new URL('commission.html?design=band-v1&profile=flat&width=8&material=silver&piece=parallel-bands&unrelated=omit#discard', site);
    const result = serviceDestination(source, site.pathname, origin, language);
    assert.equal(result.origin, origin);
    assert.equal(result.pathname, '/commission.html');
    assert.equal(result.hash, '');
    assert.deepEqual(Object.fromEntries(result.searchParams), {
      ...(language === 'en' ? {} : {lang: language}), piece: 'parallel-bands', material: 'silver',
      design: 'band-v1', width: '8', profile: 'flat'
    });
  }
  const selected = serviceDestination(new URL('commission.html?piece=fold-pendant&material=gold', site), site.pathname, origin, 'ru');
  assert.equal(selected.searchParams.get('piece'), 'fold-pendant');
  assert.equal(selected.searchParams.get('material'), 'gold');

  const code = 'a'.repeat(43);
  const track = serviceDestination(new URL('track.html?contact=private#code=' + code, site), site.pathname, origin, 'ka');
  assert.equal(track.href, origin + '/track.html?lang=ka#code=' + code);
  assert.equal(serviceDestination(new URL('track.html#note=private', site), site.pathname, origin, 'hy').hash, '');
  const ref = '#M-0B9E0B9E0B9E0B9E';
  for (const route of ['admin/', 'admin/index.html']) {
    const target = serviceDestination(new URL(route + '?unrelated=omit' + ref, site), site.pathname, origin, 'en');
    assert.equal(target.href, origin + '/admin/' + ref);
  }
  assert.equal(serviceDestination(new URL('admin/#example', site), site.pathname, origin, 'en').hash, '');
  assert.equal(serviceDestination(new URL('band-studio.html', site), site.pathname, origin, 'en'), null);
  assert.equal(serviceDestination(new URL('commission.html', site), site.pathname, '', 'en'), null);
});

test('a connected Pages build advertises the service and replaces preview routes without including its private tools', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'mirsea-connected-pages-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const origin = 'https://workshop.example';
  await buildPages(temp, {serviceOrigin: origin});
  for (const language of supportedLanguages) {
    const html = await readFile(join(temp, pagesFile(null, language) || 'index.html'), 'utf8');
    assert.ok(html.includes('data-service-origin="' + origin + '"'));
    assert.ok(html.includes('href="' + origin + '/commission.html' + (language === 'en' ? '' : '?lang=' + language) + '"'));
    assert.ok(html.includes('href="/Mirsea/' + toolFile('studio', language)));
  }
  for (const [file, path] of [['commission.html', '/commission.html'], ['track.html', '/track.html'], ['admin/index.html', '/admin/']]) {
    const html = await readFile(join(temp, file), 'utf8');
    assert.ok(html.includes('src="/Mirsea/service-forward.js"'));
    assert.ok(html.includes('href="' + origin + path + '"'));
    assert.match(html, /name="referrer" content="no-referrer"/);
    assert.doesNotMatch(html, /<form\b|\/api\//);
  }
  for (const file of ['admin/admin-preview.js', 'workshop', 'forms.js', 'server.mjs', 'availability.js']) {
    await assert.rejects(access(join(temp, file)), {code: 'ENOENT'});
  }
  // Reject invalid configuration before touching a previously published export.
  await assert.rejects(buildPages(temp, {serviceOrigin:site.origin}));
  await access(join(temp, 'service-forward.js'));
});
