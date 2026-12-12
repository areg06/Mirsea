import { assetUrl, language, localLink } from './studio.js';
import { getStudies } from './studies.js';

document.title = document.querySelector('h1').textContent + ' · Mirséa';
const description = document.querySelector('meta[name="description"]');
const localizedDescription = description.getAttribute('data-content-' + language);
if (localizedDescription) description.content = localizedDescription;

const selection = document.getElementById('selection');
if (selection) {
  const query = new URLSearchParams(location.search);
  const study = getStudies(language).find(item => item.id === query.get('piece'));
  if (study) {
    const metals = {
      en: { gold: 'Gold', silver: 'Silver', label: 'Metal preference' },
      hy: { gold: 'Ոսկի', silver: 'Արծաթ', label: 'Նախընտրելի մետաղ' },
      ka: { gold: 'ოქრო', silver: 'ვერცხლი', label: 'სასურველი ლითონი' },
      ru: { gold: 'Золото', silver: 'Серебро', label: 'Выбранный металл' }
    };
    const material = query.get('material');
    const materialLabel = document.getElementById('selection-metal');
    const detailParams = new URLSearchParams({id: study.id});
    if (material === 'gold' || material === 'silver') {
      detailParams.set('material', material);
      materialLabel.textContent = metals[language].label + ' · ' + metals[language][material];
    } else {
      materialLabel.hidden = true;
    }
    document.getElementById('selection-name').textContent = study.name;
    const image = document.getElementById('study-image');
    image.src = assetUrl('assets/' + study.id + '.webp');
    image.alt = study.alt;
    const link = document.getElementById('study-link');
    link.href = localLink('/piece.html?' + detailParams);
    link.hidden = false;
    document.getElementById('collection-link').className = 'line-link';
    selection.hidden = false;
  }
}
