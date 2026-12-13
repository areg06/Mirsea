import { normalizeLanguage, supportedLanguages } from './public/locales.js';
import { escapeHtml } from './public/html.js';
import { translations as previewCopy } from './pages/admin-preview-copy.js';
import { translations as deskCopy } from './public/workshop/desk-copy.js';

const names = {en: 'English', hy: 'Հայերեն', ka: 'ქართული', ru: 'Русский'};
const switchLabels = {en:'Language', hy:'Լեզու', ka:'ენა', ru:'Язык'};
const previewNotice = {en:'Enable JavaScript to browse the sample records.', hy:'Նմուշները դիտելու համար միացրեք JavaScript-ը։', ka:'ნიმუშების სანახავად ჩართეთ JavaScript.', ru:'Для просмотра примеров включите JavaScript.'};
const privateNotice = {en:'Enable JavaScript to unlock the desk.', hy:'Մուտք գործելու համար միացրեք JavaScript-ը։', ka:'შესასვლელად ჩართეთ JavaScript.', ru:'Для входа включите JavaScript.'};

export function renderAdminPage(template, {language = 'en', preview = false, languageLink = code => '?lang=' + code} = {}) {
  language = normalizeLanguage(language);
  const translations = preview ? previewCopy : deskCopy;
  const index = supportedLanguages.indexOf(language) - 1;
  const label = key => index < 0 ? key : translations[key]?.[index] || key;
  const title = template.match(/<title>([^<]+)<\/title>/)[1];
  const languages = supportedLanguages.map(code => '<a lang="' + code + '" hreflang="' + code + '" href="' +
    escapeHtml(languageLink(code)) + '">' + names[code] + '</a>').join(' · ');
  const options = supportedLanguages.map(code => '<option value="' + code + '" lang="' + code + '"' +
    (code === language ? ' selected' : '') + '>' + names[code] + '</option>').join('');
  let html = template.replace(/<html lang="en"/, '<html lang="' + language + '" data-admin-title="' + escapeHtml(title) + '"')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(label(title)) + '</title>');
  const body = html.indexOf('<body>');
  const content = html.slice(body).replace(/>([^<>]+)</g, (match, text) => {
    const key = text.trim().replaceAll('&amp;', '&');
    if (!Object.hasOwn(translations, key)) return match;
    const marker = '<!--admin-ui:' + encodeURIComponent(key).replaceAll('-', '%2D') + '-->';
    return '>' + marker + text.replace(text.trim(), () => escapeHtml(label(key))) + '<';
  }).replace(/\b(aria-label|alt)="([^"]*)"/g, (match, attr, key) => {
    if (!Object.hasOwn(translations, key)) return match;
    return 'data-admin-' + attr + '="' + escapeHtml(key) + '" ' + attr + '="' + escapeHtml(label(key)) + '"';
  }).replace(/<select id="admin-language"[^>]*><\/select>/, () =>
    '<select id="admin-language" aria-label="' + switchLabels[language] + '">' + options + '</select>')
    .replace(/<noscript>[\s\S]*?<\/noscript>/, () => '<noscript><p>' + (preview ? previewNotice : privateNotice)[language] +
      '</p><nav aria-label="' + switchLabels[language] + '">' + languages + '</nav></noscript>');
  html = html.slice(0, body) + content;
  if (preview && language !== 'en') html = html.replace('href="../"', 'href="../' + language + '.html"')
    .replace('href="../catalog.html"', 'href="../catalog/' + language + '.html"');
  return html;
}
