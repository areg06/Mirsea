import { aboutCommissions, assetUrl, catalogOnly, language, localLink } from './studio.js';

import { getStudies } from './studies.js';
import { selectCopy } from './locales.js';

const text = selectCopy.bind(null, language);
const studies = getStudies(language);
function image(study, eager = false) {
  return `<img src="${assetUrl('assets/' + study.id + '.webp')}" width="724" height="724" loading="${eager?'eager':'lazy'}" alt="${study.alt}">`;
}
function detailLink(id) {
  return localLink('/piece.html?id=' + id);
}
function updateCatalogLinks() {
  for (const option of document.querySelectorAll('.language-option')) {
    option.href = localLink(location.href, option.hreflang);
  }
}
function rememberChoice(key, value) {
  const page = new URL(location.href);
  if (value) page.searchParams.set(key, value);
  else page.searchParams.delete(key);
  history.replaceState(history.state, '', page);
  updateCatalogLinks();
}
window.addEventListener('hashchange', updateCatalogLinks);

const grid = document.querySelector('#piece-grid');
if (grid) {
  grid.innerHTML = studies.map(s => `<a class="piece-card" data-type="${s.type}" href="${detailLink(s.id)}">
    <div class="product-frame">${image(s)}</div><div class="card-caption"><div><h3>${s.name}</h3><p>${s.spec}</p></div><span class="arrow-ne" aria-hidden="true"></span></div>
  </a>`).join('');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  function filterPieces(button) {
    const filter = button.dataset.filter;
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    for (const card of grid.children) card.hidden = filter !== 'all' && filter !== card.dataset.type;
    const count = grid.querySelectorAll('.piece-card:not([hidden])').length;
    document.querySelector('#piece-count').textContent = text(
      count === 1 ? '1 design study shown' : count + ' design studies shown',
      'Ցուցադրվում է ' + count + ' էտյուդ',
      'ნაჩვენებია ' + count + ' ესკიზი',
      'Показано эскизов: ' + count
    );
  }
  const initialFilter = new URL(location.href).searchParams.get('filter');
  const initialButton = buttons.find(button => button.dataset.filter === initialFilter);
  if (initialButton) filterPieces(initialButton);
  for (const button of buttons) button.addEventListener('click', () => {
    filterPieces(button);
    rememberChoice('filter', button.dataset.filter === 'all' ? '' : button.dataset.filter);
  });
}
const detail = document.querySelector('#piece-detail');
if (detail) {
  const page = new URL(location.href);
  const study = studies.find(s => s.id === (page.searchParams.get('id') || document.documentElement.dataset.study));
  if (study) {
    const metals = ['gold', 'silver'];
    const requestedMetal = page.searchParams.get('material');
    const selectedMetal = metals.includes(requestedMetal) ? requestedMetal : study.metal;
    document.title = study.name + ' · Mirséa';
    detail.innerHTML = `<div class="piece-layout"><figure class="detail-photo">${image(study,true)}<figcaption class="image-key">${text('Design study','Դիզայնի էտյուդ','დიზაინის ესკიზი','Эскиз украшения')}</figcaption></figure>
      <div class="piece-copy"><p class="eyebrow">${text('The collection','Հավաքածու','კოლექცია','Коллекция')}</p><h1>${study.name}</h1>
        <p>${study.body}</p><dl><dt>${text('Form','Ձև','ფორმა','Форма')}</dt><dd>${study.detail}</dd><dt>${text('Ordering','Պատվեր','შეკვეთა','Заказ')}</dt><dd>${text('Individual quote after design review','Անհատական առաջարկ՝ մանրամասները քննարկելուց հետո','ფასს დეტალების განხილვის შემდეგ შეგატყობინებთ','Мастер рассчитает стоимость после обсуждения деталей')}</dd></dl>
        <fieldset class="metal-choice"><legend>${text('Metal to discuss','Քննարկվող մետաղ','სასურველი ლითონი','Какой металл вам ближе?')}</legend>
          ${metals.map(m=>`<label><input type="radio" name="metal" value="${m}" ${m===selectedMetal?'checked':''}><span>${m==='gold'?text('Gold','Ոսկի','ოქრო','Золото'):text('Silver','Արծաթ','ვერცხლი','Серебро')}</span></label>`).join('')}</fieldset>
        <div class="piece-actions">
          ${study.type === 'ring' ? `<a class="button dark" id="customize-ring" href="${localLink('/band-studio.html?piece='+study.id+'&material='+selectedMetal)}"><span>${text('Customize this ring','Փոփոխել մատանու դիզայնը','შეცვალეთ ამ ბეჭდის დიზაინი','Изменить дизайн кольца')}</span><span class="arrow-ne" aria-hidden="true"></span></a>` : ''}
          <a class="${study.type === 'ring' ? 'line-link' : 'button dark'}" id="inquire" href="${localLink('/commission.html?piece='+study.id+'&material='+selectedMetal)}"><span>${catalogOnly ? aboutCommissions : text('Discuss this design','Քննարկել այս տարբերակը','ამ დიზაინის განხილვა','Обсудить этот эскиз')}</span><span class="arrow-ne" aria-hidden="true"></span></a>
        </div>
        <p class="detail-note">${text('Concept illustration. Final dimensions, materials, cost and timing are agreed with the maker.','Պատկերը դիզայնի էտյուդ է։ Չափսերը, նյութը, արժեքն ու ժամկետները կհստակեցնենք վարպետի հետ։','სურათზე დიზაინის ესკიზია. ზომებს, მასალას, ფასსა და დამზადების ვადას ოსტატთან შეათანხმებთ.','На иллюстрации показан эскиз. Размеры, материал, стоимость и срок изготовления вы согласуете с мастером.')}</p>
      </div></div>`;
    detail.addEventListener('change', e => {
      if (e.target.name !== 'metal') return;
      const metal = e.target.value;
      document.querySelector('#inquire').href = localLink('/commission.html?piece=' + study.id + '&material=' + metal);
      const studioLink = document.querySelector('#customize-ring');
      if (studioLink) studioLink.href = localLink('/band-studio.html?piece=' + study.id + '&material=' + metal);
      rememberChoice('material', metal);
    });
  } else {
    document.title=text('Study unavailable','Էտյուդը չի գտնվել','ესკიზი ვერ მოიძებნა','Эскиз не найден')+' · Mirséa';
    detail.innerHTML='<h1>'+text('Study unavailable','Էտյուդը չի գտնվել','ესკიზი ვერ მოიძებნა','Эскиз не найден')+'</h1><p>'+text('Choose another design from the collection.','Ընտրեք մեկ այլ էտյուդ հավաքածուից։','აირჩიეთ სხვა ესკიზი კოლექციიდან.','Выберите другой эскиз из коллекции.')+'</p>';
  }
}
