import { normalizeLanguage, supportedLanguages } from './locales.js';

export function adminLocale(translations) {
  let language = normalizeLanguage(new URLSearchParams(location.search).get('lang') || document.documentElement.lang);
  const widget = document.getElementById('admin-language');
  const nodes = [];
  const attributes = [];
  const names = {en: 'English', hy: 'Հայերեն', ka: 'ქართული', ru: 'Русский'};
  const formats = {en: 'en-GB', hy: 'hy-AM', ka: 'ka-GE', ru: 'ru-RU'};
  const switchLabel = {en: 'Language', hy: 'Լեզու', ka: 'ენა', ru: 'Язык'};
  widget.replaceChildren();
  for (const code of supportedLanguages) {
    const option = new Option(names[code], code);
    option.lang = code;
    widget.add(option);
  }
  // Bind only the initial application template, before any private order text is displayed.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.textContent;
    const prefix = node.previousSibling;
    const source = prefix?.nodeType === Node.COMMENT_NODE && prefix.data.startsWith('admin-ui:') ? decodeURIComponent(prefix.data.slice(9)) : original.trim();
    if (source && Object.hasOwn(translations, source)) nodes.push({node, original: original.replace(original.trim(), () => source), term: source});
  }
  for (const node of document.querySelectorAll('[aria-label], [alt], [title]')) {
    for (const attribute of ['aria-label', 'alt', 'title']) {
      const key = node.getAttribute('data-admin-' + attribute) || node.getAttribute(attribute);
      if (key && Object.hasOwn(translations, key)) attributes.push({node, attribute, key});
    }
  }
  const title = document.documentElement.dataset.adminTitle || document.title;
  function t(term, values = {}) {
    const index = supportedLanguages.indexOf(language) - 1;
    const translated = index < 0 || !Object.hasOwn(translations, term) ? term : translations[term][index];
    return translated.replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);
  }
  function apply() {
    document.documentElement.lang = language;
    document.title = t(title);
    widget.value = language;
    widget.setAttribute('aria-label', switchLabel[language]);
    for (const {node, original, term} of nodes) {
      if (node.isConnected) node.textContent = original.replace(term, () => t(term));
    }
    for (const {node, attribute, key} of attributes) node.setAttribute(attribute, t(key));
  }
  apply();
  return {
    t, get language() { return language; }, get locale() { return formats[language]; },
    onChange(callback) {
      widget.addEventListener('change', () => {
        language = normalizeLanguage(widget.value);
        const url = new URL(location.href);
        if (language === 'en' && !/\/(hy|ka|ru)\.html$/.test(url.pathname)) url.searchParams.delete('lang');
        else url.searchParams.set('lang', language);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
        apply();
        callback();
      });
    }
  };
}
