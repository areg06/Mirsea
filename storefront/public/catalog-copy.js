export function formatCatalogPrice(row, language) {
  const amount = String(row.price ?? '').trim();
  const currency = String(row.currency || row.currencySymbol || '').trim();
  if (!amount || !currency) return amount;
  if (/^\d+(?:\.\d+)?$/.test(amount) && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat(language, {style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 3}).format(Number(amount));
  }
  if (amount.includes(currency)) return amount;
  return currency === '$' ? currency + amount : amount + ' ' + currency;
}

export const catalogCopy = {
  en: {
    allJewelry: 'All jewelry', partners: 'Partners', images: 'Gallery', viewAt: 'View at {name}',
    title: 'Jewelry catalog', intro: 'Ti Amo · SofiVa · Your Gold',
    description: 'Explore jewelry from Ti Amo, SofiVa and Your Gold and visit the original listings.',
    specs: 'Specifications', ceramic: 'Ceramic', diamonds: 'Diamonds', gemstones: 'Gemstones',
    weight: 'Weight', sizes: 'Listed sizes', sizeWeight: 'Weight by size', size: 'Size',
    origin: 'Origin', cut: 'Cut', color: 'Color', quantity: 'Count', grams: 'g', carats: 'ct',
    photoCaption: 'Mirséa · ring design study', search: 'Search', searchHint: 'Name, brand, material or reference',
    source: 'Listed by', allSources: 'All partners', category: 'Jewelry type', allKinds: 'All types',
    ring: 'Rings', earrings: 'Earrings', pendant: 'Pendants', necklace: 'Necklaces', bracelet: 'Bracelets', other: 'Other jewelry',
    reset: 'Clear filters', loading: 'Loading jewelry…', loadError: 'The catalog could not be loaded.',
    partial: 'Some listings could not be loaded.', retry: 'Try again', empty: 'No pieces match your search.',
    count: 'Showing {shown} of {total}', more: 'Show more', sourcePrice: 'Listed price', material: 'Material',
    stones: 'Stones', sku: 'Reference', brand: 'Brand', gallery: 'Original listings', visit: 'View listing',
    original: 'Open original image', close: 'Close', previous: 'Previous image', next: 'Next image',
    imageCount: '{n} of {total}', noItem: 'This piece is unavailable in the current catalog.',
    results: 'Catalog results', noPhoto: 'See photos in the original listing', categoryDetail: 'Category'
  },
  hy: {
    allJewelry: 'Բոլոր զարդերը', partners: 'Գործընկերներ', images: 'Լուսանկարներ', viewAt: 'Դիտել {name}-ի կայքում',
    title: 'Զարդերի կատալոգ', intro: 'Ti Amo · SofiVa · Your Gold',
    description: 'Բացահայտեք Ti Amo-ի, SofiVa-ի և Your Gold-ի զարդերն ու այցելեք դրանց էջերը։',
    specs: 'Բնութագրեր', ceramic: 'Կերամիկա', diamonds: 'Ադամանդներ', gemstones: 'Թանկարժեք քարեր',
    weight: 'Քաշ', sizes: 'Նշված չափեր', sizeWeight: 'Քաշն ըստ չափի', size: 'Չափ',
    origin: 'Ծագում', cut: 'Հղկվածք', color: 'Գույն', quantity: 'Քանակ', grams: 'գ', carats: 'կարատ',
    photoCaption: 'Mirséa · մատանու էսքիզ', search: 'Որոնում', searchHint: 'Անուն, ապրանքանիշ, նյութ կամ կոդ',
    source: 'Ներկայացնում է', allSources: 'Բոլոր գործընկերները', category: 'Զարդի տեսակ', allKinds: 'Բոլոր տեսակները',
    ring: 'Մատանիներ', earrings: 'Ականջօղեր', pendant: 'Կախազարդեր', necklace: 'Վզնոցներ', bracelet: 'Ապարանջաններ', other: 'Այլ զարդեր',
    reset: 'Մաքրել զտիչները', loading: 'Զարդերը բեռնվում են…', loadError: 'Չհաջողվեց բեռնել կատալոգը։',
    partial: 'Չհաջողվեց բեռնել զարդերի մի մասը։', retry: 'Նորից փորձել', empty: 'Այս որոնմանը համապատասխան զարդ չկա։',
    count: 'Ցուցադրված է {shown} զարդ՝ {total}-ից', more: 'Ցուցադրել ավելին', sourcePrice: 'Նշված գին', material: 'Նյութ',
    stones: 'Քարեր', sku: 'Կոդ', brand: 'Ապրանքանիշ', gallery: 'Զարդի էջերը', visit: 'Դիտել զարդի էջը',
    original: 'Բացել բնօրինակ լուսանկարը', close: 'Փակել', previous: 'Նախորդ լուսանկարը', next: 'Հաջորդ լուսանկարը',
    imageCount: '{n} / {total}', noItem: 'Այս զարդն այժմ հասանելի չէ կատալոգում։',
    results: 'Որոնման արդյունքներ', noPhoto: 'Դիտեք լուսանկարները զարդի սկզբնաղբյուր էջում', categoryDetail: 'Տեսակ'
  },
  ka: {
    allJewelry: 'ყველა სამკაული', partners: 'პარტნიორები', images: 'ფოტოები', viewAt: 'ნახეთ {name}-ის საიტზე',
    title: 'სამკაულების კატალოგი', intro: 'Ti Amo · SofiVa · Your Gold',
    description: 'დაათვალიერეთ Ti Amo-ს, SofiVa-სა და Your Gold-ის სამკაულები და ეწვიეთ მათ გვერდებს.',
    specs: 'მახასიათებლები', ceramic: 'კერამიკა', diamonds: 'ბრილიანტები', gemstones: 'ძვირფასი ქვები',
    weight: 'წონა', sizes: 'მითითებული ზომები', sizeWeight: 'წონა ზომის მიხედვით', size: 'ზომა',
    origin: 'წარმოშობა', cut: 'დამუშავება', color: 'ფერი', quantity: 'რაოდენობა', grams: 'გ', carats: 'კარატი',
    photoCaption: 'Mirséa · ბეჭდის ესკიზი', search: 'ძიება', searchHint: 'სახელი, ბრენდი, მასალა ან კოდი',
    source: 'წარმომდგენი', allSources: 'ყველა პარტნიორი', category: 'სამკაულის ტიპი', allKinds: 'ყველა ტიპი',
    ring: 'ბეჭდები', earrings: 'საყურეები', pendant: 'გულსაკიდები', necklace: 'ყელსაბამები', bracelet: 'სამაჯურები', other: 'სხვა სამკაულები',
    reset: 'ფილტრების გასუფთავება', loading: 'სამკაულები იტვირთება…', loadError: 'კატალოგი ვერ ჩაიტვირთა.',
    partial: 'ზოგიერთი ჩანაწერი ვერ ჩაიტვირთა.', retry: 'ხელახლა ცდა', empty: 'ასეთი სამკაული ვერ მოიძებნა.',
    count: 'ნაჩვენებია {shown} მოდელი {total}-დან', more: 'მეტის ჩვენება', sourcePrice: 'მითითებული ფასი', material: 'მასალა',
    stones: 'ქვები', sku: 'კოდი', brand: 'ბრენდი', gallery: 'სამკაულის გვერდები', visit: 'სამკაულის გვერდზე გადასვლა',
    original: 'ორიგინალი ფოტოს გახსნა', close: 'დახურვა', previous: 'წინა ფოტო', next: 'შემდეგი ფოტო',
    imageCount: '{n} / {total}', noItem: 'ეს სამკაული ამჟამად კატალოგში არ არის.',
    results: 'ძიების შედეგები', noPhoto: 'ფოტოები იხილეთ სამკაულის თავდაპირველ გვერდზე', categoryDetail: 'კატეგორია'
  },
  ru: {
    allJewelry: 'Все украшения', partners: 'Партнёры', images: 'Фотографии', viewAt: 'Смотреть на сайте {name}',
    title: 'Каталог украшений', intro: 'Ti Amo · SofiVa · Your Gold',
    description: 'Рассмотрите украшения Ti Amo, SofiVa и Your Gold и откройте их страницы в магазинах.',
    specs: 'Характеристики', ceramic: 'Керамика', diamonds: 'Бриллианты', gemstones: 'Драгоценные камни',
    weight: 'Вес', sizes: 'Указанные размеры', sizeWeight: 'Вес по размерам', size: 'Размер',
    origin: 'Происхождение', cut: 'Огранка', color: 'Цвет', quantity: 'Количество', grams: 'г', carats: 'кар.',
    photoCaption: 'Mirséa · эскиз кольца', search: 'Поиск', searchHint: 'Название, бренд, материал или артикул',
    source: 'Магазин', allSources: 'Все партнёры', category: 'Вид украшения', allKinds: 'Все виды',
    ring: 'Кольца', earrings: 'Серьги', pendant: 'Подвески', necklace: 'Колье', bracelet: 'Браслеты', other: 'Другие украшения',
    reset: 'Сбросить фильтры', loading: 'Загружаем украшения…', loadError: 'Не удалось загрузить каталог.',
    partial: 'Часть украшений не удалось загрузить.', retry: 'Попробовать снова', empty: 'По вашему запросу украшений нет.',
    count: 'Показано {shown} из {total}', more: 'Показать ещё', sourcePrice: 'Цена на сайте', material: 'Материал',
    stones: 'Камни', sku: 'Артикул', brand: 'Бренд', gallery: 'Страницы украшения', visit: 'Смотреть в магазине',
    original: 'Открыть оригинал фото', close: 'Закрыть', previous: 'Предыдущее фото', next: 'Следующее фото',
    imageCount: '{n} из {total}', noItem: 'Этого украшения сейчас нет в каталоге.',
    results: 'Результаты поиска', noPhoto: 'Посмотрите фотографии на сайте магазина', categoryDetail: 'Категория'
  }
};
