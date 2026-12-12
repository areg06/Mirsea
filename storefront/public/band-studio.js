import { language, catalogOnly, localLink } from './studio.js';
import { bandParameters, readBandDesign, ringStudy } from './band-design.js';
import { bandCopy } from './band-copy.js';
import { createBandRenderer } from './band-renderer.js';
import { getStudies } from './studies.js';

const copy = bandCopy[language];
const query = new URLSearchParams(location.search);
const piece = ringStudy(query);
const study = piece && getStudies(language).find(item => item.id === piece);
const metal = query.get('material');
const design = readBandDesign(query) || {
  metal: ['silver', 'gold'].includes(metal) ? metal : (study?.metal || 'gold'),
  profile: piece === 'parallel-bands' ? 'flat' : 'rounded',
  width: 5
};
const controls = document.getElementById('band-controls');
const canvas = document.getElementById('band-canvas');
const caption = document.getElementById('model-caption');
const commission = document.getElementById('design-commission');
const briefStatus = document.getElementById('brief-status');
const widthValue = document.getElementById('width-value');

document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.intro;
for (const element of document.querySelectorAll('[data-copy]')) element.textContent = copy[element.dataset.copy];
document.getElementById('collection-link').href = localLink('/#collection');
controls.elements.metal.value = design.metal;
controls.elements.profile.value = design.profile;
controls.elements.width.value = String(design.width);

let viewer;
try {
  viewer = createBandRenderer(canvas, design);
  document.querySelector('.board-tools').hidden = false;
  document.getElementById('rotate-left').addEventListener('click', () => viewer.rotate(-20));
  document.getElementById('rotate-right').addEventListener('click', () => viewer.rotate(20));
  document.getElementById('reset-view').addEventListener('click', () => viewer.reset());
} catch {
  document.getElementById('preview-error').hidden = false;
}

function designLink(path, locale = language) {
  return localLink(path + '?' + bandParameters(design, piece), locale);
}

function renderChoices() {
  const width = design.width + ' ' + copy.unit;
  const summary = [copy[design.metal], copy[design.profile], width].join(' · ');
  caption.textContent = study ? study.name + ' — ' + summary : summary;
  canvas.setAttribute('aria-label', copy.model + ' · ' + summary);
  widthValue.value = width;
  controls.elements.width.setAttribute('aria-valuetext', width);
  commission.href = designLink('/commission.html');
  commission.hidden = catalogOnly;
  for (const option of document.querySelectorAll('.language-option')) {
    option.href = designLink('/band-studio.html', option.hreflang);
  }
}
controls.addEventListener('submit', event => event.preventDefault());
controls.addEventListener('input', () => {
  design.metal = controls.elements.metal.value;
  design.profile = controls.elements.profile.value;
  design.width = Number(controls.elements.width.value);
  viewer?.set(design);
  renderChoices();
  history.replaceState(null, '', designLink('/band-studio.html'));
  briefStatus.textContent = '';
});
renderChoices();

document.getElementById('save-brief').addEventListener('click', () => {
  const link = new URL(designLink('/band-studio.html'), location.origin);
  const lines = [
    'Mirséa · ' + copy.brief,
    ...(study ? [study.name] : []),
    '',
    copy.metal + ' — ' + copy[design.metal],
    copy.profile + ' — ' + copy[design.profile],
    copy.width + ' — ' + design.width + ' ' + copy.unit,
    '',
    copy.review,
    '',
    copy.reopen, link.href, ''
  ];
  const file = new Blob(['\uFEFF', lines.join('\n')], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const download = document.createElement('a');
  download.href = url;
  download.download = 'Mirsea-' + language + '-' + design.width + 'mm.txt';
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  briefStatus.textContent = copy.saved;
});

const fileInput = document.getElementById('reference');
const preview = document.getElementById('reference-preview');
const remove = document.getElementById('clear-reference');
const refStatus = document.getElementById('ref-status');
const board = document.querySelector('.band-board');
preview.alt = copy.refAlt;
let displayedUrl;
let revision = 0;

function clearPhoto() {
  revision++;
  preview.removeAttribute('src');
  preview.hidden = remove.hidden = true;
  board.classList.remove('comparing');
  if (displayedUrl) URL.revokeObjectURL(displayedUrl);
  displayedUrl = null;
  fileInput.value = '';
}

async function isReferencePhoto(file) {
  if (!file.size || file.size > 8 * 1024 * 1024) return false;
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  return (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
    [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
}
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const request = ++revision;
  let url;
  try {
    if (!await isReferencePhoto(file)) throw new Error('Invalid image');
    url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    await image.decode();
    if (request !== revision) return;
    if (displayedUrl) URL.revokeObjectURL(displayedUrl);
    displayedUrl = url;
    preview.src = url;
    preview.hidden = remove.hidden = false;
    board.classList.add('comparing');
    board.scrollIntoView({block: 'nearest'});
    refStatus.textContent = copy.refReady;
  } catch {
    if (request === revision) refStatus.textContent = copy.refError;
  } finally {
    if (url && url !== displayedUrl) URL.revokeObjectURL(url);
    if (request === revision) fileInput.value = '';
  }
});
remove.addEventListener('click', () => {
  clearPhoto();
  refStatus.textContent = copy.refRemoved;
  fileInput.focus();
});
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  clearPhoto();
  viewer?.destroy();
});
