import { normalizeLanguage, supportedLanguages } from './locales.js';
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

const labels = {
  en: {
    collection: 'Collection', workshop: 'Workshop', track: 'Track a request',
    commission: 'Commission a piece', about: 'About commissions', location: 'Akhaltsikhe, Georgia',
    skip: 'Skip to content', menu: 'Menu', mainNav: 'Main', mobileNav: 'Mobile navigation',
    footer: 'Footer', home: 'Mirséa home', languages: 'Choose language'
  },
  hy: {
    collection: 'Հավաքածու', workshop: 'Արհեստանոց', track: 'Հետևել հայտին',
    commission: 'Պատվիրել զարդ', about: 'Պատվերների մասին', location: 'Ախալցխա, Վրաստան',
    skip: 'Անցնել բովանդակությանը', menu: 'Ցանկ', mainNav: 'Հիմնական', mobileNav: 'Բջջային ցանկ',
    footer: 'Էջատակի հղումներ', home: 'Mirséa · գլխավոր էջ', languages: 'Ընտրել լեզուն'
  },
  ka: {
    collection: 'კოლექცია', workshop: 'სახელოსნო', track: 'განაცხადის სტატუსი',
    commission: 'შეუკვეთეთ სამკაული', about: 'შეკვეთების შესახებ', location: 'ახალციხე, საქართველო',
    skip: 'მთავარ შინაარსზე გადასვლა', menu: 'მენიუ', mainNav: 'მთავარი ნავიგაცია', mobileNav: 'მობილური ნავიგაცია',
    footer: 'ქვედა ნავიგაცია', home: 'Mirséa · მთავარი გვერდი', languages: 'აირჩიეთ ენა'
  },
  ru: {
    collection: 'Коллекция', workshop: 'Мастерская', track: 'Статус заявки',
    commission: 'Заказать украшение', about: 'О заказах', location: 'Ахалцихе, Грузия',
    skip: 'Перейти к содержанию', menu: 'Меню', mainNav: 'Основная навигация', mobileNav: 'Мобильное меню',
    footer: 'Навигация внизу страницы', home: 'Mirséa · Главная', languages: 'Выбрать язык'
  }
};
const copy = labels[language];
export const aboutCommissions = copy.about;
const languageNames = { en: 'English', hy: 'Հայերեն', ka: 'ქართული', ru: 'Русский' };
const shortNames = { en: 'EN', hy: 'ՀԱՅ', ka: 'ქარ', ru: 'RU' };
document.documentElement.lang = language;

function navLink(path, label) {
  return '<a href="' + localLink(path) + '">' + label + '</a>';
}

const commissionLink = navLink('/commission.html', catalogOnly ? copy.about : copy.commission);
const trackingLink = catalogOnly ? '' : navLink('/track.html', copy.track);

const header = document.querySelector('#studio-header');
if (header) {
  header.innerHTML = `
    <a class="skip-link" href="#main">${copy.skip}</a>
    <div class="masthead">
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="mobile-links"><span class="menu-strokes" aria-hidden="true"></span>${copy.menu}</button>
      <nav class="mast-left" aria-label="${copy.mainNav}">${navLink('/#collection', copy.collection)}${navLink('/#workshop', copy.workshop)}</nav>
      <a class="mast-wordmark" href="${localLink('/')}" aria-label="${copy.home}"><img src="${assetUrl('assets/wordmark.svg')}" alt="Mirséa" width="317" height="84"></a>
      <div class="mast-right">${catalogOnly ? commissionLink : trackingLink}
        <details class="language-picker">
          <summary><span class="visually-hidden">${copy.languages} · </span>${shortNames[language]}</summary>
          <nav aria-label="${copy.languages}" class="language-list"></nav>
        </details>
      </div>
    </div>
    <nav class="mobile-links" id="mobile-links" aria-label="${copy.mobileNav}" hidden>${navLink('/#collection', copy.collection)}${navLink('/#workshop', copy.workshop)}${commissionLink}${trackingLink}</nav>`;

  const picker = header.querySelector('.language-picker');
  const choices = picker.querySelector('.language-list');
  for (const code of supportedLanguages) {
    const option = document.createElement('a');
    option.className = 'language-option';
    option.hreflang = option.lang = code;
    option.href = localLink(currentUrl, code);
    option.textContent = languageNames[code];
    if (code === language) option.setAttribute('aria-current', 'page');
    choices.append(option);
  }

  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'main';
    header.querySelector('.skip-link').href = '#' + main.id;
  }
  const menuButton = header.querySelector('.menu-button');
  const menu = header.querySelector('#mobile-links');
  function showMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (open) picker.open = false;
  }
  menuButton.addEventListener('click', () => showMenu(menu.hidden));
  menu.addEventListener('click', () => showMenu(false));
  picker.addEventListener('toggle', () => {
    if (picker.open) showMenu(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!picker.contains(event.target)) picker.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (picker.open) {
      picker.open = false;
      picker.querySelector('summary').focus();
    } else if (!menu.hidden) {
      showMenu(false);
      menuButton.focus();
    }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', () => showMenu(false));
}
const footer = document.querySelector('#studio-footer');
if (footer) {
  footer.innerHTML = `<div class="studio-foot"><a class="footer-mark" href="${localLink('/')}"><img src="${assetUrl('assets/wordmark.svg')}" width="317" height="84" alt="Mirséa"></a>
    <p>${copy.location}</p><nav aria-label="${copy.footer}">${commissionLink}${trackingLink}</nav></div>`;
}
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
  for (const anchor of document.querySelectorAll('main a[href^="/"]')) {
    anchor.href = localLink(anchor.getAttribute('href'));
  }
}

if (!catalogOnly) {
  for (const label of document.querySelectorAll('[data-service-en]')) {
    label.textContent = label.getAttribute('data-service-' + language);
  }
}
