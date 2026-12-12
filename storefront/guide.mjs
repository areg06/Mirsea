import { escapeHtml } from './public/html.js';
import { bandParameters } from './public/band-design.js';
import { normalizeLanguage } from './public/locales.js';

const copy = {
  en: {
    title: 'Wedding band guide', metaTitle: 'Wedding band guide · Width, profile, engraving and fit · Mirséa',
    description: 'Compare 2, 5 and 8 mm wedding bands, see how the outer profile changes a ring, and prepare the engraving and sizing details for the maker.',
    lead: 'Two bands can belong together and still look different on each hand. Start by comparing their shapes. Then decide which details you want to share.',
    back: 'Back to the collection', topics: 'In this guide', model: 'Open in the ring studio', start: 'Try the 5 mm band',
    heroCaption: 'Design study · Gold tone, rounded profile, 5 mm',
    heroAlt: 'A gold-tone band with a rounded outer surface, shown at an angle.',
    width: {
      label: 'Width', title: 'How wide should the band be?',
      body: 'Band width is the distance from one edge to the other along your finger. Compare these two gold-tone models with the same rounded profile. If you wear another ring on the same finger, consider how much space the pair will take up together.',
      narrow: '2 mm · A narrow band', wide: '8 mm · A broad band',
      narrowAlt: 'A narrow 2 mm gold-tone band with a rounded edge.', wideAlt: 'The same rounded profile on a broad 8 mm gold-tone band.'
    },
    profile: {
      label: 'Profile', title: 'Rounded or flat on the outside?',
      body: 'Keep the width at 5 mm and look at the light. On the rounded band the highlight follows a curved surface. On the flat band it stretches across a distinct face. Rotate each model to see its edges. Ask the maker how the inside will be shaped to fit your finger.',
      rounded: '5 mm · Rounded', flat: '5 mm · Flat', flatAlt: 'A 5 mm gold-tone band with a flat outer face and defined edges.'
    },
    engraving: {
      label: 'Engraving', title: 'Where will your words go?',
      body: 'An inscription on the outer face is visible while you wear the ring. Inside, it is a detail you can keep between you. Send the exact letters, spaces, punctuation and capitalization you want, especially when using more than one script.',
      proof: 'Ask the maker to show the proposed lettering on your chosen width. Agree on spelling, scale and position before engraving.',
      caption: 'Engraving study with fictional Armenian initials.', alt: 'Close view of the fictional initials Ա · Մ engraved inside a gold-tone band.'
    },
    sizing: {
      label: 'Sizing', title: 'Find the fit for each hand',
      steps: [
        ['Choose the finger.', 'Bring a ring that fits that finger if you have one. Tell the maker which hand you wear it on.'],
        ['Try a similar width.', 'A broad band can feel different from a narrow one. Try a sample close to your chosen width and check how it passes over the knuckle.'],
        ['Write down the system.', 'Record the size and the sizing system for each partner. If the maker asks for a measurement, specify whether it is the inside diameter or circumference and give the unit.']
      ]
    },
    brief: {
      label: 'Your brief', title: 'Give the maker a starting point',
      body: '“A 5 mm silver band with a rounded outside. We’d like to see how our initials fit on the inside.” Add your preferred finish, any sizing notes and the date you have in mind. The maker can then discuss the final details with you.',
      action: 'Open this silver band', study: 'View the Parallel Bands study', alt: 'A rounded silver-tone band, 5 mm wide.'
    }
  },
  hy: {
    title: 'Ամուսնական մատանու ընտրություն', metaTitle: 'Ամուսնական մատանու ընտրություն · Լայնություն, ձև, փորագրություն և չափ · Mirséa',
    description: 'Համեմատեք 2, 5 և 8 մմ լայնությամբ ամուսնական մատանիները, ընտրեք արտաքին ձևը և նախապատրաստեք փորագրության ու չափի մանրամասները վարպետի համար։',
    lead: 'Զույգ մատանիները կարող են լրացնել միմյանց և ամեն մեկի ձեռքին տարբեր տեսք ունենալ։ Սկսեք ձևերի համեմատությունից, հետո որոշեք՝ որ մանրուքներն եք ուզում ընդհանուր պահել։',
    back: 'Վերադառնալ հավաքածուին', topics: 'Այս ուղեցույցում', model: 'Բացել մատանիների ստուդիայում', start: 'Փորձել 5 մմ տարբերակը',
    heroCaption: 'Դիզայնի էտյուդ · Ոսկեգույն, կլորավուն մակերես, 5 մմ',
    heroAlt: 'Կլորավուն արտաքին մակերեսով ոսկեգույն մատանի՝ թեք դիրքով։',
    width: {
      label: 'Լայնություն', title: 'Որքա՞ն լայն մատանի ընտրել',
      body: 'Լայնությունը մատանու մի եզրից մյուսն ընկած հեռավորությունն է՝ մատի երկայնքով։ Համեմատեք նույն կլորավուն ձևով այս երկու ոսկեգույն մոդելները։ Եթե նույն մատին մեկ այլ մատանի էլ եք կրում, նկատի ունեցեք, թե երկուսը միասին որքան տեղ կզբաղեցնեն։',
      narrow: '2 մմ · Նեղ մատանի', wide: '8 մմ · Լայն մատանի',
      narrowAlt: 'Կլորավուն եզրով նեղ ոսկեգույն մատանի՝ 2 մմ լայնությամբ։', wideAlt: 'Նույն կլորավուն ձևը՝ 8 մմ լայնությամբ ոսկեգույն մատանու վրա։'
    },
    profile: {
      label: 'Արտաքին ձև', title: 'Կլորավո՞ւն, թե՞ հարթ մակերես',
      body: 'Թող լայնությունը մնա 5 մմ։ Նայեք՝ ինչպես է լույսն ընկնում երկու մատանիների վրա։ Կլորավուն մակերեսին փայլը հետևում է կորությանը, իսկ հարթ մակերեսին ընդգծում է եզրերը։ Պտտեք երկու մոդելն էլ։ Վարպետի հետ քննարկեք նաև մատանու ներսի ձևը, որպեսզի այն հարմար նստի մատին։',
      rounded: '5 մմ · Կլորավուն', flat: '5 մմ · Հարթ', flatAlt: '5 մմ լայնությամբ ոսկեգույն մատանի՝ հարթ արտաքին մակերեսով և ընդգծված եզրերով։'
    },
    engraving: {
      label: 'Փորագրություն', title: 'Որտե՞ղ տեղադրել գրությունը',
      body: 'Դրսի գրությունը երևում է մատանին կրելիս, իսկ ներսինը կարող է մնալ միայն ձեր երկուսի համար։ Ուղարկեք տեքստը ճիշտ այն տեսքով, ինչպես ուզում եք տեսնել մատանու վրա՝ մեծատառերով ու փոքրատառերով, բացատներով և կետադրությամբ։ Սա հատկապես կարևոր է տարբեր այբուբեններ համադրելիս։',
      proof: 'Խնդրեք վարպետին ցույց տալ գրության էսքիզը ձեր ընտրած լայնությամբ մատանու վրա։ Մինչև փորագրելը հաստատեք ուղղագրությունը, տառերի չափը և գրության տեղը։',
      caption: 'Փորագրության էտյուդ՝ պայմանական հայկական սկզբնատառերով։', alt: 'Ոսկեգույն մատանու ներսի կողմում փորագրված «Ա · Մ» պայմանական սկզբնատառերը՝ խոշոր պլանով։'
    },
    sizing: {
      label: 'Չափ', title: 'Ընտրեք չափն ամեն մեկի ձեռքի համար',
      steps: [
        ['Որոշեք՝ որ մատին եք կրելու։', 'Եթե ունեք այդ մատին հարմար նստող մատանի, բերեք այն չափափորձին։ Նշեք նաև՝ որ ձեռքին եք կրում։'],
        ['Փորձեք մոտ լայնության նմուշ։', 'Լայն և նեղ մատանիները կարող են տարբեր կերպ նստել մատին։ Փորձեք ձեր ընտրած լայնությանը մոտ նմուշ և ստուգեք, թե ինչպես է այն անցնում մատի հոդի վրայով։'],
        ['Նշեք չափման համակարգը։', 'Ամեն մեկիդ համար առանձին գրանցեք չափը և չափման համակարգը։ Եթե վարպետը չափում է խնդրել, հստակեցրեք՝ ներքին տրամագի՞ծն եք տալիս, թե՞ շրջագծի երկարությունը, և նշեք միավորը։']
      ]
    },
    brief: {
      label: 'Ձեր հայտը', title: 'Ինչի՞ց սկսել զրույցը վարպետի հետ',
      body: '«Ուզում ենք 5 մմ լայնությամբ արծաթե մատանի՝ կլորավուն արտաքին մակերեսով։ Կցանկանայինք տեսնել՝ ինչպես կտեղավորվեն մեր սկզբնատառերը ներսում»։ Ավելացրեք մակերեսի մշակման նախընտրությունը, չափի մանրամասները և ցանկալի ամսաթիվը։ Մնացածը կարող եք հստակեցնել վարպետի հետ։',
      action: 'Բացել այս արծաթագույն տարբերակը', study: 'Դիտել «Զուգահեռ մատանիներ» էտյուդը', alt: 'Կլորավուն արտաքին մակերեսով արծաթագույն մատանի՝ 5 մմ լայնությամբ։'
    }
  },
  ka: {
    title: 'როგორ ავირჩიოთ საქორწინო ბეჭდები', metaTitle: 'საქორწინო ბეჭდის გზამკვლევი · სიგანე, ფორმა, გრავიურა და ზომა · Mirséa',
    description: 'შეადარეთ 2, 5 და 8 მმ სიგანის საქორწინო ბეჭდები, შეარჩიეთ გარეთა პროფილი და მოამზადეთ გრავიურისა და ზომის დეტალები ოსტატთან განსახილველად.',
    lead: 'წყვილის ბეჭდები შეიძლება ერთმანეთს უხდებოდეს და თითოეულ ხელზე განსხვავებულად გამოიყურებოდეს. ჯერ ფორმები შეადარეთ, შემდეგ გადაწყვიტეთ, რომელი დეტალი გექნებათ საერთო.',
    back: 'კოლექციაში დაბრუნება', topics: 'გზამკვლევის თემები', model: 'ბეჭდის სტუდიაში გახსნა', start: 'სცადეთ 5 მმ სიგანის ბეჭედი',
    heroCaption: 'დიზაინის ესკიზი · ოქროსფერი, მომრგვალებული პროფილი, 5 მმ',
    heroAlt: 'კუთხით დანახული ოქროსფერი ბეჭედი მომრგვალებული გარეთა ზედაპირით.',
    width: {
      label: 'სიგანე', title: 'რა სიგანის ბეჭედი ავირჩიოთ?',
      body: 'სიგანე არის თითის გასწვრივ გაზომილი მანძილი ბეჭდის ერთი კიდიდან მეორემდე. ამ ორ ოქროსფერ მოდელს ერთნაირი მომრგვალებული პროფილი აქვს. თუ იმავე თითზე კიდევ ერთ ბეჭედს ატარებთ, გაითვალისწინეთ, რამდენ ადგილს დაიკავებს ორივე ერთად.',
      narrow: '2 მმ · ვიწრო ბეჭედი', wide: '8 მმ · განიერი ბეჭედი',
      narrowAlt: 'ვიწრო, 2 მმ სიგანის ოქროსფერი ბეჭედი მომრგვალებული კიდით.', wideAlt: 'იმავე მომრგვალებული პროფილის განიერი, 8 მმ სიგანის ოქროსფერი ბეჭედი.'
    },
    profile: {
      label: 'პროფილი', title: 'მომრგვალებული თუ ბრტყელი?',
      body: 'ორივე ბეჭდის სიგანე 5 მმ-ია. დააკვირდით სინათლეს. მომრგვალებულ ბეჭედზე ანარეკლი სიმრუდეს მიჰყვება, ბრტყელზე კი ზედაპირის მკაფიო კიდეებს გამოკვეთს. მოატრიალეთ ორივე მოდელი. ოსტატთან განიხილეთ შიდა ფორმაც, რომ ბეჭედი თითზე კომფორტულად მოგერგოთ.',
      rounded: '5 მმ · მომრგვალებული', flat: '5 მმ · ბრტყელი', flatAlt: '5 მმ სიგანის ოქროსფერი ბეჭედი ბრტყელი გარეთა ზედაპირითა და მკაფიო კიდეებით.'
    },
    engraving: {
      label: 'გრავიურა', title: 'სად გსურთ წარწერა?',
      body: 'გარე წარწერა ბეჭდის ტარებისას ჩანს. შიდა წარწერა კი შეიძლება მხოლოდ თქვენ ორს გქონდეთ ნანახი. ოსტატს გაუგზავნეთ ზუსტი ტექსტი სასურველი ასოებით, გამოტოვებებითა და სასვენი ნიშნებით. ეს განსაკუთრებით მნიშვნელოვანია, როდესაც წარწერაში რამდენიმე ანბანს იყენებთ.',
      proof: 'სთხოვეთ ოსტატს, გაჩვენოთ წარწერის ესკიზი თქვენ მიერ არჩეულ სიგანეზე. გრავიურამდე გადაამოწმეთ მართლწერა, ასოების ზომა და განლაგება.',
      caption: 'გრავიურის ესკიზი პირობითი სომხური ინიციალებით.', alt: 'ოქროსფერი ბეჭდის შიდა მხარეს ამოტვიფრული პირობითი სომხური ინიციალები „Ա · Մ“.'
    },
    sizing: {
      label: 'ზომა', title: 'მოირგეთ ბეჭედი თითოეულ ხელზე',
      steps: [
        ['აირჩიეთ თითი.', 'თუ გაქვთ ბეჭედი, რომელიც ამ თითზე კარგად გერგებათ, თან იქონიეთ მოსაზომად. უთხარით ოსტატს, რომელ ხელზე ატარებთ.'],
        ['მოისინჯეთ მსგავსი სიგანის ნიმუში.', 'განიერი ბეჭედი თითზე შეიძლება ვიწრო ბეჭდისგან განსხვავებულად იგრძნობოდეს. მოისინჯეთ არჩეული სიგანის მსგავსი ნიმუში და შეამოწმეთ, როგორ გადადის თითის სახსარზე.'],
        ['ჩაინიშნეთ ზომის სისტემა.', 'თითოეული თქვენგანისთვის ცალ-ცალკე ჩაიწერეთ ზომა და შესაბამისი სისტემა. თუ ოსტატი ანაზომს გთხოვთ, მიუთითეთ, შიდა დიამეტრია თუ გარშემოწერილობა, და დაურთეთ საზომი ერთეული.']
      ]
    },
    brief: {
      label: 'თქვენი განაცხადი', title: 'რით დავიწყოთ საუბარი ოსტატთან?',
      body: '„გვინდა 5 მმ სიგანის ვერცხლის ბეჭედი, გარედან მომრგვალებული. გვსურს ვნახოთ, როგორ განთავსდება ჩვენი ინიციალები შიდა მხარეს.“ დაამატეთ, როგორი ზედაპირი მოგწონთ, რა იცით ზომის შესახებ და როდის გსურთ ბეჭდის მიღება. საბოლოო დეტალებს ოსტატთან ერთად განიხილავთ.',
      action: 'გახსენით ვერცხლისფერი მოდელი', study: 'ნახეთ პარალელური ბეჭდების ესკიზი', alt: '5 მმ სიგანის ვერცხლისფერი ბეჭედი მომრგვალებული გარეთა ზედაპირით.'
    }
  },
  ru: {
    title: 'Как выбрать обручальные кольца', metaTitle: 'Как выбрать обручальные кольца · Ширина, профиль, гравировка и размер · Mirséa',
    description: 'Сравните обручальные кольца шириной 2, 5 и 8 мм, выберите наружный профиль и подготовьте пожелания по гравировке и размеру для ювелира.',
    lead: 'Парные кольца могут сочетаться и при этом выглядеть по-разному на ваших руках. Для начала сравните формы, а потом решите, какие детали у вас будут общими.',
    back: 'Вернуться к коллекции', topics: 'В этом руководстве', model: 'Открыть в студии колец', start: 'Открыть модель шириной 5 мм',
    heroCaption: 'Дизайн-этюд · Золотистый оттенок, округлый профиль, 5 мм',
    heroAlt: 'Золотистое кольцо с округлой внешней поверхностью, вид под углом.',
    width: {
      label: 'Ширина', title: 'Какую ширину выбрать?',
      body: 'Ширину измеряют от одного края ободка до другого вдоль пальца. У двух золотистых моделей ниже одинаковый округлый профиль. Если вы носите на этом пальце ещё одно кольцо, подумайте, сколько места они займут вместе.',
      narrow: '2 мм · Узкое кольцо', wide: '8 мм · Широкое кольцо',
      narrowAlt: 'Узкое золотистое кольцо шириной 2 мм с округлым краем.', wideAlt: 'Широкое золотистое кольцо шириной 8 мм с тем же округлым профилем.'
    },
    profile: {
      label: 'Профиль', title: 'Округлый или плоский снаружи?',
      body: 'Оба кольца имеют ширину 5 мм. Посмотрите, как ложится свет. На округлом ободке блик повторяет изгиб, а на плоском занимает чётко очерченную грань. Поверните модели, чтобы рассмотреть края. Внутреннюю форму и посадку на пальце стоит обсудить с ювелиром отдельно.',
      rounded: '5 мм · Округлый профиль', flat: '5 мм · Плоский профиль', flatAlt: 'Золотистое кольцо шириной 5 мм с плоской внешней поверхностью и выраженными краями.'
    },
    engraving: {
      label: 'Гравировка', title: 'Где расположить надпись?',
      body: 'Надпись снаружи видна, когда вы носите кольцо. Гравировка внутри может остаться деталью только для вас двоих. Пришлите ювелиру точный текст, сохранив регистр букв, пробелы и знаки препинания. Это особенно важно для надписей на нескольких языках.',
      proof: 'Попросите показать макет надписи на ободке выбранной ширины. Перед гравировкой согласуйте написание, размер букв и их расположение.',
      caption: 'Эскиз гравировки с вымышленными армянскими инициалами.', alt: 'Крупный план вымышленных инициалов «Ա · Մ» на внутренней стороне золотистого кольца.'
    },
    sizing: {
      label: 'Размер', title: 'Найдите посадку для каждого',
      steps: [
        ['Выберите палец.', 'Если у вас уже есть кольцо, которое хорошо сидит на этом пальце, возьмите его на примерку. Уточните, на какой руке вы его носите.'],
        ['Примерьте близкую ширину.', 'Широкий ободок может ощущаться на руке иначе, чем узкий. Попробуйте образец, близкий к выбранной ширине, и проверьте, как он проходит через сустав.'],
        ['Запишите систему размеров.', 'Для каждого из вас укажите размер и систему, в которой он измерен. Если ювелир попросил мерку, уточните, даёте ли вы внутренний диаметр или длину окружности, и укажите единицу измерения.']
      ]
    },
    brief: {
      label: 'Ваша заявка', title: 'С чего начать разговор с ювелиром',
      body: '«Хотим серебряное кольцо шириной 5 мм с округлой внешней стороной. Хотелось бы увидеть, как наши инициалы разместятся внутри». Добавьте пожелания по отделке, всё, что известно о размере, и нужную вам дату. Затем можно обсудить с ювелиром окончательные детали.',
      action: 'Открыть серебристую модель', study: 'Посмотреть эскиз «Параллельные кольца»', alt: 'Серебристое кольцо шириной 5 мм с округлой внешней поверхностью.'
    }
  }
};

const art = '/assets/guide/';
const topics = ['width', 'profile', 'engraving', 'sizing', 'brief'];

export function getGuideMeta(language) {
  const text = copy[normalizeLanguage(language)];
  return {title: text.metaTitle, description: text.description, image: art + 'gold-rounded-5.webp', alt: text.heroAlt};
}

export function renderGuide(language) {
  language = normalizeLanguage(language);
  const text = copy[language];
  const meta = getGuideMeta(language);
  function link(path, query = new URLSearchParams(), hash = '') {
    if (language !== 'en') query.set('lang', language);
    return escapeHtml(path + (query.size ? '?' + query.toString() : '') + hash);
  }
  function model(width, profile = 'rounded', metal = 'gold') {
    const piece = metal === 'silver' ? 'parallel-bands' : 'soft-edge';
    return link('/band-studio.html', bandParameters({width, profile, metal}, piece));
  }
  function specimen(file, alt, title, href, ratio) {
    return `<figure class="guide-specimen">
      <div class="guide-object"><img class="object-${file}" loading="lazy" src="${art}${file}.webp" ${ratio} alt="${escapeHtml(alt)}"></div>
      <figcaption><h3>${escapeHtml(title)}</h3><a class="line-link" href="${href}" aria-label="${escapeHtml(text.model + ' · ' + title)}">${escapeHtml(text.model)}<span class="arrow-ne" aria-hidden="true"></span></a></figcaption>
    </figure>`;
  }
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#faf6eb">
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeHtml(meta.description)}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/guide.css">
  <script type="module" src="/studio.js"></script>
</head>
<body>
  <header id="studio-header"></header>
  <main id="main" class="band-guide section-wrap">
    <div class="guide-cover">
      <div class="cover-copy">
        <a class="guide-back" href="${link('/', undefined, '#collection')}">${escapeHtml(text.back)}</a>
        <h1>${escapeHtml(text.title)}</h1>
        <p>${escapeHtml(text.lead)}</p>
        <a class="button dark" href="${model(5)}">${escapeHtml(text.start)}<span class="arrow-ne" aria-hidden="true"></span></a>
      </div>
      <figure class="guide-hero-art"><img src="${art}gold-rounded-5.webp" alt="${escapeHtml(text.heroAlt)}" width="760" height="619" fetchpriority="high"><figcaption>${escapeHtml(text.heroCaption)}</figcaption></figure>
    </div>
    <nav class="guide-contents" aria-label="${escapeHtml(text.topics)}">${topics.map(id => `<a href="#${id}">${escapeHtml(text[id].label)}</a>`).join('')}</nav>
    <section id="width" class="guide-section guide-compare" aria-labelledby="width-title">
      <div class="guide-intro"><h2 id="width-title">${escapeHtml(text.width.title)}</h2><p>${escapeHtml(text.width.body)}</p></div>
      <div class="guide-pair">
        ${specimen('gold-rounded-2', text.width.narrowAlt, text.width.narrow, model(2), 'width="747" height="557"')}
        ${specimen('gold-rounded-8', text.width.wideAlt, text.width.wide, model(8), 'width="782" height="694"')}
      </div>
    </section>
    <section id="profile" class="guide-section guide-compare" aria-labelledby="profile-title">
      <div class="guide-intro"><h2 id="profile-title">${escapeHtml(text.profile.title)}</h2><p>${escapeHtml(text.profile.body)}</p></div>
      <div class="guide-pair">
        ${specimen('gold-rounded-5', text.heroAlt, text.profile.rounded, model(5), 'width="760" height="619"')}
        ${specimen('gold-flat-5', text.profile.flatAlt, text.profile.flat, model(5, 'flat'), 'width="766" height="635"')}
      </div>
    </section>
    <section id="engraving" class="guide-section guide-engraving" aria-labelledby="engraving-title">
      <figure><img loading="lazy" src="${art}engraving-study.webp" alt="${escapeHtml(text.engraving.alt)}" width="760" height="950"><figcaption>${escapeHtml(text.engraving.caption)}</figcaption></figure>
      <div class="guide-intro"><h2 id="engraving-title">${escapeHtml(text.engraving.title)}</h2><p>${escapeHtml(text.engraving.body)}</p><p>${escapeHtml(text.engraving.proof)}</p></div>
    </section>
    <section id="sizing" class="guide-section guide-sizing" aria-labelledby="sizing-title">
      <h2 id="sizing-title">${escapeHtml(text.sizing.title)}</h2><ol>${text.sizing.steps.map(([title, detail]) => `<li><h3>${escapeHtml(title)}</h3><p>${escapeHtml(detail)}</p></li>`).join('')}</ol>
    </section>
    <section id="brief" class="guide-section guide-brief" aria-labelledby="brief-title">
      <div class="guide-intro"><h2 id="brief-title">${escapeHtml(text.brief.title)}</h2><p>${escapeHtml(text.brief.body)}</p>
        <div class="guide-actions"><a class="button dark" href="${model(5, 'rounded', 'silver')}">${escapeHtml(text.brief.action)}<span class="arrow-ne" aria-hidden="true"></span></a>
        <a class="line-link" href="${link('/piece.html', new URLSearchParams({id: 'parallel-bands'}))}">${escapeHtml(text.brief.study)}</a></div>
      </div><img loading="lazy" src="${art}silver-rounded-5.webp" width="760" height="619" alt="${escapeHtml(text.brief.alt)}">
    </section>
  </main>
  <footer id="studio-footer"></footer>
</body></html>`;
}
