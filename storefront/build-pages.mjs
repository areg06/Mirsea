import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStudies } from './public/studies.js';
import { supportedLanguages } from './public/locales.js';
import { applyPagesRoute, catalogFile, catalogIndexFile, catalogPageFile, guideFile, pagesFile, productFile, toolFile } from './public/pages-paths.js';
import { serviceDestination, validateServiceOrigin } from './public/pages-service.js';
import { renderSharePage } from './share.mjs';
import { catalogPageSize, renderCatalogPreview } from './catalog-preview.mjs';

import products from './public/catalog-data/products.json' with {type: 'json'};
import { renderProductPage } from './public/product-detail.js';
import { renderBandPreview } from './band-preview.mjs';
import { renderBuyerPage } from './buyer-page.mjs';
import { renderAdminPage } from './admin-page.mjs';
import { notFoundFile, renderNotFound } from './not-found.mjs';
import { renderSocialPage, socialPageFilename } from '../channels/launch/preview.mjs';
import { studioLabels } from './public/studio-nav.js';

const here = dirname(fileURLToPath(import.meta.url));
const site = new URL('https://areg06.github.io/Mirsea/');
const output = resolve(here, '../dist/pages');
const sharedFiles = [
  'studio.js', 'studio-nav.js', 'collection.js', 'locales.js', 'studies.js', 'pages-paths.js', 'pages-service.js', 'site.css',
  'guide.css', 'home.css', 'html.js', 'study-card.js', 'study-detail.js', 'detail-gallery.css',
  'band-studio.js', 'band-studio.css', 'band-copy.js', 'band-design.js', 'band-renderer.js',
  'ring-geometry.js', 'ring-stl.js', 'photo-relief.js', 'photo-relief.css', 'ring-photo-fit.js',
  'catalog.js', 'catalog-copy.js', 'catalog.css', 'product-copy.js', 'product-terms.js', 'product-gallery.js', 'product-detail.css',
  'product-image.js', 'product-image.css', 'admin-locale.js'
];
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
function forwardingPage(tool, language, serviceOrigin) {
  const route = tool === 'admin' ? 'admin/' : tool + '.html';
  const label = tool === 'admin' ? {
    en: 'Open the workshop', hy: 'Բացել արհեստանոցը', ka: 'სახელოსნოს გახსნა', ru: 'Открыть мастерскую'
  }[language] : studioLabels[language][tool];
  const destination = new URL(route, serviceOrigin + '/');
  if (language !== 'en') destination.searchParams.set('lang', language);
  return `<!doctype html>
<html lang="${language}" data-pages-base="${site.pathname}" data-service-origin="${serviceOrigin}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>${label} · Mirséa</title>
<link rel="icon" href="${site.pathname}assets/favicon.svg"><link rel="stylesheet" href="${site.pathname}site.css">
<script type="module" src="${site.pathname}service-forward.js"></script></head>
<body><main class="section-wrap detail-main"><h1>Mirséa</h1><a id="continue" class="button dark" href="${destination.href}">${label}</a></main></body></html>`;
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
    const dataSource = join(publicDir, 'catalog-data');
    const dataOutput = join(stage, 'catalog-data');
    await copyAssets(join(dataSource, 'photos'), join(dataOutput, 'photos'));
    for (const file of ['index.json', 'products.json', 'aliases.json']) {
      await copyFile(join(dataSource, file), join(dataOutput, file));
    }
    const catalogTemplate = await readFile(join(publicDir, 'catalog.html'), 'utf8');
    for (const name of sharedFiles) await cp(join(publicDir, name), join(stage, name));
    for (const directory of ['admin', 'studio', 'commission', 'track', '404']) {
      await mkdir(join(stage, directory), {recursive: true});
    }
    if (serviceOrigin) {
      await cp(join(here, 'pages/service-forward.js'), join(stage, 'service-forward.js'));
    } else {
      for (const name of ['availability.js', 'availability.css']) {
        await cp(join(here, 'pages', name), join(stage, name));
      }
      for (const name of ['admin-preview.css', 'admin-preview.js', 'admin-preview-copy.js']) {
        await cp(join(here, 'pages', name), join(stage, 'admin', name));
      }
    }
    const socialTemplates = {};
    for (const page of ['index', 'plan', 'captions']) {
      socialTemplates[page] = await readFile(join(here, '../channels/launch', page + '.html'), 'utf8');
    }
    const studioTemplate = await readFile(join(publicDir, 'band-studio.html'), 'utf8');
    const buyerTemplates = {};
    if (!serviceOrigin) {
      for (const tool of ['commission', 'track', 'admin']) {
        buyerTemplates[tool] = await readFile(join(here, 'pages', tool === 'admin' ? 'admin-preview.html' : tool + '.html'), 'utf8');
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
      await writeFile(join(stage, notFoundFile(language)), renderNotFound({language, pagesBase: site.pathname, serviceOrigin}));
      // Keep language-switcher hrefs relative so Pages URL rewriting preserves their target locale.
      const languageLink = tool => code =>
        posix.relative(posix.dirname(toolFile(tool, language)), toolFile(tool, code));
      const navigation = {link: path => path, logoUrl: '/assets/wordmark.svg', catalogOnly: !serviceOrigin};
      const studioUrl = code => new URL(toolFile('studio', code), site).href;
      const studio = renderBandPreview(studioTemplate, {
        ...navigation, language, languageLink: languageLink('studio'),
        canonical: studioUrl(language), alternate: studioUrl, assetOrigin: site.href.slice(0, -1)
      });
      await writeFile(join(stage, toolFile('studio', language)), pagesHtml(studio, language, null, serviceOrigin));
      canonicalPages.push(studioUrl(language));
      for (const tool of ['commission', 'track', 'admin']) {
        const options = {...navigation, languageLink: languageLink(tool)};
        const html = serviceOrigin ? forwardingPage(tool, language, serviceOrigin)
          : tool === 'admin' ? renderAdminPage(buyerTemplates.admin, {language, preview: true, languageLink: options.languageLink})
          : renderBuyerPage(buyerTemplates[tool], {language, page: tool, availability: true, navigation: options});
        await writeFile(join(stage, toolFile(tool, language)), serviceOrigin ? html : pagesHtml(html, language, null));
      }
      for (const [page, template] of Object.entries(socialTemplates)) {
        const html = renderSocialPage(template, {language, page, staticPages: true, baseUrl: new URL('social/', site).href});
        await writeFile(join(stage, 'social', socialPageFilename(page, language)), html);
      }
      const pageCount = Math.ceil((products.length + getStudies(language).length) / catalogPageSize);
      await mkdir(join(stage, 'catalog/pages', language), {recursive: true});
      for (let page = 1; page <= pageCount + 1; page++) {
        const nativeIndex = page > pageCount;
        const localeFile = code => nativeIndex ? catalogIndexFile(code) : catalogPageFile(code, page);
        const file = localeFile(language);
        const siteUrl = new URL(file, site).href;
        const html = renderCatalogPreview(catalogTemplate, {
          products, language, siteUrl, nativeIndex, staticPage: nativeIndex ? 1 : page,
          studyLink: (id, code = language) => '/' + pagesFile(id, code),
          productLink: (id, code = language) => '/' + productFile(id, code),
          pageLink: (index, code = language) => '/' + catalogPageFile(code, index),
          browseLink: (code = language) => '/' + catalogIndexFile(code),
          assetOrigin: site.href.slice(0, -1), catalogOnly: !serviceOrigin,
          languageLink: code => posix.relative(posix.dirname(file), localeFile(code))
        });
        await writeFile(join(stage, file), pagesHtml(html, language, null, serviceOrigin));
        if (!nativeIndex) canonicalPages.push(siteUrl);
      }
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
    for (const product of products) {
      await mkdir(join(stage, 'products', product.id), {recursive: true});
      for (const language of supportedLanguages) {
        const file = productFile(product.id, language);
        const alternate = code => new URL(productFile(product.id, code), site).href;
        const languageLink = code => './' + code + '.html';
        const html = renderProductPage(product, {
          language, catalogUrl: '/' + catalogFile(language), canonical: alternate(language), alternate,
          assetUrl: path => path.startsWith('https://') ? path : '/' + path.replace(/^\/+/, ''),
          assetOrigin: site.href.slice(0, -1),
          navigation: {link: path => path, logoUrl: '/assets/wordmark.svg', catalogOnly: !serviceOrigin, languageLink}
        });
        await writeFile(join(stage, file), pagesHtml(html, language, null, serviceOrigin));
        canonicalPages.push(alternate(language));
      }
    }
    // Existing query-style detail links continue to resolve via the catalog client.
    const legacyPiece = await readFile(join(publicDir, 'piece.html'), 'utf8');
    await writeFile(join(stage, 'piece.html'), pagesHtml(legacyPiece, 'en', null, serviceOrigin));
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
