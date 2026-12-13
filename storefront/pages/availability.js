import { assetUrl, language, localLink } from './studio.js';
import { bandCopy } from './band-copy.js';
import { bandParameters, readBandDesign } from './band-design.js';
import { getStudies } from './studies.js';

document.title = document.querySelector('h1').textContent + ' · Mirséa';
const description = document.querySelector('meta[name="description"]');
const localizedDescription = description.getAttribute('data-content-' + language);
if (localizedDescription) description.content = localizedDescription;

const selection = document.getElementById('selection');
if (selection) {
  const query = new URLSearchParams(location.search);
  const selectedId = query.getAll('piece').length === 1 ? query.get('piece') : '';
  const study = getStudies(language).find(item => item.id === selectedId);
  const design = readBandDesign(query);
  const label = bandCopy[language];
  const briefLink = document.getElementById('brief-link');
  const material = query.getAll('material').length === 1 ? query.get('material') : '';
  const metal = ['gold', 'silver'].includes(material) ? material : '';
  const specification = document.getElementById('selection-metal');
  const title = document.getElementById('selection-name');

  if (design) {
    briefLink.href = localLink('/band-studio.html?' + bandParameters(design, study?.id));
    title.textContent = label[design.style || 'band'];
    const choices = [label[design.metal], label[design.profile], design.width + ' ' + label.unit];
    if (design.finish) choices.push(label[design.finish]);
    if (design.stone) choices.push(label[design.stone]);
    specification.textContent = choices.join(' · ');
    selection.hidden = false;
  }
  if (!design && !study && metal) {
    title.textContent = label[metal];
    specification.hidden = true;
    briefLink.href = localLink('/band-studio.html?material=' + metal);
    selection.hidden = false;
  }

  if (study) {
    const detailParams = new URLSearchParams({id: study.id});
    if (metal) detailParams.set('material', metal);
    if (!design) {
      title.textContent = study.name;
      specification.textContent = metal ? label.metal + ' · ' + label[metal] : '';
      specification.hidden = !metal;
    }
    const image = document.getElementById('study-image');
    image.src = assetUrl('assets/' + study.id + '.webp');
    image.alt = study.alt;
    const link = document.getElementById('study-link');
    link.href = localLink('/piece.html?' + detailParams);
    link.hidden = false;
    if (study.type === 'ring' || design) {
      link.className = 'line-link';
      if (!design) {
        const ringParams = new URLSearchParams({piece: study.id});
        if (metal) ringParams.set('material', metal);
        briefLink.href = localLink('/band-studio.html?' + ringParams);
      }
    } else {
      briefLink.hidden = true;
      const copy = {
        en: 'Keep this study as a reference for a pendant. Online inquiries have yet to open here.',
        hy: 'Պահպանեք այս էտյուդը որպես կախազարդի նմուշ։ Այստեղ առցանց հայտերի ընդունումը դեռ չի բացվել։',
        ka: 'შეინახეთ ეს ესკიზი გულსაკიდის ნიმუშად. ონლაინ განაცხადების მიღება აქ ჯერ არ დაწყებულა.',
        ru: 'Сохраните этот эскиз подвески как образец. Приём онлайн-заявок здесь пока закрыт.'
      };
      document.getElementById('commission-lead').textContent = copy[language];
    }
    selection.hidden = false;
  }
}
