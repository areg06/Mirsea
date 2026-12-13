import { supportedLanguages, normalizeLanguage } from './locales.js';
import { terms } from './product-terms.js';

const kindLabels = {ring:'rings', earrings:'earrings', pendant:'pendants', necklace:'necklaces', bracelet:'bracelets', other:'jewelry'};
const categories = {
  'Rings':'rings','Кольца':'rings','Earrings':'earrings','Серьги':'earrings','Браслеты':'bracelets','Подвески':'pendants',
  'Колье':'necklaces','Pendants & Necklaces':'mixedNeck','Bangles & Bracelets':'bangles','Crosses':'crosses','Chains':'chains'
};
const copy = Object.fromEntries(supportedLanguages.map((lang, i) => [lang, Object.fromEntries(Object.entries(terms).map(([key, row]) => [key, row[i]]))]));
export function productType(kind, language = 'en') {
  return copy[normalizeLanguage(language)][kindLabels[kind] || 'jewelry'];
}

const fold = s => s.toLowerCase().replaceAll('ё', 'е').trim();
const alias = (source, term) => source.split('|').map(word => [fold(word), term]);
const minerals = Object.fromEntries([
  ...alias('Бриллиант|Бриллианты|Diamond','diamond'), ...alias('Розовый бриллиант','pinkDiamond'),
  ...alias('Pearl','pearl'), ...alias('Перламутр|Mother of pearl','nacre'), ...alias('Белый перламутр','whiteNacre'),
  ...alias('Серый перламутр','greyNacre'), ...alias('Розовый перламутр','pinkNacre'), ...alias('Турмалин','tourmaline'),
  ...alias('Изумруд','emerald'), ...alias('Сапфир|Cапфиры|Сапфиры','sapphire'), ...alias('Желтый сапфир','yellowSapphire'),
  ...alias('Рубин','ruby'), ...alias('Сердолик','carnelian'), ...alias('Бирюза|Turquoise','turquoise'),
  ...alias('Гранаты-цавориты','tsavorite'), ...alias('Малахит|Malachite','malachite'), ...alias('Родолит|Rhodolite','rhodolite'),
  ...alias('Оникс|Onyx','onyx'), ...alias('Халцедон','chalcedony'), ...alias('Розовый халцедон','pinkChalcedony'),
  ...alias('Тигровый глаз','tigerEye'), ...alias('Лазурит','lapis'), ...alias('Агат','agate'), ...alias('Синий агат','blueAgate'),
  ...alias('Зеленый агат','greenAgate'), ...alias('Красный агат','redAgate'), ...alias('Розовая эмаль','pinkEnamel'),
  ...alias('Черная керамика','blackCeramic'), ...alias('Гранат','garnet'), ...alias('Петерсит','pietersite'),
  ...alias('Цитрин|Citrine','citrine'), ...alias('Аквамарин','aquamarine'), ...alias('Хризолит|Chrysolite','peridot'),
  ...alias('Topaz','topaz'), ...alias('Голубой топаз','blueTopaz'), ...alias('London blue topaz','londonTopaz'),
  ...alias('Swiss topaz','swissTopaz'), ...alias('Аметисы|Аметисты|Аметист|Amethyst','amethyst'), ...alias('Розовый овал','pinkOval')
]);
const stoneShapes = Object.fromEntries([
  ...alias('Круглая огранка|Round-cut','round'), ...alias('Багетная огранка','baguette'),
  ...alias('Круглая огранка и огранка «маркиза»|Круглая огранка и огранки «маркиза»','bothCuts'),
  ...alias('Princess-cut','princess'), ...alias('Asscher-cut','asscher'), ...alias('Pear-shape','pear'),
  ...alias('Oval-cut','oval'), ...alias('Cushion-cut','cushion'), ...alias('Emerald-cut','emeraldCut')
]);
const ceramicColors = Object.fromEntries([
  ...alias('Pearl white','pearlyWhite'), ...alias('Pearl bronze','pearlyBronze'), ...alias('Pearl anthracite','pearlyAnthracite'),
  ...alias('Deep blue','deepBlue'), ...alias('Sky blue','skyBlue'), ...['black','white','yellow','red','green','orange','brown'].map(c => [c,c])
]);
const prefixes = Object.fromEntries([
  ...alias('Серьга-пусета и серьга в виде цепочки','chainEarring'), ...alias('Реверсивное кольцо','reversible'),
  ...alias('Браслет на шнурке','cord'), ...alias('Теннисный браслет','tennis'), ...alias('Длинное колье','longNeck'),
  ...alias('Колье-чокер','choker'), ...alias('Серьги-кольца','hoops'), ...alias('Моносерьга','singleEarring'), ...alias('Пуссеты','stud'),
  ...alias('Серьги','earringPair'), ...alias('Серьга','earring'), ...alias('Кольца','ringPlural'), ...alias('Кольцо','ring'),
  ...alias('Колье','necklace'), ...alias('Подвеска','pendant'), ...alias('Браслет','bracelet')
]);
const nounPrefix = new RegExp('^(' + Object.keys(prefixes).join('|') + ')(?=[\\s,]|$)\\s*', 'iu');
const nounSuffix = /\b(earrings|cuff|ring|pendant|chain|necklace|cross|bangle|bracelet)$/i;
const titlePhrases = Object.fromEntries([
  ...alias('с подвеской с бриллиантовым паве','withPendantPave'), ...alias('с бриллиантовым паве|бриллиантовым паве','withPave'),
  ...alias('с двойной цепочкой','doubleChain'), ...alias('божья коровка с раскрытыми крылышками','ladybug'),
  ...alias('цветок сливы','plum'), ...alias('большой клевер','clover'), ...alias('с перфорацией','cutwork'),
  ...alias('классическая модель|Classic','classic'), ...alias('маленькая модель|Small','small'), ...alias('средняя модель|Medium','medium'),
  ...alias('широкая модель','wide'), ...alias('узкое','narrow'), ...alias('двойной|Double','double'), ...alias('Large','large'),
  ...alias('искуственный|искусственный','synthetic'), ...alias('лабораторный','lab'), ...alias('природный','natural'),
  ...alias('с бриллиантом|бриллиант','diamond'), ...alias('с бирюзой','turquoise'), ...alias('с малахитом','malachite'),
  ...alias('сапфир','sapphire'), ...alias('рубин','ruby'), ...alias('турмалин','tourmaline'), ...alias('изумруд','emerald'),
  ...alias('мотивов|мотива','motifs'), ...alias('цветков|цветка','flowers'), ...alias('кушон','cushion'), ...alias('груша','pear'),
  ...alias('овал','oval'), ...alias('круг','round'), ...alias('квадрат','square'), ...alias('сердце','heart'),
  ...alias('маркиз','marquise'), ...alias('радиант','radiant'), ...alias('крест','cross'), ...alias('бабочка','butterfly'),
  ...alias('капля','drop'), ...alias('паве','pave'), ...alias('розовый бриллиант','pinkDiamond'),
  ...alias('Pink Sapphire and Diamond','pinkSapphiresAndDiamonds'), ...alias('diamonds','diamonds')
]);
const phraseMatcher = new RegExp('(?<![\\p{L}])(' + Object.keys(titlePhrases).sort((a,b) => b.length-a.length).join('|') + ')(?![\\p{L}])', 'giu');
const formatters = Object.fromEntries(supportedLanguages.map(lang => [lang, new Intl.NumberFormat(lang, {maximumFractionDigits:8, useGrouping:false})]));
const and = {en:'and', hy:'և', ka:'და', ru:'и'};
const russianCount = new Intl.PluralRules('ru');
function diamondCount(n, language, words) {
  if (language === 'ru') {
    const form = {one:'бриллиант', few:'бриллианта', many:'бриллиантов', other:'бриллианта'};
    return n + ' ' + form[russianCount.select(Number(n))];
  }
  return n + ' ' + (language === 'en' && Number(n) !== 1 ? words.diamonds : words.diamond).toLowerCase();
}
const upperFirst = (s, language) => language === 'ka' ? s : s.slice(0,1).toUpperCase() + s.slice(1);
const decimal = Object.fromEntries(supportedLanguages.map(lang => [lang, formatters[lang].formatToParts(1.1).find(part => part.type === 'decimal').value]));
const splitDecimals = /,(?!\d)/;
function quantities(value, language, words) {
  return value.replace(/(\d+(?:[.,]\d+)?)\s*(карата|карат|ct|мм|mm|см|cm)(?!\p{L})/giu, (_, number, unit) => {
    const name = /^(?:мм|mm)$/i.test(unit) ? 'mm' : /^(?:см|cm)$/i.test(unit) ? 'cm' : 'ct';
    return number.replace(/[,.]/, decimal[language]) + ' ' + words[name];
  });
}
function titleDetails(text, language, words) {
  const joined = text.replace(/(?<!\p{L})и(?!\p{L})/gu, and[language]);
  return quantities(joined, language, words)
    .replace(phraseMatcher, match => words[titlePhrases[fold(match)]].toLowerCase())
    .replace(/(\d+) (?:diamonds?|бриллианты|ադամանդներ|ბრილიანტები)(?!\p{L})/giu, (_, n) => diamondCount(n,language,words));
}
function productTitle(row, language, words) {
  const title = row.title?.trim() || '';
  if (!title) return upperFirst(words[kindLabels[row.kind] || 'jewelry'],language);
  if (language === 'ru' && row.language === 'ru') return quantities(title.replace(/искуственн/g, 'искусственн'), language, words)
    .split(splitDecimals).map((part,i) => i && /[a-z]/i.test(part) ? titleDetails(part,language,words) : part).join(',');
  // Collection names can contain real words (e.g. Molecules of Happiness), retained verbatim.
  const prefix = title.match(nounPrefix);
  const suffix = title.match(nounSuffix);
  let rest = title, noun = '';
  if (prefix) { noun = prefixes[fold(prefix[1])]; rest = title.slice(prefix[0].length); }
  else if (suffix) { noun = suffix[1].toLowerCase() === 'earrings' ? 'earringPair' : suffix[1].toLowerCase(); rest = title.slice(0,suffix.index).trim(); }
  const [first,...after] = rest.split(splitDecimals);
  const inline = first.search(/(?:^|\s)(?:с |узкое |паве |[0-9.,]+\s*(?:ct|карата?|мм|см|mm|cm)(?!\p{L}))/iu);
  const name = (inline < 0 ? first : first.slice(0, inline)).trim();
  const lead = !noun ? name : language === 'ru' ? [upperFirst(words[noun],language),name].filter(Boolean).join(' ') :
    name ? name + ' ' + words[noun] : upperFirst(words[noun],language);
  if (inline >= 0) after.unshift(first.slice(inline).trim());
  return [lead, ...after.map(part => titleDetails(part.trim(),language,words))].filter(Boolean).join(' · ');
}

const metalColors = {white:'whiteGold', yellow:'yellowGold', rose:'roseGold', белое:'whiteGold', желтое:'yellowGold', розовое:'roseGold'};
function materialLabel(text, words) {
  if (!text) return '';
  const normalized = fold(text);
  const metals = [...normalized.matchAll(/white|yellow|rose|белое|желтое|розовое/g)].map(match => words[metalColors[match[0]]]);
  if (!metals.length) {
    if (/платина|platinum/.test(normalized)) metals.push(words.platinum);
    else if (/silver|серебро/.test(normalized)) metals.push(words.silver);
    else if (/gold|золото/.test(normalized)) metals.push(words.gold);
  }
  const karat = normalized.match(/(\d+)\s*k\b/);
  const fineness = normalized.match(/(\d{3})\s*[°‰]/);
  const assay = karat ? karat[1] + words.karat : fineness ? fineness[1] + '‰' : '';
  return [metals.join(' / '), assay].filter(Boolean).join(' · ');
}
function trait(text, map, words) {
  return typeof text === 'string' && map[fold(text)] ? words[map[fold(text)]] : '';
}
function stoneMeasurements(value, language, words) {
  return quantities(value,language,words)
    .replace(/(\d)x(?=\d)/gi,'$1×')
    .replace(/\band\b/g,and[language])
    .replace(/total approximate weight/gi,words.totalApprox)
    .replace(/approximate weight/gi,words.approx)
    .replace(/center stone(s?) ([a-z-]+) diamond(?:s?)/gi, (_, plural, cut) =>
      (plural ? words.centers : words.center) + ' · ' + trait(cut,stoneShapes,words));
}
function presentedSpecs(row,language,words) {
  const output = [];
  const put = (key,value) => { if (value) output.push([words[key],String(value)]); };
  const number = value => Number.isFinite(Number(value)) && Number(value)>0 ? formatters[language].format(value) : '';
  const weight = grams => number(grams) && number(grams) + ' ' + words.g;
  const metal = materialLabel(row.material,words);
  put('brand',row.brand);
  put('sku',row.sku || row.specifications?.['Product code']);
  put('metal',metal);
  const names = new Set();
  const specs = row.specifications || {};
  if (specs.Diamonds) {
    names.add(words.diamond);
    put('diamonds',stoneMeasurements(specs.Diamonds,language,words));
  }
  if (specs.Gemstones) {
    const parts = specs.Gemstones.split(splitDecimals).map(segment => {
      const [gem, attributes] = segment.trim().split(/\s+-\s+/);
      const label = trait(gem,minerals,words);
      if (label) names.add(label);
      return [label, attributes && stoneMeasurements(attributes,language,words)].filter(Boolean).join(' · ');
    });
    put('stones',parts.filter(Boolean).join(' / '));
  }
  put('ceramic',specs.Ceramic?.split(',').map(color => trait(color,ceramicColors,words)).filter(Boolean).join(' / '));
  const detailed = new Set();
  for (const detail of row.stoneDetails || []) {
    const label = trait(detail.name,minerals,words);
    if (!label) continue;
    names.add(label);
    detailed.add(label);
    const origin = trait(detail.origin,{природный:'natural',лабораторный:'lab'},words);
    const cut = trait(detail.shape,stoneShapes,words);
    const color = trait(detail.color,ceramicColors,words);
    const carat = number(detail.carat);
    const count = number(detail.count);
    const facts = [origin,cut,color,carat && carat + ' ' + words.ct,count && count + ' ' + words.pcs].filter(Boolean);
    if (facts.length) output.push([label,facts.join(' · ')]);
    else put('stones',label);
  }
  if (Array.isArray(row.stones)) {
    const remaining = new Set();
    for (const raw of row.stones) {
      const label = trait(raw,minerals,words);
      if (label) { names.add(label); if (!detailed.has(label)) remaining.add(label); }
    }
    put('stones',[...remaining].join(' / '));
  }
  put('size',row.sizes?.map(number).filter(Boolean).join(' / '));
  put('weight',weight(row.weightGrams));
  if (row.weightsBySizeGrams) put('sizeWeight',Object.entries(row.weightsBySizeGrams)
    .filter(([size,g]) => number(size) && number(g)).map(([size,g]) => number(size) + ' — ' + weight(g)).join(' / '));
  for (const [key,measurement] of Object.entries(row.dimensions || {})) {
    const name = key.toLowerCase().replace(/mm$/, '');
    if (['width','height','length','thickness','diameter'].includes(name) && number(measurement)) {
      put(name,number(measurement) + (/mm$/i.test(key) ? ' ' + words.mm : ''));
    }
  }
  return {material:metal, stones:[...names].join(' / '), specs:output};
}

export function productPresentation(row, language = 'en') {
  language = normalizeLanguage(language);
  const words = copy[language];
  return {title:productTitle(row,language,words), category:words[categories[row.category]] || productType(row.kind,language),
    ...presentedSpecs(row,language,words)};
}
