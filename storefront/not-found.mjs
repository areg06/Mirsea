import { escapeHtml } from './public/html.js';
import { normalizeLanguage } from './public/locales.js';
import { applyPagesRoute } from './public/pages-paths.js';
import { serviceDestination } from './public/pages-service.js';
import { renderStudioFooter, renderStudioHeader } from './public/studio-nav.js';

const labels = {
  en: ['Page not found', 'Explore the design studies', 'Home'],
  hy: ['Էջը չի գտնվել', 'Դիտել զարդերի էսքիզները', 'Գլխավոր էջ'],
  ka: ['გვერდი ვერ მოიძებნა', 'სამკაულების ესკიზების ნახვა', 'მთავარი გვერდი'],
  ru: ['Страница не найдена', 'Посмотреть эскизы украшений', 'На главную']
};

export function notFoundFile(language) {
  const code = normalizeLanguage(language);
  return code === 'en' ? '404.html' : '404/' + code + '.html';
}

// GitHub Pages serves this document at the originally requested URL, even for nested
// missing files. Every destination must therefore resolve from the deployment root.
export function renderNotFound({language = 'en', pagesBase = '', serviceOrigin = ''} = {}) {
  language = normalizeLanguage(language);
  const base = pagesBase ? pagesBase.replace(/\/$/, '') + '/' : '/';
  const [title, catalog, home] = labels[language];
  function link(path) {
    const target = new URL(path, 'https://studio.invalid');
    if (language !== 'en') target.searchParams.set('lang', language);
    if (pagesBase) {
      target.pathname = base + target.pathname.slice(1);
      const service = serviceDestination(target, base, serviceOrigin, language);
      if (service) return service.href;
      applyPagesRoute(target, base, language);
    }
    return target.pathname + target.search + target.hash;
  }
  function languageLink(code) {
    if (pagesBase) return base + notFoundFile(code);
    return '/404.html' + (code === 'en' ? '' : '?lang=' + code);
  }
  const navigation = {link, languageLink, logoUrl: base + 'assets/wordmark.svg', catalogOnly: Boolean(pagesBase && !serviceOrigin)};
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(title)} · Mirséa</title>
  <link rel="icon" href="${escapeHtml(base)}assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${escapeHtml(base)}site.css">
  <style>
    .missing-page{max-width:1440px;margin:auto;padding:clamp(48px,9vw,140px) var(--gutter);min-height:48vh}
    .missing-page small{color:var(--wax);font: .85rem var(--mono)}
    .missing-page h1{font-size:clamp(42px,6.5vw,90px);margin:12px 0 23px;overflow-wrap:anywhere}
    .missing-links{display:flex;align-items:baseline;gap:8px 26px;flex-wrap:wrap}
    .missing-links a{padding:10px 0;min-height:44px;text-decoration:underline;text-underline-offset:4px}
    .missing-links a:first-child{color:var(--wax)}
  </style>
</head>
<body>
  <header id="studio-header">${renderStudioHeader(language, navigation)}</header>
  <main id="main" class="missing-page">
    <small>404</small><h1>${escapeHtml(title)}</h1>
    <div class="missing-links"><a href="${escapeHtml(link('/catalog.html'))}">${escapeHtml(catalog)}</a>
      <a href="${escapeHtml(link('/'))}">${escapeHtml(home)}</a></div>
  </main>
  <footer id="studio-footer">${renderStudioFooter(language, navigation)}</footer>
</body>
</html>`;
}
