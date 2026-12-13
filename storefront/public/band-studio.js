import { language, catalogOnly, localLink } from './studio.js';
import { bandParameters, readBandDesign, ringStudy } from './band-design.js';
import { bandCopy } from './band-copy.js';
import { createBandRenderer } from './band-renderer.js';
import { getStudies } from './studies.js';
import { initPhotoRelief, reliefImageHeader } from './photo-relief.js';
import { createRingSTL } from './ring-stl.js';

const copy = bandCopy[language];
const query = new URLSearchParams(location.search);
const piece = ringStudy(query);
const study = piece && getStudies(language).find(item => item.id === piece);
const metal = query.get('material');
const savedDesign = readBandDesign(query);
const fromCatalog = piece || query.has('design') || metal;
const design = {
  style: fromCatalog ? 'band' : 'solitaire', finish: 'polished',
  stone: fromCatalog ? 'clear' : 'green', relief: null,
  metal: ['silver', 'gold'].includes(metal) ? metal : (study?.metal || 'gold'),
  profile: piece === 'parallel-bands' ? 'flat' : 'rounded',
  width: fromCatalog ? 5 : 3,
  ...savedDesign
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
document.getElementById('collection-link').href = localLink('/catalog.html');
const tablist = document.getElementById('editor-tabs');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
tablist.setAttribute('aria-label', copy.editorLabel);

function showPanel(id) {
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    const current = panel.id === id;
    panel.hidden = !current;
    tab.setAttribute('aria-selected', String(current));
    tab.tabIndex = current ? 0 : -1;
  }
  syncLanguageLinks();
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => showPanel(tab.getAttribute('aria-controls')));
  tab.addEventListener('keydown', event => {
    const next = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const nextTab = tabs[(next + tabs.length) % tabs.length];
    nextTab.focus();
    nextTab.click();
  });
}
for (const link of document.querySelectorAll('[data-open-panel]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    const panel = document.getElementById(link.dataset.openPanel);
    showPanel(panel.id);
    tablist.querySelector('[aria-selected="true"]').focus({preventScroll: true});
    tablist.scrollIntoView({block: 'nearest'});
  });
}

function openPanelForFragment() {
  const target = document.getElementById(location.hash.slice(1));
  const panel = target?.closest('.editor-panel');
  if (panel) {
    showPanel(panel.id);
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
}
openPanelForFragment();
window.addEventListener('hashchange', openPanelForFragment);

function syncControls() {
  for (const field of ['style', 'metal', 'profile', 'finish', 'stone']) {
    controls.elements.namedItem(field).value = design[field];
  }
  controls.elements.width.value = String(design.width);
  const stoneField = document.getElementById('stone-field');
  stoneField.hidden = stoneField.disabled = design.style !== 'solitaire';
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
  const {style, finish, width, profile, metal} = design;
  const choices = {style, finish, width, profile, metal};
  if (style === 'solitaire') choices.stone = design.stone;
  return localLink(path + '?' + bandParameters(choices, piece), locale);
}

function syncLanguageLinks() {
  const panelId = tablist.querySelector('[aria-selected="true"]').getAttribute('aria-controls');
  const fragment = panelId === 'design-editor' ? '' : '#' + panelId;
  for (const option of document.querySelectorAll('.language-option')) {
    option.href = designLink('/band-studio.html', option.hreflang) + fragment;
  }
}

function activeRelief(variant) {
  return variant.style === 'signet' ? variant.relief : null;
}

function designSummary(variant, includeStyle = true) {
  const parts = [copy[variant.metal], copy[variant.finish], copy[variant.profile], variant.width + ' ' + copy.unit];
  if (includeStyle) parts.unshift(copy[variant.style]);
  if (variant.style === 'solitaire') parts.push(copy[variant.stone]);
  if (activeRelief(variant)) parts.push(copy.reliefIncluded);
  return parts.join(' · ');
}

const reliefTool = initPhotoRelief(document.getElementById('relief-tool'), {
  language,
  onApply(relief) { updateDesign({style: 'signet', relief}); },
  onClear() { updateDesign({relief: null}); }
});

function renderChoices() {
  const width = design.width + ' ' + copy.unit;
  const summary = designSummary(design);
  document.getElementById('model-name').textContent = study ? study.name : copy[design.style];
  caption.textContent = designSummary(design, Boolean(study));
  document.getElementById('save-summary').textContent = study ? study.name + ' · ' + summary : summary;
  canvas.setAttribute('aria-label', copy.model + ' · ' + summary);
  widthValue.value = width;
  controls.elements.width.setAttribute('aria-valuetext', width);
  commission.href = designLink('/commission.html');
  commission.hidden = catalogOnly;
  syncLanguageLinks();
  if (designA) {
    document.getElementById('summary-b').textContent = summary;
    comparisonViewB?.set(design);
  }
}

function updateDesign(next) {
  const previousRelief = activeRelief(design);
  Object.assign(design, next);
  syncControls();
  if (previousRelief !== activeRelief(design)) reliefTool.setApplied(activeRelief(design));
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
  const {name, value} = event.target;
  if (['style', 'metal', 'profile', 'finish', 'stone', 'width'].includes(name)) {
    updateDesign({[name]: name === 'width' ? Number(value) : value});
  }
});
renderChoices();

startCompare.addEventListener('click', () => {
  const title = document.getElementById('compare-title');
  if (designA) {
    title.focus();
    return;
  }
  showPanel('design-editor');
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
  const privacyNote = [inscription.value && copy.sharePrivacy, activeRelief(design) && copy.reliefLinkNote].filter(Boolean).join(' ');
  try {
    await navigator.clipboard.writeText(url);
    if (attempt === shareAttempt) {
      shareFallback.hidden = true;
      briefStatus.textContent = [copy.shared, privacyNote].filter(Boolean).join(' ');
    }
  } catch {
    if (attempt !== shareAttempt) return;
    shareFallback.hidden = false;
    shareUrl.value = url;
    shareUrl.focus();
    shareUrl.select();
    briefStatus.textContent = [copy.manualShare, privacyNote].filter(Boolean).join(' ');
  }
});

document.getElementById('save-brief').addEventListener('click', () => {
  updateInscription();
  const link = new URL(designLink('/band-studio.html'), location.origin);
  const lines = [
    'Mirséa · ' + copy.brief,
    ...(study ? [study.name] : []),
    '',
    copy.style + ' — ' + copy[design.style],
    copy.metal + ' — ' + copy[design.metal],
    copy.finish + ' — ' + copy[design.finish],
    copy.profile + ' — ' + copy[design.profile],
    copy.width + ' — ' + design.width + ' ' + copy.unit,
    ...(design.style === 'solitaire' ? [copy.stone + ' — ' + copy[design.stone]] : []),
    ...(activeRelief(design) ? [copy.reliefIncluded, copy.reliefLinkNote] : []),
    ...(inscription.value ? ['', copy.inscriptionLabel, inscription.value] : []),
    '',
    copy.review,
    '',
    copy.reopen, link.href, ''
  ];
  const file = new Blob(['\uFEFF', lines.join('\n')], {type: 'text/plain;charset=utf-8'});
  downloadFile(file, 'Mirsea-' + language + '-' + design.width + 'mm.txt');
  briefStatus.textContent = copy.saved;
});

function downloadFile(file, name) {
  const url = URL.createObjectURL(file);
  const download = document.createElement('a');
  download.href = url;
  download.download = name;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

document.getElementById('export-model').addEventListener('click', () => {
  const model = new Blob([createRingSTL(design)], {type: 'model/stl'});
  downloadFile(model, 'Mirsea-' + design.style + '-' + design.width + 'mm.stl');
  briefStatus.textContent = copy.modelSaved;
});

const fileInput = document.getElementById('reference');
const remove = document.getElementById('clear-reference');
const refStatus = document.getElementById('ref-status');
const board = document.querySelector('.band-board');
preview.alt = copy.refAlt;
let displayedUrl;
let revision = 0;
const fitButton = document.getElementById('fit-reference');
const applyFit = document.getElementById('apply-reference-fit');
let suggestedShape;

function resetFit() {
  suggestedShape = null;
  fitButton.hidden = fitButton.disabled = !displayedUrl;
  applyFit.hidden = true;
}

function clearPhoto() {
  revision++;
  preview.removeAttribute('src');
  preview.hidden = remove.hidden = true;
  board.classList.remove('comparing');
  if (displayedUrl) URL.revokeObjectURL(displayedUrl);
  displayedUrl = null;
  fileInput.value = '';
  resetFit();
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const request = ++revision;
  resetFit();
  fitButton.disabled = true;
  let url;
  try {
    if (!file.size || file.size > 8 * 1024 * 1024) throw new Error('Invalid image');
    const header = reliefImageHeader(new Uint8Array(await file.arrayBuffer()));
    if (request !== revision) return;
    if (!header?.width || !header.height) throw new Error('Invalid image');
    if (header.width * header.height > 32_000_000) {
      refStatus.textContent = copy.refPixelsError;
      return;
    }
    url = URL.createObjectURL(file.slice(0, file.size, header.type));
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
    if (request === revision) {
      fileInput.value = '';
      resetFit();
    }
  }
});

fitButton.addEventListener('click', async () => {
  if (!displayedUrl) return;
  const version = revision;
  resetFit();
  fitButton.disabled = true;
  refStatus.textContent = copy.fitBusy;
  try {
    const [{fitRingPhoto}] = await Promise.all([import('./ring-photo-fit.js'), preview.decode()]);
    if (version !== revision) return;
    // Preserve the silhouette and transparency while bounding the work on a phone.
    const scale = Math.min(1, 192 / Math.max(preview.naturalWidth, preview.naturalHeight));
    const sample = document.createElement('canvas');
    sample.width = Math.max(1, Math.round(preview.naturalWidth * scale));
    sample.height = Math.max(1, Math.round(preview.naturalHeight * scale));
    const ctx = sample.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(preview, 0, 0, sample.width, sample.height);
    suggestedShape = fitRingPhoto(ctx.getImageData(0, 0, sample.width, sample.height));
    if (suggestedShape) {
      const labels = [copy[suggestedShape.style], suggestedShape.metal && copy[suggestedShape.metal]].filter(Boolean);
      refStatus.textContent = copy.fitFound + ' · ' + labels.join(' · ');
      applyFit.hidden = false;
    } else {
      refStatus.textContent = copy.fitUnavailable;
    }
  } catch {
    if (version === revision) refStatus.textContent = copy.fitUnavailable;
  } finally {
    if (version === revision) fitButton.disabled = false;
  }
});

applyFit.addEventListener('click', () => {
  if (!suggestedShape) return;
  updateDesign(suggestedShape);
  resetFit();
  refStatus.textContent = copy.fitApplied;
  // Let the shopper inspect the applied shape and the source photograph together.
  const stage = document.getElementById('ring-preview');
  stage.scrollIntoView({block: 'start'});
  stage.focus({preventScroll: true});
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
