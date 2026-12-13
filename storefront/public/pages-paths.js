import { supportedLanguages } from './locales.js';

export function guideFile(language) {
  return 'guide/' + language + '.html';
}

export function catalogFile(language) {
  return language === 'en' ? 'catalog.html' : 'catalog/' + language + '.html';
}

export function catalogPageFile(language, page) {
  return page === 1 ? catalogFile(language) : 'catalog/pages/' + language + '/' + page + '.html';
}

export function catalogIndexFile(language) {
  return 'catalog/browse-' + language + '.html';
}

export function productFile(id, language) {
  return 'products/' + id + '/' + language + '.html';
}

const toolPaths = {
  studio: 'band-studio.html',
  commission: 'commission.html',
  track: 'track.html',
  admin: 'admin/index.html'
};

export function toolFile(tool, language) {
  return language === 'en' ? toolPaths[tool] : tool + '/' + language + '.html';
}

export function toolRoute(path) {
  if (path === 'admin/') return 'admin';
  return Object.keys(toolPaths).find(tool => supportedLanguages.some(code => toolFile(tool, code) === path));
}

// GitHub Pages serves a file per language and study so shared links have the right preview.
export function pagesFile(study, language) {
  if (study) return 'studies/' + study + '/' + language + '.html';
  return language === 'en' ? '' : language + '.html';
}

export function applyPagesRoute(target, base, language) {
  if (!target.pathname.startsWith(base)) return;
  const relative = target.pathname.slice(base.length);
  const product = /^products\/(m-[0-9a-f]{20})\/(?:en|hy|ka|ru)\.html$/.exec(relative);
  const productId = product?.[1] || (relative === 'product.html' && target.searchParams.get('id'));
  if (productId && /^m-[0-9a-f]{20}$/.test(productId)) {
    target.pathname = base + productFile(productId, language);
    target.searchParams.delete('lang');
    target.searchParams.delete('id');
    return;
  }
  const catalogPage = /^catalog\/pages\/(?:en|hy|ka|ru)\/(\d+)\.html$/.exec(relative);
  if (catalogPage || /^catalog\/browse-(?:en|hy|ka|ru)\.html$/.test(relative)) {
    target.pathname = base + (catalogPage ? catalogPageFile(language, Number(catalogPage[1])) : catalogIndexFile(language));
    target.searchParams.delete('lang');
    return;
  }
  const tool = toolRoute(relative);
  if (tool) {
    target.pathname = base + toolFile(tool, language);
    target.searchParams.delete('lang');
    return;
  }
  if (supportedLanguages.some(code => relative === catalogFile(code))) {
    target.pathname = base + catalogFile(language);
    target.searchParams.delete('lang');
    return;
  }
  if (relative === 'guide.html' || supportedLanguages.some(code => relative === guideFile(code))) {
    target.pathname = base + guideFile(language);
    target.searchParams.delete('lang');
    return;
  }
  const match = /^studies\/([a-z0-9-]+)\/([a-z]+)\.html$/.exec(relative);
  const savedStudy = match && supportedLanguages.includes(match[2]) ? match[1] : null;
  const study = savedStudy || (relative === 'piece.html' && target.searchParams.get('id'));
  const home = relative === 'index.html' || supportedLanguages.some(code => relative === pagesFile(null, code));
  if (!home && !(study && /^[a-z0-9-]+$/.test(study))) return;
  target.pathname = base + pagesFile(study, language);
  target.searchParams.delete('id');
  target.searchParams.delete('lang');
}
