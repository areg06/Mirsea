import { readFile } from 'node:fs/promises';
import { getStudies } from './public/studies.js';

function configuredOrigin(value) {
  if (!value) return '';
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PUBLIC_ORIGIN must be an HTTP(S) origin without a path, query or credentials.');
  }
  return url.origin;
}

const origin = configuredOrigin(process.env.PUBLIC_ORIGIN);
const escapeHtml = value => value.replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch]);
const pages = {
  home: await readFile(new URL('./public/index.html', import.meta.url), 'utf8'),
  piece: await readFile(new URL('./public/piece.html', import.meta.url), 'utf8')
};

export function serveSharePage(req, res, url) {
  const piecePage = url.pathname === '/piece.html';
  const hy = url.searchParams.get('lang') === 'hy';
  const text = (en, armenian) => hy ? armenian : en;
  const study = piecePage && getStudies(hy).find(piece => piece.id === url.searchParams.get('id'));
  const missing = piecePage && !study;
  const homeTitle = text('Mirséa · Custom jewelry in Akhaltsikhe', 'Mirséa · Պատվերով զարդեր Ախալցխայում');
  const homeDescription = text('Explore Mirséa jewelry design studies and discuss a custom wedding band, engraving or pendant with the workshop in Akhaltsikhe, Georgia.',
    'Դիտեք Mirséa-ի զարդերի դիզայնի էտյուդները և Ախալցխայի արհեստանոցի հետ քննարկեք պատվերով ամուսնական մատանին, փորագրությունը կամ կախազարդը։');
  const missingTitle = text('Study unavailable', 'Էտյուդը չի գտնվել');
  const missingDescription = text('Choose another design from the collection.', 'Ընտրեք մեկ այլ էտյուդ հավաքածուից։');
  let title = homeTitle;
  let description = homeDescription;
  let html = piecePage ? pages.piece : pages.home;
  if (study) {
    title = study.name + ' · Mirséa';
    description = study.spec + '. ' + study.body;
  } else if (missing) {
    title = missingTitle + ' · Mirséa';
    description = missingDescription;
    html = html.replace('<div id="piece-detail"></div>', () =>
      '<div id="piece-detail"><h1>' + escapeHtml(missingTitle) + '</h1><p>' + escapeHtml(description) + '</p></div>');
    if (hy) html = html.replace('href="/#collection"', 'href="/?lang=hy#collection"')
      .replace('>All design studies</span>', '>Բոլոր էտյուդները</span>');
  }
  html = html.replace('<html lang="en">', hy ? '<html lang="hy">' : '<html lang="en">')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, '');
  const meta = ['<meta name="description" content="' + escapeHtml(description) + '">'];
  if (missing) {
    meta.push('<meta name="robots" content="noindex">');
  } else {
    const image = study ? '/assets/' + study.id + '.webp' : '/assets/hero.webp';
    const query = new URLSearchParams();
    if (study) query.set('id', study.id);
    if (hy) query.set('lang', 'hy');
    const canonical = origin + (study ? '/piece.html' : '/') + (query.size ? '?' + query : '');
    const properties = {
      'og:type': 'website', 'og:site_name': 'Mirséa', 'og:title': title, 'og:description': description,
      'og:url': canonical, 'og:image': origin + image, 'og:image:type': 'image/webp',
      'og:image:alt': study?.alt || text('Design study of a band held between the maker’s fingers', 'Մատանին վարպետի մատների միջև․ դիզայնի էտյուդ')
    };
    meta.push('<link rel="canonical" href="' + escapeHtml(canonical) + '">');
    for (const [key, value] of Object.entries(properties)) {
      meta.push('<meta property="' + key + '" content="' + escapeHtml(value) + '">');
    }
  }
  html = html.replace('</head>', () => meta.join('\n') + '\n</head>');
  res.writeHead(missing ? 404 : 200, {
    'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(html),
    'content-language': hy ? 'hy' : 'en', 'cache-control': 'no-cache'
  });
  res.end(req.method === 'HEAD' ? undefined : html);
}
