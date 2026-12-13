import { escapeHtml } from './public/html.js';
import { readFile } from 'node:fs/promises';
import { getGuideMeta, renderGuide } from './guide.mjs';
import { renderStudioHeader, renderStudioFooter } from './public/studio-nav.js';
import { renderStudyCard } from './public/study-card.js';
import { renderStudyDetail } from './public/study-detail.js';
import { getStudies } from './public/studies.js';
import { normalizeLanguage, selectCopy, supportedLanguages } from './public/locales.js';

function configuredOrigin(value) {
  if (!value) return '';
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PUBLIC_ORIGIN must be an HTTP(S) origin without a path, query or credentials.');
  }
  return url.origin;
}

export const publicOrigin = configuredOrigin(process.env.PUBLIC_ORIGIN);
const pages = {
  home: await readFile(new URL('./public/index.html', import.meta.url), 'utf8'),
  piece: await readFile(new URL('./public/piece.html', import.meta.url), 'utf8')
};

// These are the studio's own templates. Each data-language label belongs to a
// plain-text element; the same labels are used when the browser hydrates it.
function localizeStaticContent(html, language, catalogOnly) {
  if (language === 'en' && catalogOnly) return html;
  const translatedText = new RegExp(' data-' + language + '="([^"]*)"');
  const serviceText = new RegExp(' data-service-' + language + '="([^"]*)"');
  const translatedAlt = new RegExp(' data-alt-' + language + '="([^"]*)"');
  const translatedAria = new RegExp(' data-aria-' + language + '="([^"]*)"');
  return html.replace(/(<[a-z][^>]*>)([^<]*)/gi, (whole, tag, content) => {
    const alt = translatedAlt.exec(tag);
    const aria = translatedAria.exec(tag);
    const label = (!catalogOnly && serviceText.exec(tag)) || translatedText.exec(tag);
    if (alt) tag = tag.replace(/ alt="[^"]*"/, () => ' alt="' + alt[1] + '"');
    if (aria) tag = tag.replace(/ aria-label="[^"]*"/, () => ' aria-label="' + aria[1] + '"');
    if (language !== 'en' && tag.startsWith('<a ')) {
      tag = tag.replace(/ href="(\/(?!\/)[^"]*)"/, (_, path) => {
        const target = new URL(path.replaceAll('&amp;', '&'), 'http://localhost');
        target.searchParams.set('lang', language);
        return ' href="' + escapeHtml(target.pathname + target.search + target.hash) + '"';
      });
    }
    return tag + (label ? label[1] : content);
  });
}

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

function pageAddress(study, language, page) {
  const path = page === 'guide' ? '/guide.html' : (study ? '/piece.html?id=' + study.id : '/');
  return publicOrigin + localizedPath(path, language);
}

export function renderSharePage(url, {address = pageAddress, languageAddress = address, assetOrigin = publicOrigin, catalogOnly = false} = {}) {
  const guidePage = url.pathname === '/guide.html';
  const piecePage = url.pathname === '/piece.html';
  const language = normalizeLanguage(url.searchParams.get('lang'));
  const text = selectCopy.bind(null, language);
  const studies = getStudies(language);
  const study = piecePage && studies.find(piece => piece.id === url.searchParams.get('id'));
  const missing = piecePage && !study;
  const homeTitle = text('Mirséa · Custom jewelry in Akhaltsikhe', 'Mirséa · Պատվերով զարդեր Ախալցխայում', 'Mirséa · შეკვეთით დამზადებული სამკაულები ახალციხეში', 'Mirséa · Украшения на заказ в Ахалцихе');
  const homeDescription = text('Explore Mirséa jewelry design studies and discuss a custom wedding band, engraving or pendant with the workshop in Akhaltsikhe, Georgia.',
    'Դիտեք Mirséa-ի զարդերի դիզայնի էտյուդները և Ախալցխայի արհեստանոցի հետ քննարկեք պատվերով ամուսնական մատանին, փորագրությունը կամ կախազարդը։',
    'დაათვალიერეთ Mirséa-ს სამკაულების ესკიზები და ახალციხის სახელოსნოსთან განიხილეთ საქორწინო ბეჭდის, გრავიურის ან გულსაკიდის შეკვეთა.',
    'Посмотрите эскизы Mirséa и обсудите с мастерской в Ахалцихе обручальные кольца, гравировку или подвеску на заказ.');
  const missingTitle = text('Study unavailable', 'Էտյուդը չի գտնվել', 'ესკიზი ვერ მოიძებნა', 'Эскиз не найден');
  const missingDescription = text('Choose another design from the collection.', 'Ընտրեք մեկ այլ էտյուդ հավաքածուից։', 'აირჩიეთ სხვა ესკიზი კოლექციიდან.', 'Выберите другой эскиз из коллекции.');
  let title = homeTitle;
  let description = catalogOnly ? text(
    'Explore wedding band, engraving and pendant design studies from the Mirséa workshop in Akhaltsikhe, Georgia.',
    'Դիտեք Ախալցխայի Mirséa արհեստանոցի ամուսնական մատանիների, փորագրության և կախազարդերի դիզայնի էտյուդները։',
    'დაათვალიერეთ ახალციხის Mirséa-ს სახელოსნოს საქორწინო ბეჭდების, გრავიურისა და გულსაკიდების დიზაინის ესკიზები.',
    'Эскизы обручальных колец, гравировки и подвесок ювелирной мастерской Mirséa в Ахалцихе, Грузия.'
  ) : homeDescription;
  const guide = guidePage ? getGuideMeta(language) : null;
  let html = guidePage ? renderGuide(language) : localizeStaticContent(piecePage ? pages.piece : pages.home, language, catalogOnly);
  if (guide) {
    title = guide.title;
    description = guide.description;
  } else if (study) {
    title = study.name + ' · Mirséa';
    description = study.spec + '. ' + study.body;
    const content = renderStudyDetail(study, {language, catalogOnly, material: url.searchParams.get('material')});
    html = html.replace('<div id="piece-detail"></div>', () => '<div id="piece-detail">' + content + '</div>');
  } else if (missing) {
    title = missingTitle + ' · Mirséa';
    description = missingDescription;
    html = html.replace('<div id="piece-detail"></div>', () =>
      '<div id="piece-detail"><h1>' + escapeHtml(missingTitle) + '</h1><p>' + escapeHtml(description) + '</p></div>');
  } else {
    const cards = studies.map(item => {
      const link = localizedPath('/piece.html?id=' + item.id, language);
      return renderStudyCard(item, link, '/assets/' + item.id + '.webp');
    });
    html = html.replace('id="piece-grid"></div>', () => 'id="piece-grid" data-language="' + language + '">' + cards.join('') + '</div>');
  }
  const page = guidePage ? 'guide' : undefined;
  const navigation = {
    catalogOnly,
    logoUrl: '/assets/wordmark.svg',
    link: path => localizedPath(path, language),
    languageLink: code => languageAddress(study, code, page)
  };
  html = html.replace('<header id="studio-header"></header>', () =>
    '<header id="studio-header">' + renderStudioHeader(language, navigation) + '</header>')
    .replace('<footer id="studio-footer"></footer>', () =>
      '<footer id="studio-footer">' + renderStudioFooter(language, navigation) + '</footer>');
  html = html.replace('<html lang="en">', '<html lang="' + language + '">')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, '');
  const meta = ['<meta name="description" content="' + escapeHtml(description) + '">'];
  if (missing) {
    meta.push('<meta name="robots" content="noindex">');
  } else {
    const image = guide?.image || (study ? '/assets/' + study.id + '.webp' : '/assets/home-hero.webp');
    const canonical = address(study, language, page);
    const properties = {
      'og:type': guidePage ? 'article' : 'website', 'og:site_name': 'Mirséa', 'og:title': title, 'og:description': description,
      'og:url': canonical, 'og:image': assetOrigin + image, 'og:image:type': 'image/webp',
      'og:image:alt': guide?.alt || study?.alt || text('Design study of a hand wearing a brushed gold band and a slim silver band', 'Ձեռքին՝ անփայլ ոսկեգույն և նուրբ արծաթագույն մատանիներ․ դիզայնի էսքիզ', 'დიზაინის ესკიზი — ხელზე ოქროსფერი და ვერცხლისფერი ბეჭდებია', 'Эскиз двух колец на руке, золотистого и серебристого')
    };
    meta.push('<link rel="canonical" href="' + escapeHtml(canonical) + '">');
    for (const code of [...supportedLanguages, 'x-default']) {
      const href = address(study, code === 'x-default' ? 'en' : code, page);
      meta.push('<link rel="alternate" hreflang="' + code + '" href="' + escapeHtml(href) + '">');
    }
    for (const [key, value] of Object.entries(properties)) {
      meta.push('<meta property="' + key + '" content="' + escapeHtml(value) + '">');
    }
  }
  html = html.replace('</head>', () => meta.join('\n') + '\n</head>');
  return {html, language, status: missing ? 404 : 200};
}

export function serveSharePage(req, res, url) {
  const {html, language, status} = renderSharePage(url);
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(html),
    'content-language': language, 'cache-control': 'no-cache'
  });
  res.end(req.method === 'HEAD' ? undefined : html);
}
