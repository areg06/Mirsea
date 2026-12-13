import { formCopy } from './public/form-copy.js';
import { bandCopy } from './public/band-copy.js';
import { readBandDesign } from './public/band-design.js';
import { getStudies } from './public/studies.js';
import { normalizeLanguage } from './public/locales.js';
import { escapeHtml } from './public/html.js';
import { renderStudioHeader, renderStudioFooter } from './public/studio-nav.js';

// The buyer templates mark plain-text leaves and field placeholders with the same
// translation keys the browser uses after an inquiry or lookup changes state.
export function renderBuyerPage(template, {language, page, availability = false, navigation, params} = {}) {
  language = normalizeLanguage(language);
  if (page !== 'commission' && page !== 'track') throw new TypeError('Unknown buyer page');
  const copy = formCopy[language];
  const documentTitle = availability ? null : copy[page === 'commission' ? 'commissionTitle' : 'trackTitle'];
  const description = availability ? null : copy[page + 'Meta'];
  const localText = new RegExp(' data-' + language + '="([^"]*)"');
  const localAlt = new RegExp(' data-alt-' + language + '="([^"]*)"');
  const localAria = new RegExp(' data-aria-' + language + '="([^"]*)"');
  const localDescription = new RegExp(' data-content-' + language + '="([^"]*)"');

  let html = template.replace(/<html lang="[^"]*"/, '<html lang="' + language + '"');
  html = html.replace(/(<[a-z][^>]*>)([^<]*)/gi, (full, tag, content) => {
    const key = / data-t="([^"]+)"/.exec(tag)?.[1];
    const bandKey = / data-band-copy="([^"]+)"/.exec(tag)?.[1];
    const placeholder = / data-placeholder="([^"]+)"/.exec(tag)?.[1];
    const staticLabel = localText.exec(tag);
    const alt = localAlt.exec(tag);
    const aria = localAria.exec(tag);
    if (key) content = escapeHtml(copy[key]);
    else if (bandKey) content = escapeHtml(bandCopy[language][bandKey]);
    else if (staticLabel) content = staticLabel[1];
    if (placeholder) tag = tag.replace(/ placeholder="[^"]*"/, () => ' placeholder="' + escapeHtml(copy[placeholder]) + '"');
    if (alt) tag = tag.replace(/ alt="[^"]*"/, () => ' alt="' + alt[1] + '"');
    if (aria) tag = tag.replace(/ aria-label="[^"]*"/, () => ' aria-label="' + aria[1] + '"');
    if (tag.startsWith('<meta name="description"')) {
      const value = description ? escapeHtml(description) : localDescription.exec(tag)?.[1];
      if (value) tag = tag.replace(/ content="[^"]*"/, () => ' content="' + value + '"');
    }
    if (navigation && tag.startsWith('<a ')) {
      tag = tag.replace(/ href="(\/(?!\/)[^"]*)"/, (_, href) =>
        ' href="' + escapeHtml(navigation.link(href.replaceAll('&amp;', '&'))) + '"');
    }
    return tag + content;
  });
  const title = documentTitle ? escapeHtml(documentTitle) : /<h1\b[^>]*>([^<]+)<\/h1>/.exec(html)?.[1];
  if (title) html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + title + ' · Mirséa</title>');
  if (!availability && page === 'commission' && params) {
    const study = params.getAll('piece').length === 1 && getStudies(language).find(item => item.id === params.get('piece'));
    const material = params.getAll('material').length === 1 && params.get('material');
    const design = readBandDesign(params);
    const selected = {};
    if (material === 'silver' || material === 'gold') selected.material = material === 'silver' ? 'Silver' : 'Gold';
    if (study) {
      html = html.replace('id="piece" list="pieces"', () => 'id="piece" value="' + escapeHtml(study.name) + '" list="pieces"')
        .replace(/<img id="commission-study-image"[^>]*>/, tag => tag
          .replace(/ src="[^"]*"/, ' src="/assets/' + study.id + '.webp"')
          .replace(/ alt="[^"]*"/, () => ' alt="' + escapeHtml(study.alt) + '"'))
        .replace(/(<figcaption id="commission-study-caption"[^>]*>)[^<]*/, (_, tag) =>
          tag + escapeHtml(study.name + ' · ' + study.spec));
    }
    if (design) {
      Object.assign(selected, {bandWidth: String(design.width), bandProfile: design.profile,
        bandStyle: design.style, bandFinish: design.finish, bandStone: design.stone});
      html = html.replace('id="band-fields" disabled hidden', 'id="band-fields"')
        .replace('id="design-photo-hint" hidden', 'id="design-photo-hint"');
      if (design.style === 'solitaire') {
        html = html.replace('id="band-stone-field" hidden', 'id="band-stone-field"')
          .replace('name="bandStone" disabled', 'name="bandStone"');
      }
    }
    html = html.replace(/(<select\b[^>]* name="([^"]+)"[^>]*>)([\s\S]*?)<\/select>/g, (whole, tag, name, options) => {
      if (!selected[name]) return whole;
      const choices = options.replace(/(<option\b[^>]*?)(>)([^<]*)/g, (option, start, end, content) => {
        const value = / value="([^"]*)"/.exec(start)?.[1] ?? content;
        return value === selected[name] ? start + ' selected>' + content : option;
      });
      return tag + choices + '</select>';
    });
  }
  if (navigation) {
    html = html.replace('<header id="studio-header"></header>', () =>
      '<header id="studio-header">' + renderStudioHeader(language, navigation) + '</header>');
    html = html.replace('<footer id="studio-footer"></footer>', () =>
      '<footer id="studio-footer">' + renderStudioFooter(language, navigation) + '</footer>');
  }
  return html;
}
