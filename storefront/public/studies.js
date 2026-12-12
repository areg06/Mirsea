export function getStudies(hy = false) {
  const text = (en, armenian) => hy ? armenian : en;
  return [
    {
      id: 'soft-edge', type: 'ring', metal: 'gold',
      name: text('Soft Edge', 'Մեղմ եզր'),
      spec: text('Satin surface · Band study', 'Ատլասե մակերես · Մատանու էտյուդ'),
      alt: text('Rounded gold-tone band resting on a limestone block', 'Կլորավուն եզրերով ոսկեգույն մատանի՝ կրաքարի վրա'),
      body: text('A rounded outside edge catches a narrow line of light. A satin surface keeps the rest of the band quiet. Use this study to discuss how wide the band should sit on your hand.', 'Արտաքին կլորավուն եզրն ընդգծում է լույսի բարակ գիծը։ Ատլասե մակերեսը մեղմացնում է փայլը։ Այս էտյուդով կարող ենք քննարկել ձեզ հարմար լայնությունը։'),
      detail: text('Rounded profile with a satin surface', 'Կլորավուն եզր և ատլասե մակերես')
    },
    {
      id: 'parallel-bands', type: 'ring', metal: 'silver',
      name: text('Parallel Bands', 'Զուգահեռ մատանիներ'),
      spec: text('Brushed surface · Pair study', 'Խոզանակված մակերես · Զույգի էտյուդ'),
      alt: text('Two overlapping silver-tone bands on blue-gray paper', 'Երկու արծաթագույն մատանի՝ կապտամոխրագույն թղթի վրա'),
      body: text('Two bands can share a profile and still feel different. Compare widths, choose a surface for each, or reserve a few words for an inscription on the inside.', 'Երկու մատանի կարող են նույն ձևն ունենալ և տարբեր զգացողություն տալ։ Համեմատեք լայնությունները, ընտրեք մակերեսը կամ ներսի փորագրության համար մի քանի բառ մտածեք։'),
      detail: text('Two widths with a brushed finish', 'Երկու լայնություն և խոզանակված մակերես')
    },
    {
      id: 'fold-pendant', type: 'pendant', metal: 'gold',
      name: text('Fold Pendant', 'Ծալք'),
      spec: text('Folded profile · Pendant study', 'Ծալված ձև · Կախազարդի էտյուդ'),
      alt: text('Folded gold-tone pendant on a fine chain against burgundy velvet', 'Ծալված ոսկեգույն կախազարդ՝ բարակ շղթայով, բորդո թավիշի վրա'),
      body: text('One fold lets the pendant turn between light and shade. Discuss the depth of the fold, the length of the chain and where you would like the piece to fall.', 'Մեկ ծալքը ստեղծում է լույսի և ստվերի խաղ։ Կարող ենք քննարկել ծալքի խորությունը, շղթայի երկարությունն ու այն, թե ինչ բարձրության վրա եք ցանկանում կրել կախազարդը։'),
      detail: text('Curved fold on a fine chain', 'Կորությամբ ծալք և բարակ շղթա')
    }
  ];
}
