import { normalizeLanguage } from './locales.js';
import { renderStudioFooter, renderStudioHeader, studioLabels } from './studio-nav.js';
import { applyPagesRoute } from './pages-paths.js';
import { serviceDestination } from './pages-service.js';

const currentUrl = new URL(window.location.href);
export const language = normalizeLanguage(currentUrl.searchParams.get('lang') || document.documentElement.lang);
export const hy = language === 'hy';
const {pagesBase, serviceOrigin} = document.documentElement.dataset;
export const catalogOnly = Boolean(pagesBase && !serviceOrigin);

export const assetUrl = path => new URL(path, import.meta.url).pathname;

export function localLink(path, targetLanguage = language) {
  const target = new URL(path, currentUrl);
  if (targetLanguage === 'en') target.searchParams.delete('lang');
  else target.searchParams.set('lang', targetLanguage);
  if (pagesBase) {
    if (typeof path === 'string' && path.startsWith('/') && !target.pathname.startsWith(pagesBase)) {
      target.pathname = pagesBase + target.pathname.slice(1);
    }
    const service = serviceDestination(target, pagesBase, serviceOrigin, targetLanguage);
    if (service) return service.href;
    applyPagesRoute(target, pagesBase, targetLanguage);
  }
  return target.pathname + target.search + target.hash;
}

export const aboutCommissions = studioLabels[language].about;
document.documentElement.lang = language;

const navigation = {
  link: localLink,
  logoUrl: assetUrl('assets/wordmark.svg'),
  catalogOnly,
  languageLink: code => localLink(currentUrl, code)
};
const header = document.querySelector('#studio-header');
if (header) {
  header.innerHTML = renderStudioHeader(language, navigation);
  const picker = header.querySelector('.language-picker');
  const menu = header.querySelector('.mast-menu');
  if (document.querySelector('main.band-guide')) {
    window.addEventListener('hashchange', () => {
      for (const option of picker.querySelectorAll('.language-option')) {
        option.href = localLink(location.href, option.hreflang);
      }
    });
  }
  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'main';
    header.querySelector('.skip-link').href = '#' + main.id;
  }
  for (const [panel, other] of [[picker, menu], [menu, picker]]) {
    panel.addEventListener('toggle', () => {
      if (panel.open) other.open = false;
    });
  }
  menu.querySelector('nav').addEventListener('click', () => { menu.open = false; });
  document.addEventListener('pointerdown', event => {
    if (!picker.contains(event.target)) picker.open = false;
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const current = picker.open ? picker : menu.open ? menu : null;
    if (current) {
      current.open = false;
      current.querySelector('summary').focus();
    }
  });
  matchMedia('(min-width: 1001px)').addEventListener('change', () => { menu.open = false; });
}
const footer = document.querySelector('#studio-footer');
if (footer) footer.innerHTML = renderStudioFooter(language, navigation);
if (language !== 'en') {
  for (const element of document.querySelectorAll('[data-' + language + ']')) {
    element.textContent = element.dataset[language];
  }
  for (const attribute of ['alt', 'aria-label']) {
    const source = 'data-' + (attribute === 'alt' ? 'alt' : 'aria') + '-' + language;
    for (const element of document.querySelectorAll('[' + source + ']')) {
      element.setAttribute(attribute, element.getAttribute(source));
    }
  }
  for (const anchor of document.querySelectorAll('main a[href^="/"]:not([type^="image/"])')) {
    anchor.href = localLink(anchor.getAttribute('href'));
  }
}

if (!catalogOnly) {
  for (const label of document.querySelectorAll('[data-service-en]')) {
    label.textContent = label.getAttribute('data-service-' + language);
  }
}
