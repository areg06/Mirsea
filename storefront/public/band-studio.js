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
const startCompare = document.getElementById('start-compare');
const comparison = document.getElementById('comparison');
const singleView = document.getElementById('single-view');
const preview = document.getElementById('reference-preview');
const shareFallback = document.getElementById('share-fallback');
const shareUrl = document.getElementById('share-url');
const inscription = document.getElementById('inscription-text');
const commissionInscription = document.getElementById('commission-inscription');
const inscriptionLimit = 250;
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(language, {granularity: 'grapheme'}) : null;
let designA;
let comparisonViewA, comparisonViewB;
let shareAttempt = 0;

document.title = copy.title + ' · Mirséa';
document.querySelector('meta[name="description"]').content = copy.intro;
for (const element of document.querySelectorAll('[data-copy]')) element.textContent = copy[element.dataset.copy];
document.getElementById('collection-link').href = localLink('/#collection');
function syncControls() {
  controls.elements.metal.value = design.metal;
  controls.elements.profile.value = design.profile;
  controls.elements.width.value = String(design.width);
}
syncControls();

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

function designSummary(variant) {
  return [copy[variant.metal], copy[variant.profile], variant.width + ' ' + copy.unit].join(' · ');
}

function renderChoices() {
  const width = design.width + ' ' + copy.unit;
  const summary = designSummary(design);
  caption.textContent = study ? study.name + ' — ' + summary : summary;
  canvas.setAttribute('aria-label', copy.model + ' · ' + summary);
  widthValue.value = width;
  controls.elements.width.setAttribute('aria-valuetext', width);
  commission.href = designLink('/commission.html');
  commission.hidden = catalogOnly;
  for (const option of document.querySelectorAll('.language-option')) {
    option.href = designLink('/band-studio.html', option.hreflang);
  }
  if (designA) {
    document.getElementById('summary-b').textContent = summary;
    comparisonViewB?.set(design);
  }
}

function updateDesign(next) {
  Object.assign(design, next);
  shareAttempt++;
  shareFallback.hidden = true;
  shareUrl.value = '';
  briefStatus.textContent = '';
  viewer?.set(design);
  renderChoices();
  history.replaceState(null, '', designLink('/band-studio.html'));
}
controls.addEventListener('submit', event => event.preventDefault());
controls.addEventListener('input', event => {
  if (!['metal', 'profile', 'width'].includes(event.target.name)) return;
  updateDesign({
    metal: controls.elements.metal.value,
    profile: controls.elements.profile.value,
    width: Number(controls.elements.width.value)
  });
});
renderChoices();

startCompare.addEventListener('click', () => {
  const title = document.getElementById('compare-title');
  if (designA) {
    title.focus();
    return;
  }
  designA = { ...design };
  singleView.hidden = true;
  comparison.hidden = false;
  startCompare.textContent = copy.compare;
  startCompare.setAttribute('aria-expanded', 'true');
  document.querySelector('.ref-panel').append(preview);
  document.getElementById('summary-a').textContent = designSummary(designA);
  const canvasA = document.getElementById('canvas-a');
  const canvasB = document.getElementById('canvas-b');
  try {
    comparisonViewA ??= createBandRenderer(canvasA, designA);
    comparisonViewB ??= createBandRenderer(canvasB, design);
    comparisonViewA.set(designA);
    canvasA.hidden = canvasB.hidden = false;
    document.getElementById('compare-error').hidden = true;
  } catch {
    canvasA.hidden = canvasB.hidden = true;
    document.getElementById('compare-error').hidden = false;
  }
  renderChoices();
  title.focus();
});

function selectVariant(variant, message) {
  designA = null;
  comparison.hidden = true;
  singleView.hidden = false;
  startCompare.textContent = copy.compareStart;
  startCompare.setAttribute('aria-expanded', 'false');
  document.querySelector('.board-tools').before(preview);
  updateDesign(variant);
  syncControls();
  briefStatus.textContent = message;
  startCompare.focus();
}
document.getElementById('apply-a').addEventListener('click', () => selectVariant(designA, copy.appliedA));
document.getElementById('apply-b').addEventListener('click', () => selectVariant(design, copy.appliedB));

function characters(text) {
  return segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
}

function updateInscription() {
  let count = characters(inscription.value).length;
  const overLimit = count > inscriptionLimit;
  if (overLimit) {
    // Preserve the text after a mid-line insertion. Trim only the excess at the caret.
    const caret = inscription.selectionEnd;
    const suffix = inscription.value.slice(caret);
    const available = Math.max(0, inscriptionLimit - characters(suffix).length);
    const prefix = characters(inscription.value.slice(0, caret)).slice(0, available).join('');
    inscription.value = characters(prefix + suffix).slice(0, inscriptionLimit).join('');
    inscription.setSelectionRange(prefix.length, prefix.length);
    count = characters(inscription.value).length;
  }
  document.getElementById('inscription-limit').textContent = overLimit ? copy.inscriptionLimit : '';
  document.getElementById('inscription-count').value = count + ' / ' + inscriptionLimit;
  commissionInscription.hidden = catalogOnly || !count;
  if (commissionInscription.hidden) commission.removeAttribute('aria-describedby');
  else commission.setAttribute('aria-describedby', 'commission-inscription');
}
inscription.addEventListener('input', event => {
  if (!event.isComposing) updateInscription();
  briefStatus.textContent = '';
});
inscription.addEventListener('compositionend', updateInscription);

document.getElementById('share-design').addEventListener('click', async () => {
  const url = new URL(designLink('/band-studio.html'), location.origin).href;
  const attempt = ++shareAttempt;
  const privacyNote = inscription.value ? ' ' + copy.sharePrivacy : '';
  try {
    await navigator.clipboard.writeText(url);
    if (attempt === shareAttempt) {
      shareFallback.hidden = true;
      briefStatus.textContent = copy.shared + privacyNote;
    }
  } catch {
    if (attempt !== shareAttempt) return;
    shareFallback.hidden = false;
    shareUrl.value = url;
    shareUrl.focus();
    shareUrl.select();
    briefStatus.textContent = copy.manualShare + privacyNote;
  }
});

document.getElementById('save-brief').addEventListener('click', () => {
  updateInscription();
  const link = new URL(designLink('/band-studio.html'), location.origin);
  const lines = [
    'Mirséa · ' + copy.brief,
    ...(study ? [study.name] : []),
    '',
    copy.metal + ' — ' + copy[design.metal],
    copy.profile + ' — ' + copy[design.profile],
    copy.width + ' — ' + design.width + ' ' + copy.unit,
    ...(inscription.value ? ['', copy.inscriptionLabel, inscription.value] : []),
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
    (designA ? preview : board).scrollIntoView({block: 'nearest'});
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
  comparisonViewA?.destroy();
  comparisonViewB?.destroy();
});
