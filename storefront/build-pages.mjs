import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStudies } from './public/studies.js';
import { supportedLanguages } from './public/locales.js';
import { applyPagesRoute, pagesFile } from './public/pages-paths.js';
import { renderSharePage } from './share.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const site = new URL('https://areg06.github.io/Mirsea/');
const output = resolve(here, '../dist/pages');
const sharedFiles = [
  'studio.js', 'collection.js', 'locales.js', 'studies.js', 'pages-paths.js', 'site.css',
  'band-studio.js', 'band-studio.css', 'band-copy.js', 'band-design.js', 'band-renderer.js'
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
function pagesHtml(source, language, study) {
  const html = source.replace('<html ', '<html data-pages-base="' + site.pathname + '"' + (study ? ' data-study="' + study.id + '"' : '') + ' ');
  return html.replace(/\b(href|src)="(\/(?!\/)[^"]*)"/g, (_, attribute, path) => {
    const target = new URL(site.pathname + path.slice(1).replaceAll('&amp;', '&'), site);
    if (attribute === 'href') applyPagesRoute(target, site.pathname, language);
    return attribute + '="' + (target.pathname + target.search + target.hash).replaceAll('&', '&amp;') + '"';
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

export async function buildPages(destination = output) {
  // Build in a sibling staging directory so a failed render leaves the previous export usable.
  await mkdir(dirname(destination), {recursive: true});
  const stage = await mkdtemp(join(dirname(destination), '.mirsea-pages-'));
  const publicDir = join(here, 'public');
  try {
    await copyPublications('brand', join(stage, 'brand'), brandBooks);
    await copyPublications('channels/launch', join(stage, 'brand'), ['Mirsea-Brand-Files.zip']);
    await copyPublications('channels/launch', join(stage, 'social'), campaignFiles);
    await copyAssets(join(publicDir, 'assets'), join(stage, 'assets'));
    for (const name of sharedFiles) await cp(join(publicDir, name), join(stage, name));
    for (const name of catalogFiles) {
      const source = join(here, 'pages', name);
      if (name.endsWith('.html')) {
        await writeFile(join(stage, name), pagesHtml(await readFile(source, 'utf8'), 'en'));
      } else {
        await cp(source, join(stage, name));
      }
    }
    const address = (study, lang) => new URL(pagesFile(study?.id, lang), site).href;
    for (const language of supportedLanguages) {
      for (const study of [null, ...getStudies(language)]) {
        const url = new URL(study ? '/piece.html' : '/', site);
        if (study) url.searchParams.set('id', study.id);
        url.searchParams.set('lang', language);
        const {html} = renderSharePage(url, {address, assetOrigin: site.href.slice(0, -1), catalogOnly: true});
        const file = join(stage, pagesFile(study?.id, language) || 'index.html');
        await mkdir(dirname(file), {recursive: true});
        await writeFile(file, pagesHtml(html, language, study));
      }
    }
    // Existing query-style detail links continue to resolve via the catalog client.
    for (const name of ['piece.html', 'band-studio.html']) {
      const template = await readFile(join(publicDir, name), 'utf8');
      await writeFile(join(stage, name), pagesHtml(template, 'en'));
    }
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
