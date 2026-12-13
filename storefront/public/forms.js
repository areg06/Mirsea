import { bandCopy } from './band-copy.js';
import { bandParameters, readBandDesign } from './band-design.js';
import { assetUrl, language, localLink } from './studio.js';
import { getStudies } from './studies.js';

const pageUrl = new URL(location.href);
const armenian = {
  commissionTitle: 'Պատվիրեք ձեր զարդը', commissionLead: 'Մատանի, փորագրություն կամ միտք՝ թղթին հանձնված։ Պատմեք՝ ինչ զարդ եք պատկերացնում։',
  designStudy: 'Դիզայնի էսքիզ · Մոմ և մետաղ', afterTitle: 'Հարցումն ուղարկելուց հետո',
  afterCopy: 'Կստանաք հարցման ընթացքին հետևելու անձնական ծածկագիր։ Արհեստանոցը կուսումնասիրի ձեր գաղափարը և ձեր ընտրած եղանակով կկապվի ձեզ հետ՝ ձևն ու արժեքը քննարկելու համար։',
  bandProfile: 'Մատանու պրոֆիլ', bandWidth: 'Մատանու լայնություն (մմ)', rounded: 'Կլորավուն', flat: 'Հարթ',
  designPhotoHint: 'Եթե ցանկանում եք ձեր նկարը փոխանցել արհեստանոցին, կցեք այն այս հայտին։',
  projectTitle: 'Ձեր զարդը', descriptionLabel: 'Ի՞նչ զարդ կցանկանայիք պատվիրել։',
  descriptionHint: 'Սկսելու համար բավական է մի քանի բառով նկարագրել ձևը, մշակումը կամ առիթը։',
  pieceLabel: 'Զարդ կամ էսքիզ (ըստ ցանկության)', pieceExample: 'Օր.՝ ամուսնական մատանի',
  materialLabel: 'Նախընտրելի մետաղ (ըստ ցանկության)', undecided: 'Դեռ չեմ որոշել', gold: 'Ոսկի', silver: 'Արծաթ',
  referenceLabel: 'Լուսանկար կամ էսքիզ (ըստ ցանկության)', referenceHint: 'JPEG կամ PNG, առավելագույնը՝ 5 ՄիԲ։ Ընտրեք նկար, որը կարող եք տարածել։',
  chooseFile: 'Ընտրել նկարը', remove: 'Հեռացնել նկարը', extraTitle: 'Չափ, փորագրություն, ժամկետ և բյուջե',
  sizeLabel: 'Չափը կամ չափի վերաբերյալ հարց', sizeExample: 'Օր.՝ օգնեք որոշել մատանու չափը',
  engravingLabel: 'Փորագրության տեքստը', targetLabel: 'Նախընտրելի ամսաթիվ', budgetLabel: 'Բյուջե և արժույթ', budgetExample: 'Օր.՝ 500 լարի',
  replyTitle: 'Կապի տվյալներ', nameLabel: 'Անուն (ըստ ցանկության)', channelLabel: 'Ինչպե՞ս կապվենք ձեզ հետ։', email: 'Էլ․ փոստ',
  submit: 'Ուղարկել հարցումը', receiptTitle: 'Հարցումն ընդունված է', reference: 'Հարցման համարը', trackingCode: 'Անձնական ծածկագիր',
  keepCode: 'Պահպանեք ծածկագիրը։ Այն ունեցող յուրաքանչյուր անձ կարող է տեսնել ձեր հարցման ընթացքը։',
  viewStatus: 'Հետևել ընթացքին', copy: 'Պատճենել ծածկագիրը',
  trackTitle: 'Հետևել հարցման ընթացքին', trackLead: 'Տեսեք՝ որ փուլում է ձեր պատվերը՝ առաջին հարցումից մինչև արհեստանոցի վերջին թարմացումը։',
  whereTitle: 'Որտե՞ղ գտնել ծածկագիրը։', whereCopy: 'Մուտքագրեք հարցումն ուղարկելուց հետո ստացած անձնական ծածկագիրը։ Այն տեղադրված է հաստատման էջում՝ հարցման համարի տակ։',
  lookupTitle: 'Արհեստանոցի թարմացումները', checkStatus: 'Ստուգել ընթացքը', history: 'Ընթացքի պատմություն', carrier: 'Հետևել առաքմանը',
};
const georgian = {
  commissionTitle: 'შეუკვეთეთ სამკაული',
  commissionLead: 'ბეჭედი, გრავიურა თუ ქაღალდზე გადატანილი იდეა — გვიამბეთ, როგორი სამკაული წარმოგიდგენიათ.',
  designStudy: 'დიზაინის ესკიზი · ცვილი და ლითონი',
  afterTitle: 'განაცხადის გაგზავნის შემდეგ',
  afterCopy: 'მიიღებთ პირად კოდს, რომლითაც განაცხადის მიმდინარეობას ნახავთ. სახელოსნო გაეცნობა თქვენს იდეას და თქვენ მიერ არჩეული გზით დაგიკავშირდებათ დიზაინისა და ფასის განსახილველად.',
  bandProfile: 'ბეჭდის პროფილი', bandWidth: 'ბეჭდის სიგანე (მმ)', rounded: 'მომრგვალებული', flat: 'ბრტყელი',
  designPhotoHint: 'თუ გსურთ ფოტო სახელოსნოს გაუზიაროთ, დაურთეთ ის ამ განაცხადს.',
  projectTitle: 'თქვენი სამკაული',
  descriptionLabel: 'როგორი სამკაულის დამზადება გსურთ?',
  descriptionHint: 'დასაწყისისთვის რამდენიმე სიტყვაც საკმარისია. აღწერეთ ფორმა, ზედაპირი ან მიუთითეთ, რა შემთხვევისთვის გსურთ სამკაული.',
  pieceLabel: 'სამკაული ან ესკიზი (სურვილისამებრ)', pieceExample: 'მაგ., საქორწინო ბეჭედი',
  materialLabel: 'სასურველი ლითონი (სურვილისამებრ)', undecided: 'ჯერ არ გადამიწყვეტია', gold: 'ოქრო', silver: 'ვერცხლი',
  referenceLabel: 'ნიმუშის ფოტო ან ესკიზი (სურვილისამებრ)', chooseFile: 'სურათის არჩევა',
  referenceHint: 'JPEG ან PNG, მაქსიმუმ 5 MiB. ატვირთეთ ფოტო ან ესკიზი, რომლის გაზიარების უფლებაც გაქვთ.',
  remove: 'სურათის წაშლა', extraTitle: 'ზომა, გრავიურა, ვადა და ბიუჯეტი',
  sizeLabel: 'ზომა ან შეკითხვა ზომის შესახებ', sizeExample: 'მაგ., ბეჭდის ზომის შერჩევაში დახმარება მჭირდება',
  engravingLabel: 'გრავიურის ტექსტი', targetLabel: 'სასურველი თარიღი', budgetLabel: 'ბიუჯეტი და ვალუტა', budgetExample: 'მაგ., 500 ლარი',
  replyTitle: 'საკონტაქტო ინფორმაცია', nameLabel: 'სახელი (სურვილისამებრ)', channelLabel: 'როგორ დაგიკავშირდეთ?', email: 'ელფოსტა',
  submit: 'განაცხადის გაგზავნა', receiptTitle: 'განაცხადი მიღებულია', reference: 'განაცხადის ნომერი', trackingCode: 'პირადი კოდი',
  keepCode: 'შეინახეთ კოდი. მისი მეშვეობით ნებისმიერ ადამიანს შეუძლია თქვენი განაცხადის მიმდინარეობის ნახვა.',
  viewStatus: 'მიმდინარეობის ნახვა', copy: 'კოდის კოპირება',
  trackTitle: 'განაცხადის მიმდინარეობა', trackLead: 'ნახეთ, რა ეტაპზეა თქვენი სამკაული — განაცხადის მიღებიდან სახელოსნოს ბოლო განახლებამდე.',
  whereTitle: 'სად ვიპოვო კოდი?', whereCopy: 'განაცხადის გაგზავნის შემდეგ პირადი კოდი დადასტურების გვერდზე გამოჩნდება, განაცხადის ნომრის ქვემოთ.',
  lookupTitle: 'ცნობები სახელოსნოდან', checkStatus: 'მიმდინარეობის შემოწმება', history: 'განაცხადის ისტორია', carrier: 'გზავნილის თვალის დევნება',
};

const russian = {
  commissionTitle: 'Украшение на заказ',
  commissionLead: 'Кольцо, надпись, набросок на бумаге. Расскажите, каким вы видите своё украшение.',
  designStudy: 'Эскиз · Воск и металл', afterTitle: 'Что будет после отправки',
  afterCopy: 'Вы получите личный код для отслеживания заявки. Мастерская ознакомится с вашей идеей и свяжется с вами выбранным способом, чтобы обсудить дизайн и стоимость.',
  bandProfile: 'Профиль кольца', bandWidth: 'Ширина кольца (мм)', rounded: 'Скруглённый', flat: 'Плоский',
  designPhotoHint: 'Чтобы мастерская получила ваше изображение, прикрепите его к этой заявке.',
  projectTitle: 'Ваше украшение', descriptionLabel: 'Какое украшение вы хотите заказать?',
  descriptionHint: 'Для начала достаточно нескольких слов о форме, отделке или поводе.',
  pieceLabel: 'Украшение или эскиз (по желанию)', pieceExample: 'Например, обручальное кольцо',
  materialLabel: 'Предпочтительный металл (по желанию)', undecided: 'Пока не знаю', gold: 'Золото', silver: 'Серебро',
  referenceLabel: 'Фото или эскиз (по желанию)', chooseFile: 'Выбрать изображение',
  referenceHint: 'JPEG или PNG, до 5 МиБ. Прикрепите фото или эскиз, которым вы вправе поделиться.',
  remove: 'Убрать изображение', extraTitle: 'Размер, гравировка, сроки и бюджет',
  sizeLabel: 'Размер или вопрос о размере', sizeExample: 'Например, помогите подобрать размер кольца',
  engravingLabel: 'Текст для гравировки', targetLabel: 'Желаемая дата', budgetLabel: 'Бюджет и валюта', budgetExample: 'Например, 500 лари',
  replyTitle: 'Контактные данные', nameLabel: 'Имя (по желанию)', channelLabel: 'Как с вами связаться?', email: 'Электронная почта',
  submit: 'Отправить заявку', receiptTitle: 'Заявка получена', reference: 'Номер заявки', trackingCode: 'Личный код отслеживания',
  keepCode: 'Сохраните этот код. Любой, у кого он есть, сможет узнать статус вашей заявки.',
  viewStatus: 'Посмотреть статус', copy: 'Скопировать код',
  trackTitle: 'Статус заявки', trackLead: 'Здесь видно, на каком этапе находится ваше украшение и когда мастерская обновила статус.',
  whereTitle: 'Где найти код', whereCopy: 'Личный код появляется на странице подтверждения сразу после отправки заявки, под её номером.',
  lookupTitle: 'Новости из мастерской', checkStatus: 'Проверить статус', history: 'История заявки', carrier: 'Отследить посылку',
  requiredContact: 'Укажите контактные данные.', requiredCode: 'Введите личный код отслеживания.',
  discardDraft: 'Сменить язык? Введённые данные и прикреплённое изображение будут удалены из черновика.',
  contactEmail: 'Адрес электронной почты', contactWhatsapp: 'Номер телефона в WhatsApp', contactTelegram: 'Имя пользователя или номер в Telegram',
  invalidPhone: 'Введите номер телефона длиной от 6 до 15 цифр.', invalidTelegram: 'Введите имя пользователя или номер телефона в Telegram.',
  invalidDescription: 'Опишите украшение в нескольких словах.', invalidEmail: 'Введите полный адрес электронной почты.',
  unreadableImage: 'Выберите изображение JPEG или PNG с разрешением до 32 мегапикселей. Убедитесь, что файл открывается.',
  fileSize: 'Выберите изображение размером до 5 МиБ.', fileType: 'Выберите изображение в формате JPEG или PNG.',
  sending: 'Отправляем заявку…', checking: 'Проверяем статус…',
  offline: 'Не удалось связаться с мастерской. Проверьте подключение к интернету и попробуйте ещё раз.',
  badData: 'Проверьте введённые данные и формат изображения, затем попробуйте ещё раз.',
  busy: 'Слишком много попыток. Попробуйте позже.',
  missing: 'Заявка с таким кодом не найдена. Сверьте личный код с кодом на странице подтверждения и попробуйте ещё раз.',
  trackRetry: 'Не удалось загрузить статус заявки. Попробуйте ещё раз.',
  saveRetry: 'Не удалось подтвердить получение заявки. Попробуйте отправить её ещё раз с теми же данными.',
  receiptNext: 'Мастерская рассмотрит заявку и свяжется с вами. Выбранный способ связи —',
  copied: 'Код отслеживания скопирован.', copyAlternative: 'Выделите и скопируйте личный код выше.',
  updated: 'Обновлено', unknown: 'Обновление из мастерской',
  received: 'Заявка получена', quoted: 'Предложение по стоимости готово', confirmed: 'Заказ подтверждён',
  in_progress: 'В работе', ready: 'Украшение готово', dispatched: 'Передано в доставку', delivered: 'Доставлено',
  collected: 'Получено в мастерской', closed: 'Заявка закрыта'
};

const messages = {
  requiredContact: ['Enter your contact details.', 'Մուտքագրեք ձեր կապի տվյալները։', 'შეიყვანეთ თქვენი საკონტაქტო ინფორმაცია.'],
  requiredCode: ['Enter your private tracking code.', 'Մուտքագրեք ձեր անձնական ծածկագիրը։', 'შეიყვანეთ თქვენი პირადი კოდი.'],
  discardDraft: ['Change language and discard your unsent brief?', 'Փոխե՞լ լեզուն և ջնջե՞լ դեռ չուղարկված հարցումը։', 'გსურთ ენის შეცვლა? შეუგზავნელი განაცხადის მონაცემები წაიშლება.'],
  contactEmail: ['Email address', 'Էլ․ փոստի հասցե', 'ელფოსტის მისამართი'], contactWhatsapp: ['WhatsApp phone number', 'WhatsApp-ի հեռախոսահամար', 'WhatsApp-ის ტელეფონის ნომერი'],
  contactTelegram: ['Telegram username or phone', 'Telegram-ի օգտանուն կամ հեռախոսահամար', 'Telegram-ის მომხმარებლის სახელი ან ტელეფონის ნომერი'],
  invalidPhone: ['Enter a phone number with 6–15 digits.', 'Մուտքագրեք 6–15 նիշից կազմված հեռախոսահամար։', 'შეიყვანეთ ტელეფონის ნომერი, რომელიც 6-დან 15-მდე ციფრს შეიცავს.'],
  invalidTelegram: ['Enter your Telegram username or phone number.', 'Մուտքագրեք Telegram-ի ձեր օգտանունը կամ հեռախոսահամարը։', 'შეიყვანეთ Telegram-ის მომხმარებლის სახელი ან ტელეფონის ნომერი.'],
  invalidDescription: ['Describe your piece in a few words.', 'Մի քանի բառով նկարագրեք ձեր զարդը։', 'რამდენიმე სიტყვით აღწერეთ თქვენი სამკაული.'],
  invalidEmail: ['Enter a complete email address.', 'Մուտքագրեք էլ․ փոստի ամբողջական հասցեն։', 'შეიყვანეთ ელფოსტის სრული მისამართი.'],
  unreadableImage: ['Choose a readable JPEG or PNG of up to 32 megapixels.', 'Ընտրեք ընթեռնելի JPEG կամ PNG պատկեր՝ առավելագույնը 32 մեգափիքսել։', 'აირჩიეთ JPEG ან PNG სურათი, რომელიც იხსნება და რომლის გარჩევადობაც 32 მეგაპიქსელს არ აღემატება.'],
  fileSize: ['Choose an image up to 5 MiB.', 'Ընտրեք առավելագույնը 5 ՄիԲ ծավալով նկար։', 'აირჩიეთ სურათი, რომლის ზომა 5 MiB-ს არ აღემატება.'],
  fileType: ['Choose a JPEG or PNG image.', 'Ընտրեք JPEG կամ PNG ձևաչափով նկար։', 'აირჩიეთ JPEG ან PNG სურათი.'],
  sending: ['Sending inquiry…', 'Հարցումն ուղարկվում է…', 'განაცხადი იგზავნება…'], checking: ['Checking progress…', 'Ստուգվում է…', 'მიმდინარეობა მოწმდება…'],
  offline: ['We couldn’t reach the workshop system. Check your connection and try again.', 'Չհաջողվեց կապվել համակարգին։ Ստուգեք կապը և կրկին փորձեք։', 'სახელოსნოსთან დაკავშირება ვერ მოხერხდა. შეამოწმეთ ინტერნეტკავშირი და ხელახლა სცადეთ.'],
  badData: ['Check your details and the image format, then try again.', 'Ստուգեք տվյալներն ու նկարի ձևաչափը և կրկին փորձեք։', 'გადაამოწმეთ მონაცემები და სურათის ფორმატი, შემდეგ ხელახლა სცადეთ.'],
  busy: ['Too many attempts. Please try again later.', 'Փորձերի քանակը գերազանցված է։ Մի փոքր անց կրկին փորձեք։', 'მცდელობების რაოდენობა ამოიწურა. გთხოვთ, მოგვიანებით სცადოთ.'],
  missing: ['We couldn’t find a request with that code. Check the private code on your receipt and try again.', 'Այս ծածկագրով հարցում չի գտնվել։ Ստուգեք ձեր ստացած անձնական ծածկագիրը և կրկին փորձեք։', 'ამ კოდით განაცხადი ვერ მოიძებნა. გადაამოწმეთ დადასტურებისას მიღებული პირადი კოდი და ხელახლა სცადეთ.'],
  trackRetry: ['We couldn’t load your progress. Please try again.', 'Չհաջողվեց ցուցադրել հարցման ընթացքը։ Կրկին փորձեք։', 'განაცხადის მიმდინარეობის ჩვენება ვერ მოხერხდა. ხელახლა სცადეთ.'],
  saveRetry: ['We couldn’t confirm receipt. Please retry with the same details.', 'Չհաջողվեց հաստատել հարցման ստացումը։ Կրկին փորձեք նույն տվյալներով։', 'განაცხადის მიღება ვერ დადასტურდა. ხელახლა სცადეთ იმავე მონაცემებით.'],
  receiptNext: ['The workshop will review your brief and reply via', 'Արհեստանոցը կուսումնասիրի հարցումը և կպատասխանի այս միջոցով՝', 'სახელოსნო გაეცნობა თქვენს იდეას და დაგიკავშირდებათ. თქვენ მიერ არჩეული არხი —'],
  copied: ['Tracking code copied.', 'Ծածկագիրը պատճենված է։', 'პირადი კოდი კოპირებულია.'], copyAlternative: ['Select and copy the private code above.', 'Ընտրեք և պատճենեք վերևի ծածկագիրը։', 'მონიშნეთ და დააკოპირეთ ზემოთ მოცემული პირადი კოდი.'],
  updated: ['Updated', 'Թարմացվել է', 'ბოლო განახლება'], unknown: ['Workshop update', 'Արհեստանոցի թարմացում', 'განახლება სახელოსნოდან'],
  received: ['Inquiry received', 'Հարցումն ընդունված է', 'განაცხადი მიღებულია'], quoted: ['Quote prepared', 'Գնառաջարկը պատրաստ է', 'ფასის შეთავაზება მზადაა'],
  confirmed: ['Order confirmed', 'Պատվերը հաստատված է', 'შეკვეთა დადასტურებულია'], in_progress: ['In the workshop', 'Պատրաստման փուլում է', 'სამკაული მზადდება'],
  ready: ['Ready', 'Պատրաստ է', 'სამკაული მზადაა'], dispatched: ['Dispatched', 'Հանձնված է առաքման', 'გადაეცა გადამზიდავს'], delivered: ['Delivered', 'Առաքված է', 'ჩაბარებულია'],
  collected: ['Collected', 'Վերցված է', 'სახელოსნოდან გატანილია'], closed: ['Closed', 'Փակված է', 'დახურულია'],
};

const messageIndex = {en: 0, hy: 1, ka: 2}[language];
const label = (key) => language === 'ru' ? russian[key] : messages[key][messageIndex];
const translated = {hy: armenian, ka: georgian, ru: russian}[language];
const find = (id) => document.getElementById(id);
for (const el of document.querySelectorAll('[data-t]')) {
  if (translated) el.textContent = translated[el.dataset.t];
}
for (const el of document.querySelectorAll('[data-placeholder]')) {
  if (translated) el.placeholder = translated[el.dataset.placeholder];
}
document.title = document.querySelector('h1').textContent + ' · Mirséa';

function showError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function setBusy(form, button, busy, caption) {
  form.setAttribute('aria-busy', String(busy));
  button.disabled = busy;
  button.textContent = caption;
}

function trackingLink(code, lang) {
  const url = new URL(localLink('/track.html', lang), location.origin);
  if (code) url.hash = new URLSearchParams({code}).toString();
  return url.href;
}

function switchTrackingLanguage(code) {
  for (const link of document.querySelectorAll('#studio-header .language-option[hreflang]')) {
    link.href = trackingLink(code, link.hreflang);
  }
}

if (find('commission-form')) setupCommission();
if (find('track-form')) setupTracking();

function setupCommission() {
  const form = find('commission-form');
  const button = find('send-inquiry');
  const sendText = button.textContent;
  const contact = find('contact');
  const channel = find('reply-channel');
  const description = find('description');
  const fileInput = find('reference');
  const removeButton = find('remove-file');
  const error = find('commission-error');
  let previousBody = [];
  let idempotencyKey = '';
  const studies = getStudies(language);
  const studyNames = Object.fromEntries(studies.map(study => [study.id, study.name]));
  const piece = find('piece');
  const params = pageUrl.searchParams;
  const requested = params.getAll('piece').length === 1 ? params.get('piece') : '';
  const selectedStudy = studies.find(item => item.id === requested);
  if (selectedStudy) {
    piece.value = selectedStudy.name;
    const photo = find('commission-study-image');
    photo.src = assetUrl('assets/' + selectedStudy.id + '.webp');
    photo.alt = selectedStudy.alt;
    find('commission-study-caption').textContent = selectedStudy.name + ' · ' + selectedStudy.spec;
  }
  for (const name of Object.values(studyNames)) {
    const option = document.createElement('option');
    option.value = name;
    find('pieces').append(option);
  }
  const design = readBandDesign(params);
  if (design) {
    const fields = find('band-fields');
    for (const element of fields.querySelectorAll('[data-band-copy]')) {
      element.textContent = bandCopy[language][element.dataset.bandCopy];
    }
    fields.hidden = false;
    fields.disabled = false;
    form.elements.bandProfile.value = design.profile;
    form.elements.bandWidth.value = String(design.width);
    const {bandStyle, bandFinish, bandStone} = form.elements;
    bandStyle.value = design.style || '';
    bandFinish.value = design.finish || '';
    bandStone.value = design.stone || '';
    function updateStone() {
      const available = bandStyle.value === 'solitaire';
      find('band-stone-field').hidden = !available;
      bandStone.disabled = !available;
      if (!available) bandStone.value = '';
    }
    bandStyle.addEventListener('change', updateStone);
    updateStone();
    find('design-photo-hint').hidden = false;
  }
  const material = params.getAll('material').length === 1 ? params.get('material').toLowerCase() : '';
  if (material === 'gold' || material === 'silver') {
    form.elements.material.value = material === 'gold' ? 'Gold' : 'Silver';
  }
  function updateContact() {
    const isEmail = channel.value === 'email';
    const isPhone = channel.value === 'whatsapp';
    contact.type = isEmail ? 'email' : isPhone ? 'tel' : 'text';
    contact.autocomplete = isEmail ? 'email' : isPhone ? 'tel' : 'off';
    contact.placeholder = isEmail ? 'you@example.com' : isPhone ? '+995 …' : '@username';
    find('contact-label').textContent = label(isEmail ? 'contactEmail' : isPhone ? 'contactWhatsapp' : 'contactTelegram');
    contact.setCustomValidity('');
  }
  function validateContact() {
    contact.setCustomValidity('');
    const value = contact.value.trim();
    const phone = /^\+?[\d ()-]+$/.test(value) && /^\d{6,15}$/.test(value.replace(/\D/g, ''));
    if (value && channel.value === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) contact.setCustomValidity(label('invalidEmail'));
    if (value && channel.value === 'whatsapp' && !phone) contact.setCustomValidity(label('invalidPhone'));
    if (value && channel.value === 'telegram' && !phone && !/^@?[a-z][a-z0-9_]{4,31}$/i.test(value)) {
      contact.setCustomValidity(label('invalidTelegram'));
    }
  }
  function validateFile() {
    const file = fileInput.files[0];
    removeButton.hidden = !file;
    find('selected-name').textContent = file?.name || '';
    const message = file && file.size > 5 * 1024 * 1024 ? label('fileSize')
      : file && file.type && !['image/jpeg', 'image/png'].includes(file.type) ? label('fileType') : '';
    fileInput.setCustomValidity(message);
  }
  description.addEventListener('invalid', () => {
    if (description.validity.valueMissing) description.setCustomValidity(label('invalidDescription'));
  });
  contact.addEventListener('invalid', () => {
    if (contact.validity.valueMissing) contact.setCustomValidity(label('requiredContact'));
  });
  channel.addEventListener('change', updateContact);
  contact.addEventListener('input', validateContact);
  description.addEventListener('input', () => description.setCustomValidity(''));
  fileInput.addEventListener('change', () => { validateFile(); fileInput.reportValidity(); });
  removeButton.addEventListener('click', () => {
    fileInput.value = '';
    validateFile();
    fileInput.focus();
  });
  updateContact();
  const draftFields = Array.from(form.elements).filter(field => field.name && field !== fileInput);
  const initialValues = draftFields.map(field => field.value);
  const navigation = design ? bandParameters(design, requested) : new URLSearchParams();
  if (!design) {
    if (Object.hasOwn(studyNames, requested)) navigation.set('piece', requested);
    if (material === 'gold' || material === 'silver') navigation.set('material', material);
  }
  for (const link of document.querySelectorAll('#studio-header .language-option[hreflang]')) {
    link.href = localLink('/commission.html' + (navigation.size ? '?' + navigation : ''), link.hreflang);
    link.addEventListener('click', event => {
      if (form.hidden || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (link.hreflang === language) { event.preventDefault(); return; }
      const edited = fileInput.files.length > 0 || draftFields.some((field, index) => field.value !== initialValues[index]);
      if (edited && !window.confirm(label('discardDraft'))) event.preventDefault();
    });
  }
  button.disabled = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    validateFile();
    validateContact();
    description.setCustomValidity(description.value.trim() ? '' : label('invalidDescription'));
    if (!form.reportValidity()) return;
    showError(error, '');
    const data = new FormData(form);
    for (const key of ['bandStyle', 'bandFinish', 'bandStone']) {
      if (!data.get(key)) data.delete(key);
    }
    data.set('language', language);
    const study = Object.entries(studyNames).find(([, name]) => name === piece.value.trim());
    if (study) data.set('piece', study[0]);
    const file = fileInput.files[0];
    if (!file) data.delete('reference');
    const submittedVia = channel.selectedOptions[0].textContent;
    const values = Array.from(data, ([key, value]) => key === 'reference' ? file : value);
    if (!idempotencyKey || values.length !== previousBody.length || values.some((value, index) => value !== previousBody[index])) {
      idempotencyKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      previousBody = values;
    }
    setBusy(form, button, true, label('sending'));
    try {
      const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: data });
      if (!response.ok) {
        const issue = response.status === 429 ? 'busy' : response.status === 413 ? 'fileSize'
          : response.status === 415 ? 'fileType' : response.status === 422 ? 'unreadableImage' : response.status === 400 ? 'badData' : 'saveRetry';
        showError(error, label(issue));
        return;
      }
      const result = await response.json();
      if (!result.reference || !result.trackingCode) {
        showError(error, label('saveRetry'));
        return;
      }
      find('receipt-ref').textContent = result.reference;
      find('receipt-code').textContent = result.trackingCode;
      find('receipt-next').textContent = label('receiptNext') + ' ' + submittedVia + (language === 'hy' ? '։' : '.');
      find('open-tracking').href = trackingLink(result.trackingCode, language);
      switchTrackingLanguage(result.trackingCode);
      form.hidden = true;
      find('receipt').hidden = false;
      find('receipt-title').focus();
    } catch {
      showError(error, label('offline'));
    } finally {
      setBusy(form, button, false, sendText);
    }
  });
  find('copy-code').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(find('receipt-code').textContent);
      find('copy-feedback').textContent = label('copied');
    } catch {
      find('receipt-code').focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(find('receipt-code'));
      selection.removeAllRanges();
      selection.addRange(range);
      find('copy-feedback').textContent = label('copyAlternative');
    }
  });
}

function setupTracking() {
  const form = find('track-form');
  const code = find('tracking-code');
  const button = find('track-submit');
  const checkText = button.textContent;
  const result = find('track-result');
  const error = find('track-error');
  const dateFormat = new Intl.DateTimeFormat({en: 'en-GB', hy: 'hy-AM', ka: 'ka-GE', ru: 'ru-RU'}[language], {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
  });
  const statusLabel = (status) => Object.hasOwn(messages, status) ? label(status) : label('unknown');
  const displayDate = (value) => value && !Number.isNaN(Date.parse(value)) ? dateFormat.format(new Date(value)) : '';
  function render(data) {
    find('track-reference').textContent = data.reference;
    find('track-result-title').textContent = statusLabel(data.status);
    const updated = displayDate(data.updatedAt);
    find('updated-at').textContent = updated ? label('updated') + ' · ' + updated : '';
    const list = find('tracking-history');
    list.replaceChildren();
    for (const entry of data.history) {
      const row = document.createElement('li');
      const status = document.createElement('span');
      status.textContent = statusLabel(entry.status);
      const time = document.createElement('time');
      time.dateTime = entry.at;
      time.textContent = displayDate(entry.at);
      row.append(status, time);
      list.append(row);
    }
    const carrier = find('carrier-link');
    carrier.hidden = true;
    carrier.removeAttribute('href');
    if (data.carrierUrl && ['dispatched', 'delivered'].includes(data.status)) {
      try {
        const url = new URL(data.carrierUrl);
        if (['https:', 'http:'].includes(url.protocol)) {
          carrier.href = url.href;
          carrier.hidden = false;
        }
      } catch { /* A carrier link is optional. */ }
    }
    switchTrackingLanguage(code.value.trim());
    result.hidden = false;
    find('track-result-title').focus();
  }
  code.addEventListener('invalid', () => {
    if (code.validity.valueMissing) code.setCustomValidity(label('requiredCode'));
  });
  code.addEventListener('input', () => {
    code.setCustomValidity('');
    switchTrackingLanguage('');
    result.hidden = true;
    showError(error, '');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const submittedCode = code.value.trim();
    code.value = submittedCode;
    if (!form.reportValidity()) return;
    showError(error, '');
    result.hidden = true;
    setBusy(form, button, true, label('checking'));
    try {
      const response = await fetch('/api/track', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({code: submittedCode}), cache: 'no-store'
      });
      if (code.value.trim() !== submittedCode) return;
      if (!response.ok) {
        showError(error, label(response.status === 429 ? 'busy' : [400,404].includes(response.status) ? 'missing' : 'trackRetry'));
        return;
      }
      const data = await response.json();
      if (code.value.trim() !== submittedCode) return;
      if (data.reference && data.status && Array.isArray(data.history)) render(data);
      else showError(error, label('trackRetry'));
    } catch {
      if (code.value.trim() === submittedCode) showError(error, label('offline'));
    } finally {
      setBusy(form, button, false, checkText);
    }
  });
  button.disabled = false;
  const privateCode = new URLSearchParams(location.hash.slice(1)).get('code');
  if (privateCode) {
    history.replaceState(null, '', location.pathname + location.search);
    code.value = privateCode;
    form.requestSubmit();
  }
}
