import { getStudies } from './studies.js';
import { renderStudyCard } from './study-card.js';
import { escapeHtml } from './html.js';

export const catalogCopy = {
  en: {
    filters: 'Filters', metal: 'Pictured metal', anyMetal: 'All tones', goldTone: 'Gold tone', silverTone: 'Silver tone',
    form: 'Design form', anyForm: 'All forms', single: 'Single band', pair: 'Pair of bands', fold: 'Folded pendant', apply: 'Apply filters',
    title: 'Design studies', description: 'Explore Mirséa’s original ring and pendant designs.',
    all: 'All studies', ring: 'Rings', pendant: 'Pendants', gold: 'Gold', silver: 'Silver',
    search: 'Search', hint: 'Name, metal or finish', type: 'Jewelry type', results: 'Design studies',
    empty: 'No studies match these choices.', reset: 'Clear filters', find: 'Use your browser’s Find command to search the collection.'
  },
  hy: {
    filters: 'Զտիչներ', metal: 'Մետաղի երանգը նկարում', anyMetal: 'Բոլոր երանգները', goldTone: 'Ոսկեգույն', silverTone: 'Արծաթագույն',
    form: 'Զարդի ձևը', anyForm: 'Բոլոր ձևերը', single: 'Մեկ մատանի', pair: 'Զույգ մատանիներ', fold: 'Ծալքով կախազարդ', apply: 'Կիրառել զտիչները',
    title: 'Զարդերի էսքիզներ', description: 'Բացահայտեք Mirséa-ի հեղինակային մատանիների և կախազարդերի էսքիզները։',
    all: 'Բոլոր էսքիզները', ring: 'Մատանիներ', pendant: 'Կախազարդեր', gold: 'Ոսկի', silver: 'Արծաթ',
    search: 'Որոնել', hint: 'Անուն, մետաղ կամ մշակում', type: 'Զարդի տեսակ', results: 'Զարդերի էսքիզներ',
    empty: 'Այս ընտրությանը համապատասխան էսքիզ չկա։', reset: 'Մաքրել զտիչները', find: 'Հավաքածուում որոնելու համար օգտվեք դիտարկիչի որոնման գործառույթից։'
  },
  ka: {
    filters: 'ფილტრები', metal: 'ლითონის ტონი სურათზე', anyMetal: 'ყველა ტონი', goldTone: 'ოქროსფერი', silverTone: 'ვერცხლისფერი',
    form: 'სამკაულის ფორმა', anyForm: 'ყველა ფორმა', single: 'ერთი ბეჭედი', pair: 'ბეჭდების წყვილი', fold: 'მოკეცილი გულსაკიდი', apply: 'ფილტრების გამოყენება',
    title: 'სამკაულების ესკიზები', description: 'დაათვალიერეთ Mirséa-ს ბეჭდებისა და გულსაკიდების საავტორო ესკიზები.',
    all: 'ყველა ესკიზი', ring: 'ბეჭდები', pendant: 'გულსაკიდები', gold: 'ოქრო', silver: 'ვერცხლი',
    search: 'ძიება', hint: 'სახელი, ლითონი ან დამუშავება', type: 'სამკაულის ტიპი', results: 'სამკაულების ესკიზები',
    empty: 'ამ პირობების შესაბამისი ესკიზი ვერ მოიძებნა.', reset: 'ფილტრების გასუფთავება', find: 'კოლექციაში საძიებლად გამოიყენეთ ბრაუზერის ძიების ფუნქცია.'
  },
  ru: {
    filters: 'Фильтры', metal: 'Оттенок металла на фото', anyMetal: 'Все оттенки', goldTone: 'Золотистый', silverTone: 'Серебристый',
    form: 'Форма украшения', anyForm: 'Все формы', single: 'Одиночное кольцо', pair: 'Пара колец', fold: 'Подвеска со складкой', apply: 'Применить фильтры',
    title: 'Эскизы украшений', description: 'Рассмотрите авторские эскизы колец и подвесок Mirséa.',
    all: 'Все эскизы', ring: 'Кольца', pendant: 'Подвески', gold: 'Золото', silver: 'Серебро',
    search: 'Поиск', hint: 'Название, металл или отделка', type: 'Вид украшения', results: 'Эскизы украшений',
    empty: 'Эскизов с такими параметрами нет.', reset: 'Сбросить фильтры', find: 'Для поиска по коллекции используйте поиск по странице в вашем браузере.'
  }
};

const facets = {
  kind: {field: 'type', labels: {'': 'all', ring: 'ring', pendant: 'pendant'}},
  metal: {field: 'metal', labels: {'': 'anyMetal', gold: 'goldTone', silver: 'silverTone'}},
  form: {field: 'designForm', labels: {'': 'anyForm', 'single-band': 'single', pair: 'pair', fold: 'fold'}}
};
function normalize(value, language) {
  return value.normalize('NFKC').toLocaleLowerCase(language).trim();
}

export function catalogSelection(language, params) {
  const studies = getStudies(language);
  const q = (params.get('q') || '').trim().slice(0, 160);
  const item = studies.some(study => study.id === params.get('item')) ? params.get('item') : '';
  const words = normalize(q, language).split(/\s+/).filter(Boolean);
  const copy = catalogCopy[language], choices = {};
  for (const [key, facet] of Object.entries(facets)) {
    const value = params.get(key) || '';
    choices[key] = Object.hasOwn(facet.labels, value) ? value : '';
  }
  const candidates = studies.filter(study => {
    if (item && item !== study.id) return false;
    const text = normalize([study.id.replaceAll('-', ' '), study.name, study.spec, study.detail, study.body, study.alt,
      study.type, study.metal, copy[study.metal], copy[study.type], copy[facets.form.labels[study.designForm]],
      copy[facets.metal.labels[study.metal]]].join(' '), language);
    return words.every(word => text.includes(word));
  });
  const matches = (study, except) => Object.entries(facets).every(([key, facet]) =>
    key === except || !choices[key] || study[facet.field] === choices[key]);
  // Counts answer what would happen if this one choice changed, leaving other facets in place.
  const counts = {};
  for (const [key, facet] of Object.entries(facets)) {
    const eligible = candidates.filter(study => matches(study, key));
    counts[key] = {};
    for (const value of Object.keys(facet.labels)) {
      counts[key][value] = value ? eligible.filter(study => study[facet.field] === value).length : eligible.length;
    }
  }
  return {q, ...choices, item, counts, results: candidates.filter(study => matches(study))};
}

export function catalogCount(language, value) {
  const n = new Intl.NumberFormat(language).format(value);
  if (language === 'hy') return n + ' էսքիզ';
  if (language === 'ka') return n + ' ესკიზი';
  if (language === 'ru') {
    const form = new Intl.PluralRules(language).select(value);
    return n + (form === 'one' ? ' эскиз' : form === 'few' ? ' эскиза' : ' эскизов');
  }
  return n + (value === 1 ? ' study' : ' studies');
}

export function catalogOptions(copy, selection, key, language, showCounts = true) {
  const number = new Intl.NumberFormat(language), facet = facets[key];
  return Object.entries(facet.labels).map(([value, label]) =>
    '<option value="' + value + '"' + (selection[key] === value ? ' selected' : '') + '>' +
    escapeHtml(copy[label]) + (showCounts ? ' (' + number.format(selection.counts[key][value]) + ')' : '') + '</option>').join('');
}

// The static exporter uses relative paths while the live storefront uses localized query URLs.
export function catalogLink(base, {q = '', kind = '', metal = '', form = '', item = ''} = {}, hash = '') {
  const [path, search] = base.split('#')[0].split('?');
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries({q, kind, metal, form, item})) {
    if (value) params.set(key, value); else params.delete(key);
  }
  return path + (params.size ? '?' + params : '') + hash;
}

export function catalogCards(studies, studyLink, imageLink) {
  return studies.map(study => '<li data-kind="' + escapeHtml(study.type) + '" data-metal="' + escapeHtml(study.metal) +
    '" data-form="' + escapeHtml(study.designForm) + '">' +
    renderStudyCard(study, studyLink(study.id), imageLink(study.id)) + '</li>').join('');
}

export function catalogFilters(copy, selection, base) {
  return Object.keys(facets.kind.labels).map(kind => {
    const hash = kind ? '#kind-' + kind : '#kind-all';
    const label = kind ? copy[kind] : copy.all;
    const current = kind === selection.kind ? ' aria-current="true"' : '';
    return '<a id="' + hash.slice(1) + '" data-kind="' + kind + '" href="' +
      escapeHtml(catalogLink(base, {...selection, kind})) + '"' + current + '>' + escapeHtml(label) + ' <span class="facet-count">' + selection.counts.kind[kind] + '</span></a>';
  }).join('');
}
