import { escapeHtml as esc } from './html.js';
import { normalizeLanguage, selectCopy, supportedLanguages } from './locales.js';
import { productPresentation } from './product-copy.js';
import { renderStudioHeader, renderStudioFooter } from './studio-nav.js';

function labels(language) {
  const t = selectCopy.bind(null, language);
  return {
    catalog: t('Back to catalog', 'Վերադառնալ կատալոգ', 'კატალოგში დაბრუნება', 'Вернуться в каталог'),
    gallery: t('Product photos', 'Զարդի լուսանկարներ', 'სამკაულის ფოტოები', 'Фотографии украшения'),
    photo: t('Photo', 'Լուսանկար', 'ფოტო', 'Фото'),
    previous: t('Previous photo', 'Նախորդ լուսանկարը', 'წინა ფოტო', 'Предыдущее фото'),
    next: t('Next photo', 'Հաջորդ լուսանկարը', 'შემდეგი ფოტო', 'Следующее фото'),
    inspect: t('Enlarge photo', 'Խոշորացնել լուսանկարը', 'ფოტოს გადიდება', 'Увеличить фото'),
    enlarge: t('Enlarge', 'Խոշորացնել', 'გადიდება', 'Увеличить'),
    close: t('Close', 'Փակել', 'დახურვა', 'Закрыть'),
    zoom: t('Zoom 2×', 'Խոշորացում 2×', 'გადიდება 2×', 'Масштаб 2×'),
    loading: t('Loading photo…', 'Լուսանկարը բեռնվում է…', 'ფოტო იტვირთება…', 'Загрузка фото…'),
    unavailable: t('Photo unavailable', 'Լուսանկարն անհասանելի է', 'ფოტო მიუწვდომელია', 'Фото недоступно'),
    retry: t('Reload photo', 'Կրկին բեռնել լուսանկարը', 'ფოტოს ხელახლა ჩატვირთვა', 'Загрузить фото ещё раз'),
    details: t('Piece details', 'Զարդի մանրամասները', 'სამკაულის დეტალები', 'Детали украшения'),
    price: t('Listed price', 'Նշված գին', 'მითითებული ფასი', 'Указанная цена'),
    priceNote: t('Price at the time of listing. Current price and availability may vary.',
      'Գինը՝ հրապարակման պահին։ Ընթացիկ գինը և առկայությունը կարող են փոխվել։',
      'ფასი გამოქვეყნების დროს. მიმდინარე ფასი და ხელმისაწვდომობა შეიძლება შეიცვალოს.',
      'Цена на момент публикации. Цена и наличие могут измениться.'),
    missing: t('Piece not found', 'Զարդը չի գտնվել', 'სამკაული ვერ მოიძებნა', 'Украшение не найдено')
  };
}

function listedPrice(row, language) {
  if (typeof row.price !== 'number' || !Number.isFinite(row.price)) return '';
  if (/^[A-Z]{3}$/.test(row.currency || '')) {
    return new Intl.NumberFormat(language, {style: 'currency', currency: row.currency}).format(row.price);
  }
  const amount = new Intl.NumberFormat(language, {maximumFractionDigits: 4}).format(row.price);
  if (!row.currencySymbol) return amount;
  // A symbol on its own does not establish an ISO currency or an exchange rate.
  return language === 'en' ? row.currencySymbol + amount : amount + '\u00a0' + row.currencySymbol;
}

function photoUrl(photo, assetUrl) {
  if (typeof photo !== 'string') return null;
  if (/^https:\/\//i.test(photo)) return photo;
  if (/^photos\/[a-z0-9/_-]+\.webp$/i.test(photo)) return assetUrl('catalog-data/' + photo);
  return null;
}

function arrow(direction, label) {
  return '<button type="button" class="product-arrow" data-step="' + direction + '" aria-label="' + esc(label) +
    '"><span aria-hidden="true">' + (direction === 1 ? '→' : '←') + '</span></button>';
}

function gallery(photos, title, copy) {
  if (!photos.length) return '<p class="product-empty-photo">' + esc(copy.unavailable) + '</p>';
  const numbered = index => copy.photo + ' ' + (index + 1) + ' / ' + photos.length;
  const fallback = `<div class="product-photo-error" data-image-fallback><span>${esc(copy.unavailable)}</span>
    <button type="button" data-retry-photo>${esc(copy.retry)}</button></div>`;
  const figure = (src, index) => `<figure class="product-view" id="photo-${index+1}" data-view>
    <div class="product-plate" data-product-image data-image-state="loading" tabindex="-1" role="group" aria-label="${esc(numbered(index))}"><img src="${esc(src)}" alt="${esc(title + ' · ' + numbered(index))}" loading="${index ? 'lazy' : 'eager'}" decoding="async" referrerpolicy="no-referrer">${fallback}</div>
    <figcaption>${esc(numbered(index))}</figcaption></figure>`;
  const thumbs = photos.length > 1 ? `<nav class="product-thumbs" aria-label="${esc(copy.gallery)}">${photos.map((src,index) =>
    `<a href="#photo-${index+1}" data-thumb aria-label="${esc(numbered(index))}" data-product-image data-image-state="loading"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span data-image-fallback aria-hidden="true">${index+1}</span></a>`).join('')}</nav>` : '';
  const arrows = photos.length > 1 ? '<span class="product-arrows">' + arrow(-1,copy.previous) + arrow(1,copy.next) + '</span>' : '';
  return `<section class="product-gallery" aria-label="${esc(copy.gallery)}" data-product-gallery data-loading-label="${esc(copy.loading)}" data-unavailable-label="${esc(copy.unavailable)}" data-retry-label="${esc(copy.retry)}">
    <div class="product-views">${photos.map(figure).join('')}</div>
    <div class="product-gallery-bar">${thumbs}<div class="product-actions" data-enhanced hidden>
      <button type="button" class="product-enlarge" aria-label="${esc(copy.inspect)}" aria-haspopup="dialog" data-enlarge><span aria-hidden="true">⤢</span> ${esc(copy.enlarge)}</button>${arrows}</div></div>
    <span class="visually-hidden" role="status" data-position></span>
    <dialog class="product-dialog" aria-labelledby="product-dialog-title">
      <header><h2 id="product-dialog-title">${esc(title)}</h2><form method="dialog"><button class="product-close" autofocus>${esc(copy.close)} <span aria-hidden="true">×</span></button></form></header>
      <div class="product-viewport" tabindex="0" role="region" aria-label="${esc(copy.gallery)}"><div class="product-large-surface" data-product-image>
        <img data-large alt="" referrerpolicy="no-referrer">${fallback}</div></div>
      <div class="product-dialog-tools"><span role="status"><span data-dialog-position></span><span class="visually-hidden" data-dialog-announcement></span></span><div class="product-actions">
        <button type="button" class="product-zoom" aria-pressed="false" disabled>${esc(copy.zoom)}</button>${arrows}</div></div>
    </dialog></section>`;
}

function localizedPath(path, language) {
  const target = new URL(path, 'https://studio.invalid');
  if (language !== 'en') target.searchParams.set('lang', language);
  return target.pathname + target.search + target.hash;
}

export function renderProductPage(row, options = {}) {
  const language = normalizeLanguage(options.language);
  const copy = labels(language);
  const {assetUrl = path => '/' + path, assetOrigin, canonical, alternate} = options;
  const link = path => localizedPath(path, language);
  const navigation = options.navigation || { link, logoUrl: assetUrl('assets/wordmark.svg'),
    languageLink: code => localizedPath('/product.html' + (row ? '?id=' + encodeURIComponent(row.id) : ''), code) };
  const catalogUrl = options.catalogUrl || navigation.link('/catalog.html');
  const back = '<a class="product-back" href="' + esc(catalogUrl) + '"><span aria-hidden="true">←</span> ' + esc(copy.catalog) + '</a>';
  const item = row && productPresentation(row, language);
  const title = item?.title || copy.missing;
  const description = item ? [item.title, item.category, item.material, item.stones].filter(Boolean).join(' · ') : '';
  const photos = row ? (row.photos || []).map(photo => photoUrl(photo, assetUrl)).filter(Boolean) : [];
  const price = row && listedPrice(row, language);
  const listed = price ? `<div class="product-price"><p><span>${esc(copy.price)}</span><strong>${esc(price)}</strong></p><small>${esc(copy.priceNote)}</small></div>` : '';
  const specs = item?.specs || [];
  const details = specs.length ? `<section class="product-specs"><h2>${esc(copy.details)}</h2><dl>${specs.map(([name,value]) =>
    '<div><dt>' + esc(name) + '</dt><dd>' + esc(value) + '</dd></div>').join('')}</dl></section>` : '';
  const content = item ? `<article class="product-sheet"><header class="product-heading"><p>${esc(item.category)}</p><h1>${esc(title)}</h1>${listed}</header>
    ${gallery(photos, title, copy)}${details}</article>` : '<h1>' + esc(title) + '</h1>';
  let socialPhoto = photos[0] || '';
  if (assetOrigin && socialPhoto && !socialPhoto.startsWith('https://')) {
    socialPhoto = new URL('catalog-data/' + row.photos[0], assetOrigin.replace(/\/$/, '') + '/').href;
  }
  const altLinks = alternate && row ? [...supportedLanguages, 'x-default'].map(code => '<link rel="alternate" hreflang="' + code +
    '" href="' + esc(alternate(code === 'x-default' ? 'en' : code)) + '">').join('') : '';
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="theme-color" content="#fbf9f6">
<title>${esc(title)} · Mirséa</title>${row ? '' : '<meta name="robots" content="noindex">'}
<meta name="description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} · Mirséa">
<meta property="og:description" content="${esc(description)}">${socialPhoto ? '<meta property="og:image" content="' + esc(socialPhoto) + '">' : ''}
${canonical && row ? '<link rel="canonical" href="' + esc(canonical) + '"><meta property="og:url" content="' + esc(canonical) + '">' : ''}${altLinks}
<link rel="icon" href="${esc(assetUrl('assets/favicon.svg'))}" type="image/svg+xml"><link rel="stylesheet" href="${esc(assetUrl('site.css'))}"><link rel="stylesheet" href="${esc(assetUrl('product-image.css'))}"><link rel="stylesheet" href="${esc(assetUrl('product-detail.css'))}">
<script type="module" src="${esc(assetUrl('studio.js'))}"></script><script type="module" src="${esc(assetUrl('product-gallery.js'))}"></script></head>
<body><header id="studio-header">${renderStudioHeader(language, navigation)}</header>
<main id="main" class="product-page">${back}${content}</main>
<footer id="studio-footer">${renderStudioFooter(language, navigation)}</footer></body></html>`;
}
