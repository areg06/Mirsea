import { normalizeLanguage } from './locales.js';
import { serviceDestination } from './pages-service.js';

const page = new URL(location.href);
const {pagesBase, serviceOrigin} = document.documentElement.dataset;
const language = normalizeLanguage(page.searchParams.get('lang') || document.documentElement.lang);
const target = serviceDestination(page, pagesBase, serviceOrigin, language);
if (target) {
  const actions = {
    en: ['Commission a piece', 'Track a request', 'Open the workshop'],
    hy: ['Պատվիրել զարդ', 'Հետևել հայտին', 'Բացել արհեստանոցը'],
    ka: ['შეუკვეთეთ სამკაული', 'განაცხადის სტატუსი', 'სახელოსნოს გახსნა'],
    ru: ['Заказать украшение', 'Статус заявки', 'Открыть мастерскую']
  };
  const route = target.pathname === '/admin/' ? 2 : target.pathname === '/track.html' ? 1 : 0;
  const label = actions[language][route];
  const link = document.getElementById('continue');
  link.href = target.href;
  link.textContent = label;
  document.documentElement.lang = language;
  document.title = label + ' · Mirséa';
  location.replace(target.href);
}
