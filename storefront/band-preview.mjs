import { bandCopy, bandLocales, formatBandSummary } from './public/band-copy.js';
import { initialBandDesign, ringStudy } from './public/band-design.js';
import { escapeHtml } from './public/html.js';
import { normalizeLanguage, supportedLanguages } from './public/locales.js';
import { renderStudioFooter, renderStudioHeader } from './public/studio-nav.js';
import { getStudies } from './public/studies.js';

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

export function renderBandPreview(template, options = {}) {
  const language = normalizeLanguage(options.language);
  const copy = bandCopy[language];
  const params = options.params || new URLSearchParams();
  const studies = getStudies(language);
  const study = studies.find(item => item.id === ringStudy(params));
  const design = initialBandDesign(params, study);
  const widths = design.width + ' ' + copy.unit;
  const summary = formatBandSummary(design, copy);
  const title = copy.title + ' · Mirséa';
  const canonical = options.canonical || options.siteUrl;
  const link = options.link || (path => localizedPath(path, language));
  const languageLink = options.languageLink || (code => localizedPath('/band-studio.html', code));
  const nav = {catalogOnly: !!options.catalogOnly, link, languageLink, logoUrl: '/assets/wordmark.svg'};
  const meta = (property, content) => '<meta property="' + property + '" content="' + escapeHtml(content) + '">';
  const tags = [meta('og:type', 'website'), meta('og:title', title), meta('og:description', copy.description), meta('og:locale', bandLocales[language])];
  if (canonical) {
    tags.push('<link rel="canonical" href="' + escapeHtml(canonical) + '">', meta('og:url', canonical));
    for (const code of [...supportedLanguages, 'x-default']) {
      const actual = code === 'x-default' ? 'en' : code;
      const href = new URL((options.alternate || languageLink)(actual), canonical).href;
      tags.push('<link rel="alternate" hreflang="' + code + '" href="' + escapeHtml(href) + '">');
    }
  }
  if (options.assetOrigin) {
    tags.push(meta('og:image', options.assetOrigin.replace(/\/$/, '') + '/assets/soft-edge.webp'), meta('og:image:alt', studies[0].alt));
  }
  const values = {'model-name': study?.name || copy[design.style], 'model-caption': formatBandSummary(design, copy, !!study),
    'save-summary': study ? study.name + ' · ' + summary : summary, 'width-value': widths};
  return template.replace(/<html lang="[^"]*"/, '<html lang="' + language + '"')
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(title) + '</title>')
    .replace(/<meta name="description"[^>]*>/, () => '<meta name="description" content="' + escapeHtml(copy.description) + '">\n  ' + tags.join('\n  '))
    .replace(/(data-copy="(\w+)"[^>]*>)[^<]*/g, (_, start, key) => start + escapeHtml(copy[key]))
    .replace(/data-copy-aria="(\w+)" aria-label="[^"]*"/g, (_, key) => 'data-copy-aria="' + key + '" aria-label="' + escapeHtml(copy[key]) + '"')
    .replace(/(id="(model-name|model-caption|save-summary|width-value)"[^>]*>)[^<]*/g, (_, start, key) => start + escapeHtml(values[key]))
    .replace(/(id="band-canvas"[^>]*?)aria-label="[^"]*"/, (_, start) => start + 'aria-label="' + escapeHtml(copy.model + ' · ' + summary) + '"')
    .replace(/(id="reference-preview"[^>]*?)alt="[^"]*"/, (_, start) => start + 'alt="' + escapeHtml(copy.refAlt) + '"')
    .replace(/(id="band-width"[^>]*?)value="\d+"/, (_, start) => start + 'value="' + design.width + '" aria-valuetext="' + escapeHtml(widths) + '"')
    .replace(/(<input type="radio" name="(\w+)" value="(\w+)")( checked)?>/g, (_, start, key, value) => start + (design[key] === value ? ' checked>' : '>'))
    .replace('<fieldset id="stone-field" hidden>', design.style === 'solitaire' ? '<fieldset id="stone-field">' : '<fieldset id="stone-field" hidden disabled>')
    .replaceAll('href="/catalog.html"', () => 'href="' + escapeHtml(link('/catalog.html')) + '"')
    .replace('<header id="studio-header"></header>', () => '<header id="studio-header">' + renderStudioHeader(language, nav) + '</header>')
    .replace('<footer id="studio-footer"></footer>', () => '<footer id="studio-footer">' + renderStudioFooter(language, nav) + '</footer>');
}
