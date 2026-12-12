export function getStudies(language = 'en') {
  // Earlier callers passed true for Armenian and false for English.
  const text = (en, hy, ka) => language === 'ka' ? ka : language === 'hy' || language === true ? hy : en;
  return [
    {
      id: 'soft-edge', type: 'ring', metal: 'gold',
      name: text('Soft Edge', 'Մեղմ եզր', 'მომრგვალებული კიდე'),
      spec: text('Satin surface · Band study', 'Ատլասե մակերես · Մատանու էտյուդ', 'ატლასისებრი ზედაპირი · ბეჭდის ესკიზი'),
      alt: text('Rounded gold-tone band resting on a limestone block', 'Կլորավուն եզրերով ոսկեգույն մատանի՝ կրաքարի վրա', 'მომრგვალებული ოქროსფერი ბეჭედი კირქვის ფილაზე'),
      body: text('A rounded outside edge catches a narrow line of light. A satin surface keeps the rest of the band quiet. Use this study to discuss how wide the band should sit on your hand.', 'Արտաքին կլորավուն եզրն ընդգծում է լույսի բարակ գիծը։ Ատլասե մակերեսը մեղմացնում է փայլը։ Այս էտյուդով կարող ենք քննարկել ձեզ հարմար լայնությունը։', 'მომრგვალებულ კიდეზე სინათლის წვრილი ზოლი ჩანს. დანარჩენ ზედაპირს ატლასისებრი, მსუბუქი ბზინვარება აქვს. ამ ესკიზით შეგვიძლია შევარჩიოთ, რა სიგანის ბეჭედი მოგიხდებათ.'),
      detail: text('Rounded profile with a satin surface', 'Կլորավուն եզր և ատլասե մակերես', 'მომრგვალებული კიდე და ატლასისებრი ზედაპირი')
    },
    {
      id: 'parallel-bands', type: 'ring', metal: 'silver',
      name: text('Parallel Bands', 'Զուգահեռ մատանիներ', 'პარალელური ბეჭდები'),
      spec: text('Brushed surface · Pair study', 'Խոզանակված մակերես · Զույգի էտյուդ', 'წვრილხაზოვანი მქრქალი ზედაპირი · წყვილის ესკიზი'),
      alt: text('Two overlapping silver-tone bands on blue-gray paper', 'Երկու արծաթագույն մատանի՝ կապտամոխրագույն թղթի վրա', 'ორი ვერცხლისფერი ბეჭედი ნაწილობრივ ფარავს ერთმანეთს მოლურჯო ნაცრისფერ ქაღალდზე'),
      body: text('Two bands can share a profile and still feel different. Compare widths, choose a surface for each, or reserve a few words for an inscription on the inside.', 'Երկու մատանի կարող են նույն ձևն ունենալ և տարբեր զգացողություն տալ։ Համեմատեք լայնությունները, ընտրեք մակերեսը կամ ներսի փորագրության համար մի քանի բառ մտածեք։', 'ორ ბეჭედს შეიძლება ერთნაირი პროფილი ჰქონდეს, ხელზე კი სხვადასხვაგვარად იგრძნობოდეს. შეადარეთ სიგანე, თითოეულისთვის შეარჩიეთ ზედაპირი და გადაწყვიტეთ, რა სიტყვებს ამოატვიფრინებთ შიგნით.'),
      detail: text('Two widths with a brushed finish', 'Երկու լայնություն և խոզանակված մակերես', 'ორი სხვადასხვა სიგანის ბეჭედი წვრილხაზოვანი მქრქალი ზედაპირით')
    },
    {
      id: 'fold-pendant', type: 'pendant', metal: 'gold',
      name: text('Fold Pendant', 'Ծալք', 'ნაკეციანი გულსაკიდი'),
      spec: text('Folded profile · Pendant study', 'Ծալված ձև · Կախազարդի էտյուդ', 'ნაკეციანი ფორმა · გულსაკიდის ესკიზი'),
      alt: text('Folded gold-tone pendant on a fine chain against burgundy velvet', 'Ծալված ոսկեգույն կախազարդ՝ բարակ շղթայով, բորդո թավիշի վրա', 'ნაკეციანი ოქროსფერი გულსაკიდი წვრილ ჯაჭვზე, ბორდოსფერი ხავერდის ფონზე'),
      body: text('One fold lets the pendant turn between light and shade. Discuss the depth of the fold, the length of the chain and where you would like the piece to fall.', 'Մեկ ծալքը ստեղծում է լույսի և ստվերի խաղ։ Կարող ենք քննարկել ծալքի խորությունը, շղթայի երկարությունն ու այն, թե ինչ բարձրության վրա եք ցանկանում կրել կախազարդը։', 'ნაკეცის ერთ მხარეს სინათლე ეცემა, მეორე კი ჩრდილშია. შეგვიძლია შევარჩიოთ ნაკეცის სიღრმე და ჯაჭვის სიგრძე იმის მიხედვით, თუ სად გსურთ გულსაკიდი გეკეთოთ.'),
      detail: text('Curved fold on a fine chain', 'Կորությամբ ծալք և բարակ շղթա', 'მოღუნული ნაკეცი წვრილ ჯაჭვზე')
    }
  ];
}
