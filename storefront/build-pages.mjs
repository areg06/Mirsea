import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStudies } from './public/studies.js';
import { supportedLanguages } from './public/locales.js';
import { applyPagesRoute, catalogFile, guideFile, pagesFile } from './public/pages-paths.js';
import { serviceDestination, validateServiceOrigin } from './public/pages-service.js';
import { renderSharePage } from './share.mjs';
import { loadCatalogPreview, renderCatalogPreview } from './catalog-preview.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const site = new URL('https://areg06.github.io/Mirsea/');
const output = resolve(here, '../dist/pages');
const sharedFiles = [
  'studio.js', 'studio-nav.js', 'collection.js', 'locales.js', 'studies.js', 'pages-paths.js', 'pages-service.js', 'site.css',
  'guide.css', 'home.css', 'html.js', 'study-card.js', 'study-detail.js', 'detail-gallery.css',
  'band-studio.js', 'band-studio.css', 'band-copy.js', 'band-design.js', 'band-renderer.js',
  'ring-geometry.js', 'ring-stl.js', 'photo-relief.js', 'photo-relief.css', 'ring-photo-fit.js',
  'catalog.js', 'catalog-copy.js', 'catalog.css'
];
const catalogFiles = ['commission.html', 'track.html', 'availability.js', 'availability.css'];
const brandBooks = ['Mirsea-Brand-Book.pdf', 'Mirsea-Logobook.pdf'];
const campaignFiles = [
  'index.html', 'index.css', 'plan.html', 'captions.html', 'brand-book-cover.jpg', 'grid.jpg',
  'calendar.csv', 'Mirsea-Social-Calendar.xlsx', 'Mirsea-Social-Launch.zip',
  ...Array.from({length: 9}, (_, i) => 'feed/p0' + (i + 1) + '.jpg'),
  'vertical/r01.mp4', 'vertical/s01.jpg', 'vertical/s02.jpg', 'vertical/s03.jpg'
];

// Root-relative HTML attributes need the Pages project prefix. CSS and browser modules
// resolve their own resources relative to their actual files, including on nested study pages.
function pagesHtml(source, language, study, serviceOrigin) {
  const configuration = serviceOrigin ? ' data-service-origin="' + serviceOrigin + '"' : '';
  const html = source.replace('<html ', '<html data-pages-base="' + site.pathname + '"' + configuration + (study ? ' data-study="' + study.id + '"' : '') + ' ');
  // Art-directed picture and preload sources can contain several local candidates.
  const pictures = html.replace(/\b(srcset|imagesrcset)="([^"]+)"/g, (_, attribute, candidates) => {
    const paths = candidates.split(',').map(candidate =>
      candidate.trim().replace(/^\/(?!\/)/, site.pathname));
    return attribute + '="' + paths.join(', ') + '"';
  });
  return pictures.replace(/\b(href|src)="(\/(?!\/)[^"]*)"/g, (_, attribute, path) => {
    const target = new URL(site.pathname + path.slice(1).replaceAll('&amp;', '&'), site);
    const service = attribute === 'href' && serviceDestination(target, site.pathname, serviceOrigin, language);
    if (attribute === 'href' && !service) applyPagesRoute(target, site.pathname, language);
    const address = service ? service.href : target.pathname + target.search + target.hash;
    return attribute + '="' + address.replaceAll('&', '&amp;') + '"';
  });
}

async function copyAssets(source, destination) {
  await mkdir(destination, {recursive: true});
  for (const entry of await readdir(source, {withFileTypes: true})) {
    if (entry.isDirectory() && !entry.name.startsWith('.')) {
      await copyAssets(join(source, entry.name), join(destination, entry.name));
    } else if (entry.isFile() && !entry.name.startsWith('.') && /\.(?:svg|webp|png|jpe?g|woff2)$|-OFL\.txt$/i.test(entry.name)) {
      await cp(join(source, entry.name), join(destination, entry.name));
    } else {
      throw new Error('Unexpected storefront asset: ' + entry.name);
    }
  }
}

async function copyPublications(sourceDirectory, destinationDirectory, files) {
  for (const name of files) {
    const source = join(here, '..', sourceDirectory, name);
    const info = await lstat(source).catch(error => {
      if (error.code === 'ENOENT') throw new Error('Missing Pages publication: ' + sourceDirectory + '/' + name);
      throw error;
    });
    if (!info.isFile() || info.size === 0) throw new Error('Invalid Pages publication: ' + sourceDirectory + '/' + name);
    const destination = join(destinationDirectory, name);
    await mkdir(dirname(destination), {recursive: true});
    await copyFile(source, destination);
  }
}

// Existing Pages bookmarks can include a language, selected ring or private fragment.
// JavaScript carries only those supported values. The static link also works without it.
function forwardingPage(route, serviceOrigin) {
  const label = route === 'admin/' ? 'Open the workshop' : route === 'track.html' ? 'Track a request' : 'Commission a piece';
  return `<!doctype html>
<html lang="en" data-pages-base="${site.pathname}" data-service-origin="${serviceOrigin}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>${label} · Mirséa</title>
<link rel="icon" href="${site.pathname}assets/favicon.svg"><link rel="stylesheet" href="${site.pathname}site.css">
<script type="module" src="${site.pathname}service-forward.js"></script></head>
<body><main class="section-wrap detail-main"><h1>Mirséa</h1><a id="continue" class="button dark" href="${serviceOrigin}/${route}">${label}</a></main></body></html>`;
}

export async function buildPages(destination = output, {serviceOrigin: rawOrigin = process.env.MIRSEA_SERVICE_ORIGIN} = {}) {
  const serviceOrigin = validateServiceOrigin(rawOrigin, site.origin);
  // Build in a sibling staging directory so a failed render leaves the previous export usable.
  await mkdir(dirname(destination), {recursive: true});
  const stage = await mkdtemp(join(dirname(destination), '.mirsea-pages-'));
  const publicDir = join(here, 'public');
  try {
    await copyPublications('brand', join(stage, 'brand'), brandBooks);
    await copyPublications('channels/launch', join(stage, 'brand'), ['Mirsea-Brand-Files.zip']);
    await copyPublications('channels/launch', join(stage, 'social'), campaignFiles);
    await copyAssets(join(publicDir, 'assets'), join(stage, 'assets'));
    const catalogDirectory = join(publicDir, 'catalog-data');
    const catalogExport = join(stage, 'catalog-data');
    await copyAssets(join(catalogDirectory, 'photos'), join(catalogExport, 'photos'));
    for (const name of ['index', 'sofiva', 'your-gold', 'tiamo']) {
      await copyFile(join(catalogDirectory, name + '.json'), join(catalogExport, name + '.json'));
    }
    const catalogData = await loadCatalogPreview(catalogDirectory);
    const catalogTemplate = await readFile(join(publicDir, 'catalog.html'), 'utf8');
    for (const name of sharedFiles) await cp(join(publicDir, name), join(stage, name));
    await mkdir(join(stage, 'admin'), {recursive: true});
    if (serviceOrigin) {
      await cp(join(here, 'pages/service-forward.js'), join(stage, 'service-forward.js'));
      for (const route of ['commission.html', 'track.html', 'admin/']) {
        const file = route === 'admin/' ? 'admin/index.html' : route;
        await writeFile(join(stage, file), forwardingPage(route, serviceOrigin));
      }
    } else {
      for (const name of catalogFiles) {
        const source = join(here, 'pages', name);
        if (name.endsWith('.html')) {
          await writeFile(join(stage, name), pagesHtml(await readFile(source, 'utf8'), 'en'));
        } else {
          await cp(source, join(stage, name));
        }
      }
      for (const name of ['admin-preview.html', 'admin-preview.css', 'admin-preview.js']) {
        const target = name.endsWith('.html') ? 'index.html' : name;
        await cp(join(here, 'pages', name), join(stage, 'admin', target));
      }
    }
    // List the editorial pages that have a stable, language-specific canonical URL.
    const canonicalPages = [];
    const address = (study, lang, page) => new URL(page === 'guide' ? guideFile(lang) : pagesFile(study?.id, lang), site).href;
    // Translations share a directory. Keep the switcher on the same host in preview builds.
    const languageAddress = (study, lang, page) => study || page === 'guide' ? './' + lang + '.html' : './' + pagesFile(null, lang);
    const renderOptions = {address, languageAddress, assetOrigin: site.href.slice(0, -1), catalogOnly: !serviceOrigin};
    await mkdir(join(stage, 'guide'), {recursive: true});
    await mkdir(join(stage, 'catalog'), {recursive: true});
    for (const language of supportedLanguages) {
      const path = catalogFile(language);
      const siteUrl = new URL(path, site).href;
      const html = renderCatalogPreview(catalogTemplate, {
        catalogData, language, siteUrl, assetBase: '/catalog-data/',
        assetOrigin: site.href.slice(0, -1), catalogOnly: !serviceOrigin,
        languageLink: code => posix.relative(posix.dirname(path), catalogFile(code))
      });
      await writeFile(join(stage, path), pagesHtml(html, language, null, serviceOrigin));
      canonicalPages.push(siteUrl);
      const guideUrl = new URL('/guide.html?lang=' + language, site);
      const guide = renderSharePage(guideUrl, renderOptions);
      canonicalPages.push(address(null, language, 'guide'));
      await writeFile(join(stage, guideFile(language)), pagesHtml(guide.html, language, null, serviceOrigin));
      for (const study of [null, ...getStudies(language)]) {
        canonicalPages.push(address(study, language));
        const url = new URL(study ? '/piece.html' : '/', site);
        if (study) url.searchParams.set('id', study.id);
        url.searchParams.set('lang', language);
        const {html} = renderSharePage(url, renderOptions);
        const file = join(stage, pagesFile(study?.id, language) || 'index.html');
        await mkdir(dirname(file), {recursive: true});
        await writeFile(file, pagesHtml(html, language, study, serviceOrigin));
      }
    }
    // Existing query-style detail links continue to resolve via the catalog client.
    for (const name of ['piece.html', 'band-studio.html']) {
      const template = await readFile(join(publicDir, name), 'utf8');
      await writeFile(join(stage, name), pagesHtml(template, 'en', null, serviceOrigin));
    }
    const entries = canonicalPages.map(url => '  <url><loc>' + url + '</loc></url>');
    await writeFile(join(stage, 'sitemap.xml'), [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries, '</urlset>', ''
    ].join('\n'));
    await writeFile(join(stage, '.nojekyll'), '');
    await rm(destination, {recursive: true, force: true});
    await rename(stage, destination);
  } finally {
    await rm(stage, {recursive: true, force: true});
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildPages();
  console.log('GitHub Pages catalog built in ' + relative(process.cwd(), output));
}
