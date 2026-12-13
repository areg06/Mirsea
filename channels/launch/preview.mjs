import { escapeHtml } from '../../storefront/public/html.js';
import { normalizeLanguage, supportedLanguages } from '../../storefront/public/locales.js';
import { catalogFile, pagesFile, toolFile } from '../../storefront/public/pages-paths.js';
import { docCopy } from './doc-copy.mjs';

const landingCopy = {
  "The Mirséa brand book, design files and four-week social campaign for the ring studio.": [
    "Mirséa-ի բրենդի ուղեցույցը, դիզայնի ֆայլերը և մատանու ստուդիայի չորսշաբաթյա արշավը սոցիալական ցանցերում։",
    "Mirséa-ს ბრენდის სახელმძღვანელო, დიზაინის ფაილები და ბეჭდის სტუდიის ოთხკვირიანი კამპანია სოციალურ ქსელებში.",
    "Брендбук Mirséa, файлы дизайна и четырёхнедельная кампания студии колец в соцсетях."
  ],
  "Brand files & social launch · Mirséa": [
    "Բրենդի ֆայլեր և մեկնարկային արշավ · Mirséa",
    "ბრენდის ფაილები და საწყისი კამპანია · Mirséa",
    "Файлы бренда и запуск в соцсетях · Mirséa"
  ],
  "Mirséa home": [
    "Mirséa-ի գլխավոր էջ",
    "Mirséa-ს მთავარი გვერდი",
    "Главная страница Mirséa"
  ],
  "Studio resources": [
    "Ստուդիայի նյութեր",
    "სტუდიის მასალები",
    "Материалы студии"
  ],
  "Brand book": [
    "Բրենդի ուղեցույց",
    "ბრენდის სახელმძღვანელო",
    "Брендбук"
  ],
  "Social plan": [
    "Արշավի պլան",
    "კამპანიის გეგმა",
    "План продвижения"
  ],
  "Reel & Stories": [
    "Ռիլ և սթորիներ",
    "რილსი და სთორები",
    "Рилс и истории"
  ],
  "Instagram · Launch collection": [
    "Instagram · Մեկնարկային հավաքածու",
    "Instagram · საწყისი კოლექცია",
    "Instagram · Стартовая коллекция"
  ],
  "The opening grid": [
    "Ինը հրապարակում",
    "პირველი ცხრა პოსტი",
    "Первые девять публикаций"
  ],
  "A softened edge, two widths and a few letters on the inside. Nine posts invite people to try the choices behind a Mirséa ring.": [
    "Մեղմ կլորացված եզր, երկու լայնություն և մի քանի տառ՝ մատանու ներսում։ Ինը հրապարակումներն առաջարկում են փորձել Mirséa-ի մատանու այս տարբերակները։",
    "მომრგვალებული კიდე, ორი სიგანე და რამდენიმე ასო ბეჭდის შიგნით. ცხრა პოსტი მკითხველს Mirséa-ს ბეჭდის ამ ვარიანტების მოსინჯვას სთავაზობს.",
    "Скруглённый край, две ширины и несколько букв внутри. Девять публикаций приглашают примерить эти варианты кольца Mirséa."
  ],
  "Download all brand files": [
    "Ներբեռնել բրենդի բոլոր ֆայլերը",
    "ბრენდის ყველა ფაილის ჩამოტვირთვა",
    "Скачать все файлы бренда"
  ],
  "View the full grid": [
    "Դիտել ամբողջ շարքը",
    "ყველა პოსტის ერთად ნახვა",
    "Посмотреть всю сетку"
  ],
  "Select a tile to open its full-size artwork. The first post appears at the bottom right.": [
    "Ընտրեք պատկերը՝ ամբողջ չափով բացելու համար։ Առաջին հրապարակումը ներքևի աջ անկյունում է։",
    "სრული ზომით სანახავად აირჩიეთ სურათი. პირველი პოსტი მარჯვნივ, ქვედა კუთხეშია.",
    "Выберите изображение, чтобы открыть его в полном размере. Первая публикация находится внизу справа."
  ],
  "Finished Instagram profile, newest post first": [
    "Instagram-ի էջի տեսքը՝ ամենանոր հրապարակումը սկզբում",
    "Instagram-ის პროფილის ხედი, უახლესი პოსტით დასაწყისში",
    "Сетка профиля Instagram, начиная с последней публикации"
  ],
  "Ring studio and downloadable design brief": [
    "Մատանու ստուդիան և ներբեռնվող էսքիզի նկարագրությունը",
    "ბეჭდის სტუდია და ესკიზის ჩამოსატვირთი აღწერა",
    "Студия колец и описание эскиза для скачивания"
  ],
  "Compare a reference image and ring model": [
    "Լուսանկարի և մատանու մոդելի համեմատություն",
    "ნიმუშის ფოტოსა და ბეჭდის მოდელის შედარება",
    "Сравнение фотографии и модели кольца"
  ],
  "The Fold Pendant design study": [
    "«Ծալք» կախազարդի էսքիզը",
    "ნაკეციანი გულსაკიდის ესკიზი",
    "Эскиз подвески «Складка»"
  ],
  "Armenian initials in an engraving study": [
    "Հայերեն սկզբնատառեր՝ փորագրության էսքիզում",
    "სომხური ინიციალები გრავირების ესკიზზე",
    "Армянские инициалы на эскизе гравировки"
  ],
  "Rounded and flat band profiles": [
    "Մատանու կլորավուն և հարթ պրոֆիլներ",
    "ბეჭდის მომრგვალებული და ბრტყელი პროფილები",
    "Скруглённый и плоский профили кольца"
  ],
  "Two silver-toned bands in the Parallel Bands study": [
    "Երկու արծաթագույն մատանիներ «Զուգահեռ մատանիներ» էսքիզում",
    "ორი ვერცხლისფერი ბეჭედი პარალელური ბეჭდების ესკიზში",
    "Два серебристых кольца на эскизе «Параллельные кольца»"
  ],
  "A narrow 2 mm band and a wide 8 mm band": [
    "Նեղ՝ 2 մմ և լայն՝ 8 մմ մատանիներ",
    "ვიწრო 2 მმ-იანი და ფართო 8 მმ-იანი ბეჭდები",
    "Узкое кольцо 2 мм и широкое кольцо 8 мм"
  ],
  "Gold and silver band studies": [
    "Ոսկեգույն և արծաթագույն մատանիների էսքիզներ",
    "ოქროსფერი და ვერცხლისფერი ბეჭდების ესკიზები",
    "Эскизы золотистого и серебристого колец"
  ],
  "Soft Edge, a rounded gold-toned band": [
    "«Մեղմ եզր»՝ կլորավուն եզրով ոսկեգույն մատանի",
    "მომრგვალებულკიდიანი ოქროსფერი ბეჭედი",
    "«Мягкая грань», золотистое кольцо со скруглённым краем"
  ],
  "14 December 2026 — 10 January 2027": [
    "2026 թ. դեկտեմբերի 14 – 2027 թ. հունվարի 10",
    "2026 წლის 14 დეკემბერი – 2027 წლის 10 იანვარი",
    "14 декабря 2026 — 10 января 2027"
  ],
  "The social plan": [
    "Սոցիալական ցանցերի արշավի պլանը",
    "სოციალური ქსელების გეგმა",
    "План для соцсетей"
  ],
  "Four proposed weeks for Instagram and Facebook, starting with Armenian-language posts. Times in the calendar are local to Tbilisi.": [
    "Instagram-ի և Facebook-ի չորսշաբաթյա առաջարկվող պլան՝ սկսած հայերեն հրապարակումներից։ Օրացույցի ժամերը նշված են Թբիլիսիի ժամանակով։",
    "Instagram-ისა და Facebook-ის ოთხკვირიანი შეთავაზებული გეგმა სომხურენოვანი პოსტებით იწყება. კალენდარში დრო თბილისის მიხედვითაა მითითებული.",
    "Предложенный план для Instagram и Facebook на четыре недели начинается с публикаций на армянском. Время в календаре указано по Тбилиси."
  ],
  "Read the campaign plan": [
    "Կարդալ արշավի պլանը",
    "კამპანიის გეგმის წაკითხვა",
    "Прочитать план кампании"
  ],
  "Channels, weekly decisions and community replies": [
    "Հարթակներ, շաբաթական որոշումներ և պատասխաններ հետևորդներին",
    "არხები, ყოველკვირეული გადაწყვეტილებები და პასუხები მკითხველებს",
    "Площадки, решения по неделям и ответы подписчикам"
  ],
  "Open the caption bank": [
    "Բացել հրապարակումների տեքստերը",
    "პოსტების ტექსტების ნახვა",
    "Открыть тексты публикаций"
  ],
  "Armenian, Georgian, Russian and English, with Armenian image descriptions": [
    "Հայերեն, վրացերեն, ռուսերեն և անգլերեն տեքստեր՝ պատկերների հայերեն նկարագրություններով",
    "სომხური, ქართული, რუსული და ინგლისური ტექსტები, სურათების სომხური აღწერებით",
    "Тексты на армянском, грузинском, русском и английском с описаниями изображений на армянском"
  ],
  "Download the editable calendar": [
    "Ներբեռնել խմբագրվող օրացույցը",
    "რედაქტირებადი კალენდრის ჩამოტვირთვა",
    "Скачать редактируемый календарь"
  ],
  "English workbook for scheduling, publication status and results": [
    "Անգլերեն Excel ֆայլ՝ ժամանակացույցի, հրապարակումների կարգավիճակի և արդյունքների համար",
    "ინგლისურენოვანი Excel-ის ფაილი გრაფიკის, პოსტების სტატუსისა და შედეგებისთვის",
    "Таблица Excel на английском для расписания, статусов и результатов"
  ],
  "Calendar CSV": [
    "Օրացույցը՝ CSV ձևաչափով",
    "კალენდარი CSV ფორმატში",
    "Календарь в CSV"
  ],
  "Social campaign ZIP": [
    "Արշավի ZIP արխիվը",
    "კამპანიის ZIP არქივი",
    "ZIP-архив кампании"
  ],
  "Vertical artwork": [
    "Ուղղահայաց նյութեր",
    "ვერტიკალური ფორმატის მასალები",
    "Вертикальные материалы"
  ],
  "One Reel, three Stories": [
    "Մեկ ռիլ, երեք սթորի",
    "ერთი რილსი და სამი სთორი",
    "Один рилс и три истории"
  ],
  "Silent ring study showing the change from 2 to 8 millimeters": [
    "Անձայն տեսանյութ՝ մատանին 2 մմ և 8 մմ լայնությամբ",
    "უხმო ვიდეო, რომელშიც ბეჭდის სიგანე 2-დან 8 მილიმეტრამდე იცვლება",
    "Видео без звука, ширина кольца меняется от 2 до 8 миллиметров"
  ],
  "Ring width in motion · MP4": [
    "Մատանու լայնության փոփոխությունը · MP4",
    "ბეჭდის სიგანის ცვლილება · MP4",
    "Как меняется ширина кольца · MP4"
  ],
  "Gold or silver poll artwork": [
    "Ոսկի՞, թե՞ արծաթ․ հարցման պատկեր",
    "გამოკითხვის ილუსტრაცია ოქროსა და ვერცხლის არჩევანზე",
    "Иллюстрация к опросу о золоте и серебре"
  ],
  "Gold or silver · Story": [
    "Ոսկի՞, թե՞ արծաթ · Սթորի",
    "ოქრო თუ ვერცხლი · სთორი",
    "Золото или серебро · История"
  ],
  "Two band widths for a Story poll": [
    "Մատանու երկու լայնություն՝ սթորիի հարցման համար",
    "ბეჭდის ორი სიგანე სთორიში გამოკითხვისთვის",
    "Две ширины кольца для опроса в истории"
  ],
  "Choosing a width · Story": [
    "Լայնության ընտրություն · Սթորի",
    "სიგანის არჩევა · სთორი",
    "Выбор ширины · История"
  ],
  "Saving a ring design brief": [
    "Մատանու էսքիզի նկարագրության պահպանում",
    "ბეჭდის ესკიზის აღწერის შენახვა",
    "Сохранение описания эскиза кольца"
  ],
  "Save the brief · Story": [
    "Պահպանել նկարագրությունը · Սթորի",
    "აღწერის შენახვა · სთორი",
    "Сохранить описание · История"
  ],
  "Open the Mirséa brand book PDF in English": [
    "Բացել Mirséa-ի բրենդի անգլերեն ուղեցույցը (PDF)",
    "Mirséa-ს ინგლისურენოვანი ბრენდის სახელმძღვანელოს გახსნა (PDF)",
    "Открыть брендбук Mirséa на английском (PDF)"
  ],
  "Cover of the Mirséa brand book": [
    "Mirséa-ի բրենդի ուղեցույցի կազմը",
    "Mirséa-ს ბრენდის სახელმძღვანელოს ყდა",
    "Обложка брендбука Mirséa"
  ],
  "Studio edition": [
    "Ստուդիայի հրատարակություն",
    "სტუდიის გამოცემა",
    "Издание студии"
  ],
  "The brand book": [
    "Բրենդի ուղեցույցը",
    "ბრენდის სახელმძღვანელო",
    "Брендбук"
  ],
  "Eighteen pages on who Mirséa serves, how the workshop speaks and how its identity appears on a box, a screen and a commission note.": [
    "Տասնութ էջ Mirséa-ի հաճախորդների, արհեստանոցի խոսելաձևի և բրենդի ձևավորման մասին՝ տուփի, էկրանի և պատվերի գրության օրինակներով։",
    "თვრამეტი გვერდი Mirséa-ს მომხმარებელზე, სახელოსნოს საუბრის სტილსა და ვიზუალურ იდენტობაზე — ყუთის, ეკრანისა და შეკვეთის ბარათის მაგალითებით.",
    "Восемнадцать страниц об аудитории Mirséa, языке мастерской и её оформлении на примере коробки, экрана и записки к заказу."
  ],
  "Read the brand book (PDF, English)": [
    "Կարդալ բրենդի ուղեցույցը (PDF, անգլերեն)",
    "ბრენდის სახელმძღვანელოს წაკითხვა (PDF, ინგლისურად)",
    "Прочитать брендбук (PDF, на английском)"
  ],
  "Open the illustrated logo guide (PDF, English)": [
    "Բացել պատկերազարդ լոգոյի ուղեցույցը (PDF, անգլերեն)",
    "ლოგოს ილუსტრირებული გზამკვლევის გახსნა (PDF, ინგლისურად)",
    "Открыть иллюстрированное руководство по логотипу (PDF, на английском)"
  ],
  "Download logos, fonts, sources and campaign": [
    "Ներբեռնել լոգոները, տառատեսակները, սկզբնաղբյուրները և արշավը",
    "ლოგოების, შრიფტების, წყაროებისა და კამპანიის ჩამოტვირთვა",
    "Скачать логотипы, шрифты, исходники и материалы кампании"
  ],
  "Mirséa · Akhaltsikhe": [
    "Mirséa · Ախալցխա",
    "Mirséa · ახალციხე",
    "Mirséa · Ахалцихе"
  ],
  "Visit the ring studio ↗": [
    "Այցելել մատանու ստուդիա ↗",
    "ბეჭდის სტუდიაში გადასვლა ↗",
    "Перейти в студию колец ↗"
  ],
  "Mirséa launch collection": [
    "Mirséa-ի մեկնարկային հավաքածու",
    "Mirséa-ს საწყისი კოლექცია",
    "Стартовая коллекция Mirséa"
  ],
  "Campaign": [
    "Արշավ",
    "კამპანია",
    "Кампания"
  ],
  "Opening grid": [
    "Առաջին հրապարակումները",
    "პირველი პოსტები",
    "Сетка публикаций"
  ],
  "Captions": [
    "Հրապարակումների տեքստեր",
    "პოსტების ტექსტები",
    "Тексты публикаций"
  ],
  "Back to the launch collection": [
    "Վերադառնալ մեկնարկային հավաքածուին",
    "საწყის კოლექციაში დაბრუნება",
    "Вернуться к стартовой коллекции"
  ],
  "Social plan · Mirséa": [
    "Արշավի պլան · Mirséa",
    "კამპანიის გეგმა · Mirséa",
    "План кампании · Mirséa"
  ],
  "Caption bank · Mirséa": [
    "Հրապարակումների տեքստեր · Mirséa",
    "პოსტების ტექსტები · Mirséa",
    "Тексты публикаций · Mirséa"
  ],
  "Jewelry catalog": [
    "Զարդերի կատալոգ",
    "სამკაულის კატალოგი",
    "Каталог украшений"
  ],
  "Language": [
    "Լեզու",
    "ენა",
    "Язык"
  ],
  "Four weeks of Instagram and Facebook posts, stories and community replies for the Mirséa ring studio.": [
    "Instagram-ի և Facebook-ի հրապարակումների, սթորիների և հետևորդների պատասխանների չորսշաբաթյա պլան Mirséa-ի մատանու ստուդիայի համար։",
    "Mirséa-ს ბეჭდის სტუდიის ოთხკვირიანი გეგმა Instagram-ისა და Facebook-ის პოსტების, სთორებისა და მკითხველებთან ურთიერთობისთვის.",
    "Четырёхнедельный план публикаций, историй и ответов подписчикам в Instagram и Facebook для студии колец Mirséa."
  ],
  "Nine Instagram captions in Armenian, Georgian, Russian and English with Armenian alt text for Mirséa’s ring design studies.": [
    "Instagram-ի ինը հրապարակումների տեքստեր հայերեն, վրացերեն, ռուսերեն և անգլերեն՝ Mirséa-ի մատանիների էսքիզների հայերեն պատկերային նկարագրություններով։",
    "Instagram-ის ცხრა პოსტის ტექსტები სომხურად, ქართულად, რუსულად და ინგლისურად, Mirséa-ს ბეჭდების ესკიზების სომხური აღწერებით.",
    "Тексты девяти публикаций Instagram на армянском, грузинском, русском и английском с описаниями изображений эскизов Mirséa на армянском."
  ]
};

const names = {en: 'English', hy: 'Հայերեն', ka: 'ქართული', ru: 'Русский'};
const metadata = {
  index: ['Brand files & social launch · Mirséa', 'The Mirséa brand book, design files and four-week social campaign for the ring studio.'],
  plan: ['Social plan · Mirséa', 'Four weeks of Instagram and Facebook posts, stories and community replies for the Mirséa ring studio.'],
  captions: ['Caption bank · Mirséa', 'Nine Instagram captions in Armenian, Georgian, Russian and English with Armenian alt text for Mirséa’s ring design studies.']
};

export function socialPageFilename(page, language) {
  if (!Object.hasOwn(metadata, page)) throw new RangeError('Unknown social resource page.');
  const code = normalizeLanguage(language);
  if (page === 'index') return (code === 'en' ? 'index' : code) + '.html';
  return page + (code === 'en' ? '' : '-' + code) + '.html';
}

function translate(original, language) {
  if (language === 'en') return original;
  const translations = landingCopy[original] ?? docCopy[original];
  return translations?.[supportedLanguages.indexOf(language) - 1] ?? original;
}

function localizedResourceLink(href, language, staticPages) {
  const localPage = /^(index|plan|captions)\.html(#[^"]*)?$/.exec(href);
  if (localPage) return socialPageFilename(localPage[1], language) + (localPage[2] ?? '');
  if (language === 'en') return href;
  if (href === '../') return staticPages ? '../' + pagesFile(null, language) : '../?lang=' + language;
  if (href === '../catalog.html') return staticPages ? '../' + catalogFile(language) : href + '?lang=' + language;
  if (href === '../band-studio.html') return staticPages ? '../' + toolFile('studio', language) : href + '?lang=' + language;
  return href;
}

function languageSwitcher(page, language) {
  const label = escapeHtml(translate('Language', language));
  const options = Object.entries(names).map(([code, name]) => {
    const current = code === language ? ' aria-current="page"' : '';
    return '<a href="' + socialPageFilename(page, code) + '" hreflang="' + code + '" lang="' + code + '"' + current + '>' + name + '</a>';
  });
  return '<details class="social-languages"><summary aria-label="' + label + ' · ' + names[language] + '">' + names[language] +
    '</summary><nav aria-label="' + label + '">' + options.join('') + '</nav></details>';
}

// The source is static project HTML. Caption examples explicitly tagged with their
// own language are publication copy and stay in that language in every edition.
function translateTemplate(template, language, staticPages) {
  const fragments = /<p lang="(?:en|hy|ka|ru)">[\s\S]*?<\/p>|<[^>]*>|[^<]+/g;
  return template.replace(fragments, fragment => {
    if (fragment.startsWith('<p lang="')) return fragment;
    if (fragment.startsWith('<')) {
      return fragment.replace(/\b(alt|aria-label|href)="([^"]+)"/g, (attribute, name, encoded) => {
        const value = encoded.replaceAll('&amp;', '&');
        const result = name === 'href' ? localizedResourceLink(value, language, staticPages) : translate(value, language);
        return result === value ? attribute : name + '="' + escapeHtml(result) + '"';
      });
    }
    const original = fragment.trim().replaceAll('&amp;', '&');
    const localized = translate(original, language);
    return localized === original ? fragment : fragment.replace(fragment.trim(), () => escapeHtml(localized));
  });
}

export function renderSocialPage(template, {language = 'en', page = 'index', staticPages = false, baseUrl} = {}) {
  const code = normalizeLanguage(language);
  const file = socialPageFilename(page, code);
  const [title, description] = metadata[page].map(value => escapeHtml(translate(value, code)));
  const pageUrl = name => baseUrl ? escapeHtml(new URL(name, baseUrl).href) : name;
  const links = supportedLanguages.map(lang => '<link rel="alternate" hreflang="' + lang + '" href="' + pageUrl(socialPageFilename(page, lang)) + '">');
  links.push('<link rel="alternate" hreflang="x-default" href="' + pageUrl(socialPageFilename(page, 'en')) + '">');
  if (baseUrl) links.push('<link rel="canonical" href="' + pageUrl(file) + '">', '<meta property="og:url" content="' + pageUrl(file) + '">');
  const head = [
    '<meta name="description" content="' + description + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Mirséa">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:image" content="' + pageUrl('grid.jpg') + '">',
    '<meta property="og:image:alt" content="' + escapeHtml(translate('Finished Instagram profile, newest post first', code)) + '">',
    ...links
  ];
  let source = template.replace(/<meta name="description"[^>]*>\s*/, '');
  if (page !== 'index') {
    source = source.replace('<a href="../brand/Mirsea-Brand-Book.pdf">Brand book</a>', '<a href="../brand/Mirsea-Brand-Book.pdf" hreflang="en">Read the brand book (PDF, English)</a>')
      .replace('</footer>', '<a href="../">Mirséa · Akhaltsikhe</a></footer>');
  }
  return translateTemplate(source, code, staticPages)
    .replace('<html lang="en">', '<html lang="' + code + '">')
    .replace('</header>', () => languageSwitcher(page, code) + '</header>')
    .replace('</head>', () => head.join('\n') + '\n</head>');
}
