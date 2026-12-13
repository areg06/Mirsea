import { getStudies } from './studies.js';
import { productPresentation } from './product-copy.js';
import { escapeHtml } from './html.js';

export const catalogCopy = {
  en: {
    title: 'Jewelry collection', description: 'Browse rings, earrings, pendants, necklaces and bracelets by material and gemstone.',
    filters: 'Filters', metal: 'Metal or pictured tone', anyMetal: 'All metals and tones', gold: 'Gold', silver: 'Silver tone', white: 'White gold', yellow: 'Yellow gold', rose: 'Rose gold', platinum: 'Platinum',
    stone: 'Gemstone', anyStone: 'All gemstones', diamond: 'Diamond', sapphire: 'Sapphire', emerald: 'Emerald', ruby: 'Ruby', pearl: 'Pearl', otherStone: 'Other gemstones',
    form: 'Studio study form', anyForm: 'All designs', single: 'Single band', pair: 'Pair of bands', fold: 'Folded pendant', apply: 'Apply filters',
    all: 'All jewelry', ring: 'Rings', pendant: 'Pendants', earrings: 'Earrings', necklace: 'Necklaces', bracelet: 'Bracelets', other: 'Other jewelry',
    search: 'Search', hint: 'Name, reference, metal or stone', type: 'Jewelry type', results: 'Collection results',
    empty: 'No pieces match these choices.', reset: 'Clear filters', find: 'Use your browser’s Find command to search by name or reference.',
    browse: 'Filter the complete collection', indexTitle: 'Collection index', grid: 'View the photo catalog', previous: 'Previous', next: 'Next',
    pagination: 'Collection pages', page: 'Page {n} of {total}', failed: 'Interactive search could not load.', retry: 'Try again', photo: 'Photo unavailable'
  },
  hy: {
    title: 'Զարդերի հավաքածու', description: 'Դիտեք մատանիները, ականջօղերը, կախազարդերը, վզնոցներն ու ապարանջանները՝ ըստ մետաղի և քարի։',
    filters: 'Զտիչներ', metal: 'Մետաղը կամ պատկերված երանգը', anyMetal: 'Բոլոր մետաղներն ու երանգները', gold: 'Ոսկի', silver: 'Արծաթագույն', white: 'Սպիտակ ոսկի', yellow: 'Դեղին ոսկի', rose: 'Վարդագույն ոսկի', platinum: 'Պլատին',
    stone: 'Քար', anyStone: 'Բոլոր քարերը', diamond: 'Ադամանդ', sapphire: 'Շափյուղա', emerald: 'Զմրուխտ', ruby: 'Սուտակ', pearl: 'Մարգարիտ', otherStone: 'Այլ քարեր',
    form: 'Արվեստանոցի էսքիզի ձևը', anyForm: 'Բոլոր ձևերը', single: 'Մեկ մատանի', pair: 'Զույգ մատանիներ', fold: 'Ծալքով կախազարդ', apply: 'Կիրառել զտիչները',
    all: 'Բոլոր զարդերը', ring: 'Մատանիներ', pendant: 'Կախազարդեր', earrings: 'Ականջօղեր', necklace: 'Վզնոցներ', bracelet: 'Ապարանջաններ', other: 'Այլ զարդեր',
    search: 'Որոնել', hint: 'Անուն, կոդ, մետաղ կամ քար', type: 'Զարդի տեսակ', results: 'Որոնման արդյունքներ',
    empty: 'Այս ընտրությանը համապատասխան զարդ չկա։', reset: 'Մաքրել զտիչները', find: 'Անունով կամ կոդով փնտրելու համար օգտվեք դիտարկիչի որոնման գործառույթից։',
    browse: 'Զտել ամբողջ հավաքածուն', indexTitle: 'Զարդերի ցանկ', grid: 'Դիտել լուսանկարներով հավաքածուն', previous: 'Նախորդ', next: 'Հաջորդ',
    pagination: 'Հավաքածուի էջեր', page: 'Էջ {n}՝ {total}-ից', failed: 'Չհաջողվեց բեռնել որոնումը։', retry: 'Կրկին փորձել', photo: 'Լուսանկարը հասանելի չէ'
  },
  ka: {
    title: 'სამკაულების კოლექცია', description: 'დაათვალიერეთ ბეჭდები, საყურეები, გულსაკიდები, ყელსაბამები და სამაჯურები ლითონისა და ქვის მიხედვით.',
    filters: 'ფილტრები', metal: 'ლითონი ან ტონი სურათზე', anyMetal: 'ყველა ლითონი და ტონი', gold: 'ოქრო', silver: 'ვერცხლისფერი', white: 'თეთრი ოქრო', yellow: 'ყვითელი ოქრო', rose: 'ვარდისფერი ოქრო', platinum: 'პლატინა',
    stone: 'ქვა', anyStone: 'ყველა ქვა', diamond: 'ბრილიანტი', sapphire: 'საფირონი', emerald: 'ზურმუხტი', ruby: 'ლალი', pearl: 'მარგალიტი', otherStone: 'სხვა ქვები',
    form: 'სახელოსნოს ესკიზის ფორმა', anyForm: 'ყველა ფორმა', single: 'ერთი ბეჭედი', pair: 'ბეჭდების წყვილი', fold: 'მოკეცილი გულსაკიდი', apply: 'ფილტრების გამოყენება',
    all: 'ყველა სამკაული', ring: 'ბეჭდები', pendant: 'გულსაკიდები', earrings: 'საყურეები', necklace: 'ყელსაბამები', bracelet: 'სამაჯურები', other: 'სხვა სამკაულები',
    search: 'ძიება', hint: 'დასახელება, კოდი, ლითონი ან ქვა', type: 'სამკაულის ტიპი', results: 'ძიების შედეგები',
    empty: 'ამ პირობების შესაბამისი სამკაული ვერ მოიძებნა.', reset: 'ფილტრების გასუფთავება', find: 'სახელით ან კოდით საძიებლად გამოიყენეთ ბრაუზერის ძიების ფუნქცია.',
    browse: 'მთელი კოლექციის გაფილტვრა', indexTitle: 'კოლექციის სია', grid: 'ფოტოკატალოგის ნახვა', previous: 'წინა', next: 'შემდეგი',
    pagination: 'კოლექციის გვერდები', page: 'გვერდი {n} / {total}', failed: 'ძიება ვერ ჩაიტვირთა.', retry: 'ხელახლა ცდა', photo: 'ფოტო მიუწვდომელია'
  },
  ru: {
    title: 'Коллекция украшений', description: 'Выберите кольца, серьги, подвески, колье и браслеты по металлу и драгоценному камню.',
    filters: 'Фильтры', metal: 'Металл или оттенок на фото', anyMetal: 'Все металлы и оттенки', gold: 'Золото', silver: 'Серебристый', white: 'Белое золото', yellow: 'Жёлтое золото', rose: 'Розовое золото', platinum: 'Платина',
    stone: 'Камень', anyStone: 'Все камни', diamond: 'Бриллиант', sapphire: 'Сапфир', emerald: 'Изумруд', ruby: 'Рубин', pearl: 'Жемчуг', otherStone: 'Другие камни',
    form: 'Форма эскиза студии', anyForm: 'Все формы', single: 'Одиночное кольцо', pair: 'Пара колец', fold: 'Подвеска со складкой', apply: 'Применить фильтры',
    all: 'Все украшения', ring: 'Кольца', pendant: 'Подвески', earrings: 'Серьги', necklace: 'Колье', bracelet: 'Браслеты', other: 'Другие украшения',
    search: 'Поиск', hint: 'Название, артикул, металл или камень', type: 'Вид украшения', results: 'Результаты поиска',
    empty: 'Украшений с такими параметрами нет.', reset: 'Сбросить фильтры', find: 'Для поиска по названию или артикулу используйте поиск по странице в браузере.',
    browse: 'Отфильтровать всю коллекцию', indexTitle: 'Указатель украшений', grid: 'Открыть фотокаталог', previous: 'Назад', next: 'Далее',
    pagination: 'Страницы коллекции', page: 'Страница {n} из {total}', failed: 'Не удалось загрузить поиск.', retry: 'Попробовать снова', photo: 'Фото недоступно'
  }
};

export const catalogPageSize = 36;
export const catalogFacets = {
  kind: {'': 'all', ring: 'ring', earrings: 'earrings', pendant: 'pendant', necklace: 'necklace', bracelet: 'bracelet', other: 'other'},
  metal: {'': 'anyMetal', gold: 'gold', 'yellow-gold': 'yellow', 'white-gold': 'white', 'rose-gold': 'rose', silver: 'silver', platinum: 'platinum'},
  stone: {'': 'anyStone', diamond: 'diamond', sapphire: 'sapphire', emerald: 'emerald', ruby: 'ruby', pearl: 'pearl', other: 'otherStone'},
  form: {'': 'anyForm', 'single-band': 'single', pair: 'pair', fold: 'fold'}
};
const emptyProducts = [];
const catalogCache = new WeakMap();

function normalize(text, language) {
  return text.normalize('NFKC').toLocaleLowerCase(language).replaceAll('ё', 'е').trim();
}
function productRows(language, products) {
  let byLanguage = catalogCache.get(products);
  if (!byLanguage) { byLanguage = new Map(); catalogCache.set(products, byLanguage); }
  if (byLanguage.has(language)) return byLanguage.get(language);
  const copy = catalogCopy[language];
  const studies = getStudies(language).map(study => ({
    id: study.id, name: study.name, spec: study.spec, alt: study.alt, study,
    tags: {kind: [study.type], metal: [study.metal], stone: [], form: [study.designForm]},
    originalText: [study.id.replaceAll('-', ' '), study.body, study.detail, study.alt, study.spec]
  }));
  const imported = products.map(product => {
    const presentation = productPresentation(product, language);
    const reportedTags = (key, tags) => [...new Set((Array.isArray(tags) ? tags : []).filter(tag => tag && Object.hasOwn(catalogFacets[key], tag)))];
    const metal = reportedTags('metal', product.metalTags);
    const stone = reportedTags('stone', product.stoneTags);
    const kind = product.kind && Object.hasOwn(catalogFacets.kind, product.kind) ? product.kind : 'other';
    const photos = Array.isArray(product.photos) ? product.photos : [];
    const usable = value => Boolean(catalogPhoto(value, file => file));
    const photo = photos.find(usable);
    const alternatePhoto = photos.find(value => value !== photo && usable(value));
    if (metal.some(tag => tag.endsWith('-gold')) && !metal.includes('gold')) metal.push('gold');
    return {
      id: product.id, name: presentation.title, spec: presentation.material || presentation.category, sku: product.sku,
      photo, alternatePhoto, tags: {kind: [kind], metal, stone, form: []},
      originalText: [product.title, product.sku, product.brand, product.material, product.stones, presentation.category,
        presentation.material, presentation.stones]
    };
  });
  const rows = [...imported];
  studies.forEach((study, index) => rows.splice(Math.min(rows.length, 3 + 9 * index), 0, study));
  for (const row of rows) {
    row.language = language;
    const labels = Object.entries(row.tags).flatMap(([key, values]) => values.map(value => copy[catalogFacets[key][value]]));
    row.search = normalize([row.name, ...row.originalText, ...labels, ...Object.values(row.tags).flat()].filter(Boolean).join(' '), language);
    delete row.originalText;
  }
  byLanguage.set(language, rows);
  return rows;
}
export function catalogSelection(language, params, products = emptyProducts, staticPage = 1) {
  const rows = productRows(language, products);
  const q = (params.get('q') || '').trim().slice(0, 160);
  const itemParam = params.get('item');
  const item = itemParam && rows.some(row => row.id === itemParam) ? itemParam : '';
  const words = normalize(q, language).split(/\s+/).filter(Boolean);
  const choices = {}, counts = {};
  for (const [key, labels] of Object.entries(catalogFacets)) {
    const value = params.get(key) || '';
    choices[key] = Object.hasOwn(labels, value) ? value : '';
    counts[key] = Object.fromEntries(Object.keys(labels).map(tag => [tag, 0]));
  }
  const results = [];
  for (const row of rows) {
    if ((item && row.id !== item) || !words.every(word => row.search.includes(word))) continue;
    const missing = Object.keys(choices).filter(key => choices[key] && !row.tags[key].includes(choices[key]));
    if (!missing.length) results.push(row);
    if (missing.length > 1) continue;
    for (const key of missing.length ? missing : Object.keys(choices)) {
      counts[key]['']++;
      for (const tag of row.tags[key]) if (tag && Object.hasOwn(counts[key], tag)) counts[key][tag]++;
    }
  }
  const pages = Math.max(1, Math.ceil(results.length / catalogPageSize));
  const rawPage = params.get('page') || String(staticPage);
  const page = /^\d+$/.test(rawPage) ? Math.max(1, Math.min(pages, Number(rawPage))) : 1;
  return {q, ...choices, item, counts, results, kinds: new Set(rows.map(row => row.tags.kind[0])), filtered: Boolean(q || item || Object.values(choices).some(Boolean)), page, pages,
    visible: results.slice((page - 1) * catalogPageSize, page * catalogPageSize)};
}

export function catalogCount(language, value) {
  const n = new Intl.NumberFormat(language).format(value);
  if (language === 'hy') return n + ' զարդ';
  if (language === 'ka') return n + ' სამკაული';
  if (language === 'ru') {
    const form = new Intl.PluralRules(language).select(value);
    return n + (form === 'one' ? ' украшение' : form === 'few' ? ' украшения' : ' украшений');
  }
  return n + (value === 1 ? ' piece' : ' pieces');
}

export function catalogOptions(copy, selection, key, language, showCounts = true) {
  const number = new Intl.NumberFormat(language);
  return Object.entries(catalogFacets[key]).map(([value, label]) =>
    '<option value="' + value + '"' + (selection[key] === value ? ' selected' : '') + '>' +
    escapeHtml(copy[label]) + (showCounts ? ' (' + number.format(selection.counts[key][value]) + ')' : '') + '</option>').join('');
}

export function catalogLink(base, selection = {}, hash = '') {
  const [path, search] = base.split('#')[0].split('?');
  const params = new URLSearchParams(search);
  for (const key of ['q', 'kind', 'metal', 'stone', 'form', 'item', 'page']) {
    const value = selection[key];
    if (value && (key !== 'page' || value > 1)) params.set(key, value); else params.delete(key);
  }
  return path + (params.size ? '?' + params : '') + hash;
}

export function catalogPhoto(path, imageLink) {
  if (typeof path !== 'string') return '';
  if (/^photos\/[a-f0-9]{2}\/[a-f0-9]+\.webp$/i.test(path)) return imageLink('catalog-data/' + path);
  try {
    const url = new URL(path);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function cardAttributes(row) {
  return Object.entries(row.tags).map(([key, tags]) => ' data-' + key + '="' + escapeHtml(tags.join(' ')) + '"').join('');
}

export function catalogCardKey(row) {
  return row.language + '/' + row.id;
}

export function catalogCards(rows, {studyLink, productLink, imageLink, copy}) {
  return rows.map(row => {
    const attributes = ' data-catalog-key="' + escapeHtml(catalogCardKey(row)) + '"' + cardAttributes(row);
    const url = (row.study ? studyLink : productLink)(row.id);
    const src = row.study ? imageLink('assets/' + row.id + '.webp') : catalogPhoto(row.photo, imageLink);
    const size = row.study ? 724 : 480;
    const alt = escapeHtml(row.study?.alt || '');
    const picture = src ? '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" width="' + size + '" height="' + size +
      '" alt="' + alt + '" src="' + escapeHtml(src) + '">' : '';
    const alternate = row.alternatePhoto?.startsWith('photos/') && catalogPhoto(row.alternatePhoto, imageLink)
      ? ' data-catalog-alternate="' + escapeHtml(row.alternatePhoto) + '"' : '';
    const retry = src ? '<div class="catalog-retry-slot"><button type="button" data-catalog-image-retry aria-label="' +
      escapeHtml(copy.retry + ' · ' + row.name) + '">' + escapeHtml(copy.retry) + '</button></div>' : '';
    return '<li' + attributes + '><a class="piece-card" href="' + escapeHtml(url) + '">' +
      '<div class="product-frame catalog-product-frame" data-product-image data-image-state="' + (src ? 'loading' : 'error') + '"' + alternate + '>' +
      picture + '<span data-image-fallback>' + escapeHtml(copy.photo) + '</span></div>' +
      '<div class="card-caption"><div><h3>' + escapeHtml(row.name) + '</h3>' +
      (row.spec ? '<p>' + escapeHtml(row.spec) + '</p>' : '') + '</div>' +
      (row.study ? '<span class="arrow-ne" aria-hidden="true"></span>' : '') + '</div></a>' + retry + '</li>';
  }).join('');
}

export function catalogFilters(copy, selection, base) {
  return Object.entries(catalogFacets.kind).filter(([kind]) => !kind || selection.kinds.has(kind) || kind === selection.kind).map(([kind, key]) => {
    const active = kind === selection.kind ? ' aria-current="true"' : '';
    return '<a id="kind-' + (kind || 'all') + '" data-kind="' + kind + '" href="' +
      escapeHtml(catalogLink(base, {...selection, kind, page: 1})) + '"' + active + '>' + escapeHtml(copy[key]) +
      ' <span class="facet-count">' + selection.counts.kind[kind] + '</span></a>';
  }).join('');
}

export function pagination(copy, selection, link, language) {
  if (selection.pages < 2) return '';
  const number = new Intl.NumberFormat(language), page = selection.page;
  const previous = page > 1 ? '<a rel="prev" data-page="' + (page - 1) + '" href="' + escapeHtml(link(page - 1)) + '">' + escapeHtml(copy.previous) + '</a>' : '';
  const next = page < selection.pages ? '<a rel="next" data-page="' + (page + 1) + '" href="' + escapeHtml(link(page + 1)) + '">' + escapeHtml(copy.next) + '</a>' : '';
  const current = copy.page.replace('{n}', number.format(page)).replace('{total}', number.format(selection.pages));
  return previous + '<span aria-current="page">' + escapeHtml(current) + '</span>' + next;
}
