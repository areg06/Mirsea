import { hy, localLink } from './studio.js';

import { getStudies } from './studies.js';

const text = (en, armenian) => hy ? armenian : en;
const studies = getStudies(hy);
function image(study, eager = false) {
  return `<img src="/assets/${study.id}.webp" width="724" height="724" loading="${eager?'eager':'lazy'}" alt="${study.alt}">`;
}
function detailLink(id) {
  return localLink('/piece.html?id=' + id);
}
const grid = document.querySelector('#piece-grid');
if (grid) {
  grid.innerHTML = studies.map(s => `<a class="piece-card" data-type="${s.type}" href="${detailLink(s.id)}">
    <div class="product-frame">${image(s)}</div><div class="card-caption"><div><h3>${s.name}</h3><p>${s.spec}</p></div><span class="arrow-ne" aria-hidden="true"></span></div>
  </a>`).join('');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  for (const button of buttons) button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    for (const card of grid.children) card.hidden = filter !== 'all' && filter !== card.dataset.type;
    const count = grid.querySelectorAll('.piece-card:not([hidden])').length;
    document.querySelector('#piece-count').textContent = text(count+' design studies shown', 'Ցուցադրվում է '+count+' էտյուդ');
  });
}
const detail = document.querySelector('#piece-detail');
if (detail) {
  const study = studies.find(s => s.id === new URL(location.href).searchParams.get('id'));
  if (study) {
    document.title = study.name + ' · Mirséa';
    detail.innerHTML = `<div class="piece-layout"><figure class="detail-photo">${image(study,true)}<figcaption class="image-key">${text('Design study','Դիզայնի էտյուդ')}</figcaption></figure>
      <div class="piece-copy"><p class="eyebrow">${text('The collection','Հավաքածու')}</p><h1>${study.name}</h1>
        <p>${study.body}</p><dl><dt>${text('Form','Ձև')}</dt><dd>${study.detail}</dd><dt>${text('Ordering','Պատվեր')}</dt><dd>${text('Individual quote after design review','Անհատական առաջարկ՝ մանրամասները քննարկելուց հետո')}</dd></dl>
        <fieldset class="metal-choice"><legend>${text('Metal to discuss','Քննարկվող մետաղ')}</legend>
          ${['gold','silver'].map(m=>`<label><input type="radio" name="metal" value="${m}" ${m===study.metal?'checked':''}><span>${m==='gold'?text('Gold','Ոսկի'):text('Silver','Արծաթ')}</span></label>`).join('')}</fieldset>
        <a class="button dark" id="inquire" href="${localLink('/commission.html?piece='+study.id+'&material='+study.metal)}"><span>${text('Discuss this design','Քննարկել այս տարբերակը')}</span><span class="arrow-ne" aria-hidden="true"></span></a>
        <p class="detail-note">${text('Concept illustration. Final dimensions, materials, cost and timing are agreed with the maker.','Պատկերը դիզայնի էտյուդ է։ Չափսերը, նյութը, արժեքն ու ժամկետները կհստակեցնենք վարպետի հետ։')}</p>
      </div></div>`;
    detail.addEventListener('change', e => {
      if (e.target.name === 'metal') document.querySelector('#inquire').href = localLink('/commission.html?piece='+study.id+'&material='+e.target.value);
    });
  } else {
    document.title=text('Study unavailable','Էտյուդը չի գտնվել')+' · Mirséa';
    detail.innerHTML='<h1>'+text('Study unavailable','Էտյուդը չի գտնվել')+'</h1><p>'+text('Choose another design from the collection.','Ընտրեք մեկ այլ էտյուդ հավաքածուից։')+'</p>';
  }
}
