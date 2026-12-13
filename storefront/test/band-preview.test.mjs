import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderBandPreview } from '../band-preview.mjs';
import { bandCopy, bandLocales } from '../public/band-copy.js';
import { escapeHtml } from '../public/html.js';
import { supportedLanguages } from '../public/locales.js';

const template = await readFile(new URL('../public/band-studio.html', import.meta.url), 'utf8');
const alternate = code => 'https://example.com/studio/' + code + '.html';

for (const language of supportedLanguages) {
  test('ring studio serves localized controls and metadata for ' + language, () => {
    const copy = bandCopy[language];
    const html = renderBandPreview(template, {language, alternate, canonical: alternate(language), assetOrigin: 'https://example.com'});
    const keys = Object.keys(bandCopy.en).sort();
    assert.deepEqual(Object.keys(copy).sort(), keys);
    assert.ok(keys.every(key => typeof copy[key] === 'string' && copy[key].trim()));
    for (const [start, key] of template.matchAll(/data-copy="(\w+)"[^>]*>/g)) {
      assert.ok(html.includes(start + escapeHtml(copy[key])), key);
    }
    assert.ok(html.includes('<html lang="' + language + '"'));
    assert.ok(html.includes('<title>' + escapeHtml(copy.title) + ' · Mirséa</title>'));
    assert.ok(html.includes('property="og:description" content="' + escapeHtml(copy.description) + '"'));
    assert.ok(html.includes('property="og:locale" content="' + bandLocales[language] + '"'));
    assert.ok(html.includes('data-copy-aria="editorLabel" aria-label="' + escapeHtml(copy.editorLabel) + '"'));
    assert.ok(html.includes('alt="' + escapeHtml(copy.refAlt) + '"'));
    assert.ok(html.includes('href="' + alternate('ka') + '"'));
    assert.ok(html.includes('<footer id="studio-footer"><div'));
    assert.ok(html.includes('<span id="model-caption">' + escapeHtml(copy.gold)));
    assert.ok(html.includes('name="style" value="solitaire" checked'));
    assert.ok(html.includes('name="stone" value="green" checked'));
    assert.ok(html.includes('id="width-value">3 ' + copy.unit + '<'));
    assert.doesNotMatch(html, />undefined</);
    assert.ok(html.match(/<noscript>([\s\S]+?)<\/noscript>/)[1].includes(escapeHtml(copy.noScript)));
  });
}

test('bookmarked choice is rendered with the same defaults as the live controls', () => {
  const params = new URLSearchParams('design=band-v2&profile=flat&width=8&material=silver&style=signet&finish=satin');
  const html = renderBandPreview(template, {language:'ru', params, link:path => '/ru' + path});
  assert.ok(html.includes('name="style" value="signet" checked'));
  assert.ok(html.includes('name="metal" value="silver" checked'));
  assert.ok(html.includes('name="finish" value="satin" checked'));
  assert.ok(html.includes('id="width-value">8 мм<'));
  assert.ok(html.includes('<fieldset id="stone-field" hidden disabled>'));
  assert.ok(html.includes('class="back-link" href="/ru/catalog.html"'));
});
