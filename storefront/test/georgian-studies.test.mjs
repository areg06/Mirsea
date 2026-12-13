import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getStudies } from '../public/studies.js';
import { serveSharePage } from '../share.mjs';

function render(path, method = 'GET', serve = serveSharePage) {
  const result = {};
  serve({ method }, {
    writeHead(status, headers) { Object.assign(result, { status, headers }); },
    end(body) { result.body = body; }
  }, new URL(path, 'http://localhost'));
  return result;
}

test('Georgian study copy preserves the catalog IDs used by commission enquiries', () => {
  const georgian = getStudies('ka');
  const english = getStudies('en');
  assert.deepEqual(georgian.map(({ id }) => id), english.map(({ id }) => id));
  assert.deepEqual(georgian.map(({ name }) => name), ['მომრგვალებული კიდე', 'პარალელური ბეჭდები', 'ნაკეციანი გულსაკიდი']);
  for (const study of georgian) {
    for (const key of ['name', 'spec', 'alt', 'body', 'detail']) assert.match(study[key], /\p{Script=Georgian}/u);
  }
  assert.deepEqual(getStudies(true), getStudies('hy'));
  assert.deepEqual(getStudies(false), english);
});

test('Georgian links render localized titles, previews, navigation and accessible labels', () => {
  const home = render('/?lang=ka');
  assert.equal(home.headers['content-language'], 'ka');
  assert.match(home.body, /<html lang="ka">/);
  assert.match(home.body, /<meta property="og:title" content="Mirséa · შეკვეთით დამზადებული სამკაულები ახალციხეში">/);
  assert.match(home.body, />ახალციხე, საქართველო<\/p>/);
  assert.match(home.body, /aria-label="[\p{Script=Georgian} ]+"/u);
  assert.match(home.body, /href="\/commission.html\?lang=ka"/);

  const piece = render('/piece.html?id=parallel-bands&lang=ka&utm_campaign=discard');
  assert.equal(piece.status, 200);
  assert.match(piece.body, /<title>პარალელური ბეჭდები · Mirséa<\/title>/);
  assert.match(piece.body, /property="og:image:alt" content="ორი ვერცხლისფერი ბეჭედი/);
  assert.match(piece.body, /rel="canonical" href="[^"]*\/piece.html\?id=parallel-bands&amp;lang=ka"/);
  assert.match(piece.body, /href="\/\?lang=ka#collection"/);
  assert.match(piece.body, />ყველა ესკიზი<\/span>/);
  assert.doesNotMatch(piece.body, /utm_campaign/);

  const missing = render('/piece.html?id=unknown&lang=ka');
  assert.equal(missing.status, 404);
  assert.match(missing.body, /<h1>ესკიზი ვერ მოიძებნა<\/h1>/);
  assert.match(missing.body, /name="robots" content="noindex"/);
  const fallback = render('/?lang=unknown');
  assert.equal(fallback.headers['content-language'], 'en');
});

test('home, guide and study previews cross-link every translation on the configured origin', async () => {
  const initialOrigin = process.env.PUBLIC_ORIGIN;
  process.env.PUBLIC_ORIGIN = 'https://studio.example';
  let serve;
  try {
    const configured = await import('../share.mjs?hreflang-test');
    serve = configured.serveSharePage;
  } finally {
    if (initialOrigin === undefined) delete process.env.PUBLIC_ORIGIN;
    else process.env.PUBLIC_ORIGIN = initialOrigin;
  }
  for (const [path, base, divider] of [
    ['/?lang=ka', 'https://studio.example/', '?'],
    ['/guide.html?lang=ru', 'https://studio.example/guide.html', '?'],
    ['/piece.html?id=soft-edge&lang=hy&material=silver', 'https://studio.example/piece.html?id=soft-edge', '&amp;']
  ]) {
    const page = render(path, 'GET', serve);
    for (const code of ['en', 'hy', 'ka', 'ru', 'x-default']) {
      const href = code === 'en' || code === 'x-default' ? base : base + divider + 'lang=' + code;
      assert.ok(page.body.includes('<link rel="alternate" hreflang="' + code + '" href="' + href + '">'));
    }
  }
  const missing = render('/piece.html?id=missing&lang=ka', 'GET', serve);
  assert.doesNotMatch(missing.body, /rel="alternate"/);
});

test('Russian share responses expose localized titles, descriptions and fallback links', () => {
  const home = render('/?lang=ru');
  assert.equal(home.headers['content-language'], 'ru');
  assert.match(home.body, /<html lang="ru">/);
  assert.match(home.body, /property="og:title" content="Mirséa · Украшения на заказ в Ахалцихе"/);
  assert.match(home.body, /property="og:description" content="Откройте коллекцию колец/);
  const study = render('/piece.html?id=soft-edge&lang=ru');
  assert.match(study.body, /<title>Мягкая грань · Mirséa<\/title>/);
  assert.match(study.body, /property="og:image:alt" content="[^"]*\p{Script=Cyrillic}/u);
  const missing = render('/piece.html?id=missing&lang=ru');
  assert.equal(missing.status, 404);
  assert.match(missing.body, /<h1>Эскиз не найден<\/h1>/);
  assert.match(missing.body, /href="\/\?lang=ru#collection"/);
});
