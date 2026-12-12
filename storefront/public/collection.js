import { assetUrl, catalogOnly, language, localLink } from './studio.js';

import { renderStudyCard } from './study-card.js';
import { getStudies } from './studies.js';
import { enhanceStudyGallery, renderStudyDetail } from './study-detail.js';
import { selectCopy } from './locales.js';

const text = selectCopy.bind(null, language);
const studies = getStudies(language);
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
  if (grid.dataset.language !== language) {
    grid.innerHTML = studies.map(study => renderStudyCard(
      study, detailLink(study.id), assetUrl('assets/' + study.id + '.webp')
    )).join('');
  }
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
    const rendered = detail.querySelector('[data-rendered-study]')?.dataset;
    if (rendered?.renderedStudy !== study.id || rendered.galleryLang !== language ||
        rendered.galleryMetal !== selectedMetal || rendered.catalog !== String(catalogOnly)) {
      detail.innerHTML = renderStudyDetail(study, {language, catalogOnly, material: selectedMetal, localLink, assetUrl});
    }
    enhanceStudyGallery(detail, study, language, assetUrl);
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
