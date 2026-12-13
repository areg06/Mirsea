import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { renderBuyerPage } from '../buyer-page.mjs';
import { formCopy } from '../public/form-copy.js';
import { bandCopy } from '../public/band-copy.js';
import { getStudies } from '../public/studies.js';
import { supportedLanguages } from '../public/locales.js';
import { escapeHtml } from '../public/html.js';

test('initial buyer HTML translates text, placeholders, ring choices and document metadata before hydration', async () => {
  const keys = Object.keys(formCopy.en).sort();
  for (const page of ['commission', 'track']) {
    const template = await readFile(new URL('../public/' + page + '.html', import.meta.url), 'utf8');
    for (const language of supportedLanguages) {
      const copy = formCopy[language];
      assert.deepEqual(Object.keys(copy).sort(), keys);
      const params = new URLSearchParams('piece=parallel-bands&design=band-v2&material=silver&width=8&profile=flat&style=solitaire&stone=blue');
      const html = renderBuyerPage(template, {page, language, params});
      assert.ok(!html.includes('undefined'));
      assert.ok(html.includes('<html lang="' + language + '"'));
      assert.ok(html.includes('content="' + escapeHtml(copy[page + 'Meta']) + '"'));
      assert.ok(html.includes('>' + escapeHtml(copy[page + 'NoScript']) + '</p></noscript>'));
      if (page === 'commission') {
        const study = getStudies(language).find(item => item.id === 'parallel-bands');
        assert.ok(html.includes('value="' + escapeHtml(study.name) + '" list="pieces"'));
        assert.ok(html.includes('placeholder="' + escapeHtml(copy.emailExample) + '"'));
        assert.ok(html.includes('data-t="silver" selected>' + escapeHtml(copy.silver)));
        assert.ok(html.includes('data-band-copy="blue" selected>' + escapeHtml(bandCopy[language].blue)));
      }
    }
  }
});
