import { escapeHtml } from './html.js';
import { selectCopy } from './locales.js';
import { getStudies } from './studies.js';

function galleryCopy(study, language) {
  const t = selectCopy.bind(null, language);
  const details = {
    'soft-edge': {
      name: t('Rounded edge', 'Կլորավուն եզր', 'მომრგვალებული კიდე', 'Скруглённый край'),
      caption: t('A fine highlight follows the curve where the satin face rolls into the inner rim.',
        'Լույսի բարակ գիծն ընդգծում է կորությունը՝ ատլասե մակերեսից մինչև ներսի եզրը։',
        'სინათლის წვრილი ზოლი მიუყვება რკალს იქ, სადაც ატლასისებრი ზედაპირი შიდა კიდეს უერთდება.',
        'Тонкий блик подчёркивает изгиб, по которому сатиновая поверхность переходит во внутренний край.'),
      alt: t('Close-up of the rounded gold-tone edge, with a narrow highlight along its curve',
        'Ոսկեգույն կլորավուն եզրը խոշոր պլանով՝ լուսավոր նեղ գծով կորության երկայնքով',
        'ოქროსფერი მომრგვალებული კიდე ახლოდან, რკალს წვრილი ნათელი ზოლი მიჰყვება',
        'Крупный план скруглённого золотистого края с узким бликом вдоль изгиба')
    },
    'parallel-bands': {
      name: t('Brush lines', 'Մշակման գծեր', 'შლიფვის ხაზები', 'Штрихи шлифовки'),
      caption: t('Fine brush lines run around the outside of both bands. A smooth inner rim catches the light.',
        'Երկու մատանիների արտաքին մակերեսի երկայնքով երևում են մշակման նուրբ գծերը։ Ներսի հարթ եզրն արտացոլում է լույսը։',
        'ორივე ბეჭდის გარე ზედაპირს შლიფვის წვრილი ხაზები წრიულად მიუყვება. გლუვ შიდა კიდეზე სინათლე ირეკლება.',
        'На внешней стороне обоих колец видны тонкие штрихи по окружности. Гладкий внутренний край отражает свет.'),
      alt: t('Close-up of the two silver-tone bands showing brushed lines and polished inner edges',
        'Երկու արծաթագույն մատանիները խոշոր պլանով՝ մշակման բարակ գծերով և փայլուն ներսի եզրերով',
        'ორი ვერცხლისფერი ბეჭედი ახლოდან, ჩანს შლიფვის ხაზები და პრიალა შიდა კიდეები',
        'Два серебристых кольца крупным планом: тонкая шлифовка снаружи и блестящие края внутри')
    },
    'fold-pendant': {
      name: t('Central fold', 'Կենտրոնական ծալք', 'ცენტრალური ნაკეცი', 'Центральный сгиб'),
      caption: t('The fold sweeps diagonally from the chain to the tip, dividing the bright face from the shaded curve.',
        'Ծալքը շղթայից թեքությամբ ձգվում է դեպի ծայրը՝ առանձնացնելով լուսավոր երեսն ու ստվերոտ կորությունը։',
        'ნაკეცი ჯაჭვიდან წვერისკენ დიაგონალურად ეშვება და განათებულ მხარეს დაჩრდილული მრუდისგან გამოყოფს.',
        'Сгиб идёт по диагонали от цепочки к кончику, разделяя освещённую сторону и плавный изгиб в тени.'),
      alt: t('Close-up of the gold-tone pendant with a diagonal fold between light and shadow',
        'Ոսկեգույն կախազարդը խոշոր պլանով՝ լույսն ու ստվերը բաժանող շեղ ծալքով',
        'ოქროსფერი გულსაკიდი ახლოდან, დიაგონალური ნაკეცი შუქსა და ჩრდილს შორის',
        'Крупный план золотистой подвески с диагональным сгибом между светом и тенью')
    }
  };
  return {
    full: {name: t('Whole piece', 'Ամբողջ զարդը', 'სრული ხედი', 'Общий вид'), caption: study.spec, alt: study.alt},
    close: details[study.id],
    concept: t('Design study', 'Դիզայնի էտյուդ', 'დიზაინის ესკიზი', 'Эскиз украшения'),
    closeView: t('Detail', 'Մանրամասն', 'დეტალი', 'Деталь'),
    enlarge: t('Enlarge', 'Խոշորացնել', 'გადიდება', 'Увеличить'),
    closeDialog: t('Close', 'Փակել', 'დახურვა', 'Закрыть'),
    gallery: t('Study views', 'Էտյուդի պատկերներ', 'ესკიზის ხედები', 'Виды эскиза'),
    zoom: t('Zoom 2×', 'Խոշորացում 2×', 'გადიდება 2×', 'Масштаб 2×'),
    pan: t('Scroll or use the arrow keys to inspect the enlarged image.', 'Տեղաշարժեք պատկերը մատով կամ սլաքների ստեղներով՝ մանրամասն դիտելու համար։',
      'გადიდებული გამოსახულების დასათვალიერებლად გადაადგილეთ იგი თითით ან ისრიანი ღილაკებით.',
      'Перемещайте увеличенное изображение пальцем или клавишами со стрелками.'),
    related: t('More design studies', 'Այլ դիզայնի էտյուդներ', 'სხვა დიზაინის ესკიზები', 'Другие эскизы'),
  };
}

function originalPath(path, language) {
  if (language === 'en') return path;
  const url = new URL(path, 'https://studio.invalid');
  url.searchParams.set('lang', language);
  return url.pathname + url.search + url.hash;
}

export function renderStudyDetail(study, options = {}) {
  const {language = 'en', catalogOnly = false, material, assetUrl = path => '/' + path,
    localLink = path => originalPath(path, language)} = options;
  const text = selectCopy.bind(null, language);
  const copy = galleryCopy(study, language);
  const metals = ['gold', 'silver'];
  const selectedMetal = metals.includes(material) ? material : study.metal;
  const src = escapeHtml(assetUrl('assets/' + study.id + '.webp'));
  const macro = escapeHtml(assetUrl('assets/' + study.id + '-detail.webp'));
  const related = getStudies(language).filter(item => item.id !== study.id);
  const viewTitle = {full: copy.full.name, close: copy.closeView + ' · ' + copy.close.name};

  const switches = ['full', 'close'].map(view => {
    const picture = view === 'full' ? src : macro;
    return `<a class="study-view-choice" href="${picture}" type="image/webp" data-study-view="${view}"${view === 'full' ? ' aria-current="true"' : ''}>
      <img width="74" height="74" src="${picture}" alt=""><span>${escapeHtml(viewTitle[view])}</span></a>`;
  }).join('');
  const gallery = `<section class="study-visuals" aria-label="${escapeHtml(copy.gallery)}">
    <figure class="study-figure"><a class="study-image-open" id="study-open" href="${src}" type="image/webp" aria-haspopup="dialog" aria-controls="study-inspector"
      aria-label="${escapeHtml(copy.enlarge + ' · ' + study.name)}">
      <img id="study-photo" width="724" height="724" src="${src}" alt="${escapeHtml(copy.full.alt)}" fetchpriority="high">
      <span class="study-enlarge"><span class="study-plus" aria-hidden="true"></span>${escapeHtml(copy.enlarge)}</span></a>
      <figcaption id="study-caption" aria-live="polite">${escapeHtml(copy.full.caption)}</figcaption></figure>
    <nav class="study-choices" aria-label="${escapeHtml(copy.gallery)}">${switches}</nav></section>`;
  const inspector = `<dialog id="study-inspector" class="study-inspector" aria-labelledby="study-dialog-title">
    <header class="study-inspector-head"><div><span class="study-modal-type">${escapeHtml(copy.concept)}</span>
      <h2 id="study-dialog-title">${escapeHtml(study.name)}</h2></div>
      <form method="dialog"><button class="study-dialog-close" autofocus>${escapeHtml(copy.closeDialog)} <span aria-hidden="true">×</span></button></form></header>
    <div id="study-viewport" class="study-viewport" role="region" aria-label="${escapeHtml(copy.gallery)}" tabindex="0">
      <div class="study-image-stage"><img id="study-large" width="724" height="724" alt=""></div></div>
    <div class="study-inspector-controls"><div class="study-inspector-choices" role="group" aria-label="${escapeHtml(copy.gallery)}">
      <button type="button" data-inspect-view="full" aria-pressed="true">${escapeHtml(viewTitle.full)}</button>
      <button type="button" data-inspect-view="close" aria-pressed="false">${escapeHtml(viewTitle.close)}</button></div>
      <button type="button" id="study-zoom" aria-pressed="false">${escapeHtml(copy.zoom)}</button></div>
    <p id="study-dialog-caption" aria-live="polite"></p><p id="study-pan" class="study-pan" hidden>${escapeHtml(copy.pan)}</p></dialog>`;
  const relatedLinks = related.map(item => `<a href="${escapeHtml(localLink('/piece.html?id=' + item.id))}">
    <img width="132" height="132" src="${escapeHtml(assetUrl('assets/' + item.id + '.webp'))}" alt="" loading="lazy">
    <span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.spec)}</small></span><span class="arrow-ne" aria-hidden="true"></span></a>`).join('');
  return `<header class="study-heading"><div><span class="study-type">${escapeHtml(copy.concept)}</span><h1>${escapeHtml(study.name)}</h1></div>
      <p>${escapeHtml(study.body)}</p></header>
    <div class="piece-layout" data-rendered-study="${escapeHtml(study.id)}" data-gallery-lang="${language}" data-gallery-metal="${selectedMetal}" data-catalog="${catalogOnly}">${gallery}
      <div class="piece-copy"><h2>${text('Design details','Դիզայնի մանրամասները','დიზაინის დეტალები','Детали дизайна')}</h2>
        <dl><div><dt>${text('Form','Ձև','ფორმა','Форма')}</dt><dd>${escapeHtml(study.detail)}</dd></div>
        <div><dt>${text('Ordering','Պատվեր','შეკვეთა','Заказ')}</dt><dd>${text('Individual quote after design review','Անհատական առաջարկ՝ մանրամասները քննարկելուց հետո','ფასს დეტალების განხილვის შემდეგ შეგატყობინებთ','Мастер рассчитает стоимость после обсуждения деталей')}</dd></div></dl>
        <fieldset class="metal-choice"><legend>${text('Metal to discuss','Քննարկվող մետաղ','სასურველი ლითონი','Какой металл вам ближе?')}</legend>
          ${metals.map(m=>`<label><input type="radio" name="metal" value="${m}" ${m===selectedMetal?'checked':''}><span><i class="study-metal study-metal-${m}" aria-hidden="true"></i>${m==='gold'?text('Gold','Ոսկի','ოქრო','Золото'):text('Silver','Արծաթ','ვერცხლი','Серебро')}</span></label>`).join('')}</fieldset>
        <div class="piece-actions">
          ${study.type === 'ring' ? `<a class="button dark" id="customize-ring" href="${escapeHtml(localLink('/band-studio.html?piece='+study.id+'&material='+selectedMetal))}"><span>${text('Customize this ring','Փոփոխել մատանու դիզայնը','შეცვალეთ ამ ბეჭდის დიზაინი','Изменить дизайн кольца')}</span><span class="arrow-ne" aria-hidden="true"></span></a>` : ''}
          <a class="${study.type === 'ring' ? 'line-link' : 'button dark'}" id="inquire" href="${escapeHtml(localLink('/commission.html?piece='+study.id+'&material='+selectedMetal))}"><span>${catalogOnly ? text('About commissions','Պատվերների մասին','შეკვეთების შესახებ','О заказах') : text('Discuss this design','Քննարկել այս տարբերակը','ამ დიზაინის განხილვა','Обсудить этот эскиз')}</span><span class="arrow-ne" aria-hidden="true"></span></a>
        </div>
        <p class="detail-note">${text('Concept illustration. Final dimensions, materials, cost and timing are agreed with the maker.','Պատկերը դիզայնի էտյուդ է։ Չափսերը, նյութը, արժեքն ու ժամկետները կհստակեցնենք վարպետի հետ։','სურათზე დიზაინის ესკიზია. ზომებს, მასალას, ფასსა და დამზადების ვადას ოსტატთან შეათანხმებთ.','На иллюстрации показан эскиз. Размеры, материал, стоимость и срок изготовления вы согласуете с мастером.')}</p>
      </div></div>
    <aside class="study-related"><h2>${escapeHtml(copy.related)}</h2><div class="study-related-list">${relatedLinks}</div></aside>${inspector}`;
}

export function enhanceStudyGallery(root, study, language, assetUrl) {
  const copy = galleryCopy(study, language);
  const dialog = root.querySelector('#study-inspector');
  const open = root.querySelector('#study-open');
  const photo = root.querySelector('#study-photo');
  const caption = root.querySelector('#study-caption');
  const viewport = root.querySelector('#study-viewport');
  const large = root.querySelector('#study-large');
  const zoom = root.querySelector('#study-zoom');
  const instructions = root.querySelector('#study-pan');
  const choices = [...root.querySelectorAll('[data-study-view]')];
  const inspectorChoices = [...root.querySelectorAll('[data-inspect-view]')];
  const sources = {full: assetUrl('assets/' + study.id + '.webp'), close: assetUrl('assets/' + study.id + '-detail.webp')};
  let current = 'full';
  let enlarged = false;

  function sizeImage(center) {
    if (!dialog.open) return;
    const fit = Math.min(viewport.clientWidth, viewport.clientHeight);
    viewport.style.setProperty('--study-image-size', Math.round(fit * (enlarged ? 2 : 1)) + 'px');
    if (center) {
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    }
  }
  function changeZoom(value) {
    enlarged = value;
    zoom.setAttribute('aria-pressed', String(value));
    instructions.hidden = !value;
    if (value) viewport.setAttribute('aria-describedby', instructions.id);
    else viewport.removeAttribute('aria-describedby');
    sizeImage(true);
  }
  function switchView(view) {
    current = view;
    const description = copy[view];
    photo.src = sources[view];
    photo.alt = description.alt;
    open.href = sources[view];
    caption.textContent = description.caption;
    for (const choice of choices) {
      if (choice.dataset.studyView === view) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
    }
    for (const choice of inspectorChoices) choice.setAttribute('aria-pressed', String(choice.dataset.inspectView === view));
    if (dialog.open) {
      large.src = sources[view];
      large.alt = description.alt;
      root.querySelector('#study-dialog-caption').textContent = description.caption;
      changeZoom(false);
    }
  }
  for (const choice of choices) {
    choice.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      switchView(choice.dataset.studyView);
    });
  }
  if (typeof dialog.showModal !== 'function') return;
  open.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    dialog.showModal();
    document.documentElement.classList.add('enlarging-study');
    switchView(current);
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('enlarging-study');
    open.focus({preventScroll: true});
  });
  for (const choice of inspectorChoices) {
    choice.addEventListener('click', () => switchView(choice.dataset.inspectView));
  }
  zoom.addEventListener('click', () => {
    changeZoom(!enlarged);
    if (enlarged) viewport.focus({preventScroll: true});
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (enlarged && event.target === viewport) {
      const step = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
      if (step) {
        event.preventDefault();
        viewport.scrollBy(step[0] * viewport.clientWidth / 5, step[1] * viewport.clientHeight / 5);
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      switchView(current === 'full' ? 'close' : 'full');
    }
  });
  new ResizeObserver(() => sizeImage(false)).observe(viewport);
}
