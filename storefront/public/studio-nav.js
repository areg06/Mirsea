import { escapeHtml } from './html.js';

export const studioLabels = {
  en: {
    studio: 'Ring studio', guide: 'Band guide', catalog: 'Catalog', workshop: 'Workshop studies', track: 'Track a request',
    commission: 'Commission a piece', about: 'About commissions', location: 'Akhaltsikhe, Georgia',
    skip: 'Skip to content', menu: 'Menu', search: 'Search the catalog', mainNav: 'Main', mobileNav: 'Mobile navigation',
    footer: 'Footer', home: 'Mirséa home', languages: 'Choose language'
  },
  hy: {
    studio: 'Մատանու ստուդիա', guide: 'Ուղեցույց', catalog: 'Կատալոգ', workshop: 'Արհեստանոցի էսքիզներ', track: 'Հետևել հայտին',
    commission: 'Պատվիրել զարդ', about: 'Պատվերների մասին', location: 'Ախալցխա, Վրաստան',
    skip: 'Անցնել բովանդակությանը', menu: 'Ցանկ', search: 'Որոնել կատալոգում', mainNav: 'Հիմնական', mobileNav: 'Բջջային ցանկ',
    footer: 'Էջատակի հղումներ', home: 'Mirséa · գլխավոր էջ', languages: 'Ընտրել լեզուն'
  },
  ka: {
    studio: 'ბეჭდის სტუდია', guide: 'გზამკვლევი', catalog: 'კატალოგი', workshop: 'სახელოსნოს ესკიზები', track: 'განაცხადის სტატუსი',
    commission: 'შეუკვეთეთ სამკაული', about: 'შეკვეთების შესახებ', location: 'ახალციხე, საქართველო',
    skip: 'მთავარ შინაარსზე გადასვლა', menu: 'მენიუ', search: 'კატალოგში ძიება', mainNav: 'მთავარი ნავიგაცია', mobileNav: 'მობილური ნავიგაცია',
    footer: 'ქვედა ნავიგაცია', home: 'Mirséa · მთავარი გვერდი', languages: 'აირჩიეთ ენა'
  },
  ru: {
    studio: 'Студия колец', guide: 'Гид по кольцам', catalog: 'Каталог', workshop: 'Эскизы мастерской', track: 'Статус заявки',
    commission: 'Заказать украшение', about: 'О заказах', location: 'Ахалцихе, Грузия',
    skip: 'Перейти к содержанию', menu: 'Меню', search: 'Поиск по каталогу', mainNav: 'Основная навигация', mobileNav: 'Мобильное меню',
    footer: 'Навигация внизу страницы', home: 'Mirséa · Главная', languages: 'Выбрать язык'
  }
};
const languageNames = { en: 'English', hy: 'Հայերեն', ka: 'ქართული', ru: 'Русский' };
const shortNames = { en: 'EN', hy: 'ՀԱՅ', ka: 'ქარ', ru: 'RU' };

function routes(language, { link, catalogOnly }) {
  const copy = studioLabels[language];
  const anchor = (path, label) => `<a href="${escapeHtml(link(path))}">${label}</a>`;
  const catalog = anchor('/catalog.html', copy.catalog);
  const studio = anchor('/band-studio.html', copy.studio);
  const guide = anchor('/guide.html', copy.guide);
  const workshop = anchor('/#collection', copy.workshop);
  const commission = anchor('/commission.html', catalogOnly ? copy.about : copy.commission);
  const tracking = catalogOnly ? '' : anchor('/track.html', copy.track);
  return { catalog, studio, guide, workshop, commission, tracking };
}

export function renderStudioHeader(language, options) {
  const copy = studioLabels[language];
  const { catalog, studio, guide, workshop, commission, tracking } = routes(language, options);
  const browse = catalog + studio + guide;
  const languageOptions = options.languageLink
    ? Object.entries(languageNames).map(([code, name]) =>
      `<a class="language-option" href="${escapeHtml(options.languageLink(code))}" hreflang="${code}" lang="${code}"${code === language ? ' aria-current="page"' : ''}>${name}</a>`).join('')
    : '';
  return `<a class="skip-link" href="#main">${copy.skip}</a>
    <div class="masthead">
      <details class="mast-menu">
        <summary class="menu-button" aria-controls="mobile-links"><span class="menu-strokes" aria-hidden="true"></span>${copy.menu}</summary>
        <nav class="mobile-links" id="mobile-links" aria-label="${copy.mobileNav}">${browse}${workshop}${commission}${tracking}</nav>
      </details>
      <a class="mast-wordmark" href="${escapeHtml(options.link('/'))}" aria-label="${copy.home}"><img src="${escapeHtml(options.logoUrl)}" alt="Mirséa" width="317" height="84"></a>
      <nav class="mast-left" aria-label="${copy.mainNav}">${browse}</nav>
      <div class="mast-right">
        <a class="mast-search" href="${escapeHtml(options.link('/catalog.html#catalog-search'))}" aria-label="${copy.search}"><span aria-hidden="true" class="search-icon"></span></a>
        ${languageOptions ? `<details class="language-picker">
          <summary><span class="visually-hidden">${copy.languages} · </span>${shortNames[language]}</summary>
          <nav aria-label="${copy.languages}" class="language-list">${languageOptions}</nav>
        </details>` : ''}
      </div>
    </div>`;
}

export function renderStudioFooter(language, options) {
  const copy = studioLabels[language];
  const { catalog, studio, guide, workshop, commission, tracking } = routes(language, options);
  return `<div class="studio-foot">
    <div class="footer-signature"><a class="footer-mark" href="${escapeHtml(options.link('/'))}" aria-label="${copy.home}"><img src="${escapeHtml(options.logoUrl)}" width="317" height="84" alt="Mirséa"></a><p>${copy.location}</p></div>
    <nav aria-label="${copy.footer}">
      <div class="footer-links">${catalog}${studio}${guide}</div>
      <div class="footer-links">${workshop}${commission}${tracking}</div>
    </nav>
  </div>`;
}
