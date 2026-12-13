import { supportedLanguages } from './locales.js';

export function guideFile(language) {
  return 'guide/' + language + '.html';
}

export function catalogFile(language) {
  return language === 'en' ? 'catalog.html' : 'catalog/' + language + '.html';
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
