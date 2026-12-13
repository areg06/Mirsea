import { formCopy } from './form-copy.js';
import { bandCopy } from './band-copy.js';
import { bandParameters, readBandDesign } from './band-design.js';
import { assetUrl, language, localLink } from './studio.js';
import { getStudies } from './studies.js';

const pageUrl = new URL(location.href);
const copy = formCopy[language];
const label = key => copy[key];
const find = id => document.getElementById(id);
for (const el of document.querySelectorAll('[data-t]')) el.textContent = label(el.dataset.t);
for (const el of document.querySelectorAll('[data-placeholder]')) el.placeholder = label(el.dataset.placeholder);
for (const el of document.querySelectorAll('[data-band-copy]')) el.textContent = bandCopy[language][el.dataset.bandCopy];
document.title = document.querySelector('h1').textContent + ' · Mirséa';
const descriptionMeta = document.querySelector('meta[name="description"]');
if (descriptionMeta) descriptionMeta.content = label(find('commission-form') ? 'commissionMeta' : 'trackMeta');

function showError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function setBusy(form, button, busy, caption) {
  form.setAttribute('aria-busy', String(busy));
  button.disabled = busy;
  button.textContent = caption;
}

function trackingLink(code, lang) {
  const url = new URL(localLink('/track.html', lang), location.origin);
  if (/^[A-Za-z0-9_-]{43}$/.test(code)) url.hash = new URLSearchParams({code}).toString();
  return url.href;
}

function switchTrackingLanguage(code) {
  for (const link of document.querySelectorAll('#studio-header .language-option[hreflang]')) {
    link.href = trackingLink(code, link.hreflang);
  }
}

if (find('commission-form')) setupCommission();
if (find('track-form')) setupTracking();

function setupCommission() {
  const form = find('commission-form');
  const button = find('send-inquiry');
  const sendText = button.textContent;
  const contact = find('contact');
  const channel = find('reply-channel');
  const description = find('description');
  const fileInput = find('reference');
  const removeButton = find('remove-file');
  const error = find('commission-error');
  let previousBody = [];
  let idempotencyKey = '';
  const studies = getStudies(language);
  const studyNames = Object.fromEntries(studies.map(study => [study.id, study.name]));
  const piece = find('piece');
  const params = pageUrl.searchParams;
  const requested = params.getAll('piece').length === 1 ? params.get('piece') : '';
  const selectedStudy = studies.find(item => item.id === requested);
  if (selectedStudy) {
    piece.value = selectedStudy.name;
    const photo = find('commission-study-image');
    photo.src = assetUrl('assets/' + selectedStudy.id + '.webp');
    photo.alt = selectedStudy.alt;
    find('commission-study-caption').textContent = selectedStudy.name + ' · ' + selectedStudy.spec;
  }
  for (const name of Object.values(studyNames)) {
    const option = document.createElement('option');
    option.value = name;
    find('pieces').append(option);
  }
  const design = readBandDesign(params);
  if (design) {
    const fields = find('band-fields');
    fields.hidden = false;
    fields.disabled = false;
    form.elements.bandProfile.value = design.profile;
    form.elements.bandWidth.value = String(design.width);
    const {bandStyle, bandFinish, bandStone} = form.elements;
    bandStyle.value = design.style || '';
    bandFinish.value = design.finish || '';
    bandStone.value = design.stone || '';
    function updateStone() {
      const available = bandStyle.value === 'solitaire';
      find('band-stone-field').hidden = !available;
      bandStone.disabled = !available;
      if (!available) bandStone.value = '';
    }
    bandStyle.addEventListener('change', updateStone);
    updateStone();
    find('design-photo-hint').hidden = false;
  }
  const material = params.getAll('material').length === 1 ? params.get('material').toLowerCase() : '';
  if (material === 'gold' || material === 'silver') {
    form.elements.material.value = material === 'gold' ? 'Gold' : 'Silver';
  }
  function updateContact() {
    const isEmail = channel.value === 'email';
    const isPhone = channel.value === 'whatsapp';
    contact.type = isEmail ? 'email' : isPhone ? 'tel' : 'text';
    contact.autocomplete = isEmail ? 'email' : isPhone ? 'tel' : 'off';
    contact.placeholder = label(isEmail ? 'emailExample' : isPhone ? 'phoneExample' : 'telegramExample');
    find('contact-label').textContent = label(isEmail ? 'contactEmail' : isPhone ? 'contactWhatsapp' : 'contactTelegram');
    contact.setCustomValidity('');
  }
  function validateContact() {
    contact.setCustomValidity('');
    const value = contact.value.trim();
    const phone = /^\+?[\d ()-]+$/.test(value) && /^\d{6,15}$/.test(value.replace(/\D/g, ''));
    if (value && channel.value === 'email' && (contact.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) contact.setCustomValidity(label('invalidEmail'));
    if (value && channel.value === 'whatsapp' && !phone) contact.setCustomValidity(label('invalidPhone'));
    if (value && channel.value === 'telegram' && !phone && !/^@?[a-z][a-z0-9_]{4,31}$/i.test(value)) {
      contact.setCustomValidity(label('invalidTelegram'));
    }
  }
  function validateFile() {
    const file = fileInput.files[0];
    removeButton.hidden = !file;
    find('selected-name').textContent = file?.name || '';
    const message = file && file.size > 5 * 1024 * 1024 ? label('fileSize')
      : file && file.type && !['image/jpeg', 'image/png'].includes(file.type) ? label('fileType') : '';
    fileInput.setCustomValidity(message);
  }
  description.addEventListener('invalid', () => {
    if (description.validity.valueMissing) description.setCustomValidity(label('invalidDescription'));
  });
  contact.addEventListener('invalid', () => {
    if (!contact.value.trim()) contact.setCustomValidity(label('requiredContact'));
    else validateContact();
  });
  for (const control of form.querySelectorAll('[maxlength], input[type="date"]')) {
    control.addEventListener('invalid', () => {
      if (control.validity.tooLong) control.setCustomValidity(label('invalidLength').replace('{limit}', control.maxLength));
      if (control.validity.badInput && control.type === 'date') control.setCustomValidity(label('invalidDate'));
    });
    if (control !== contact && control !== description) {
      control.addEventListener('input', () => control.setCustomValidity(''));
    }
  }
  channel.addEventListener('change', updateContact);
  contact.addEventListener('input', validateContact);
  description.addEventListener('input', () => description.setCustomValidity(''));
  fileInput.addEventListener('change', () => { validateFile(); fileInput.reportValidity(); });
  removeButton.addEventListener('click', () => {
    fileInput.value = '';
    validateFile();
    fileInput.focus();
  });
  updateContact();
  const draftFields = Array.from(form.elements).filter(field => field.name && field !== fileInput);
  const initialValues = draftFields.map(field => field.value);
  const navigation = design ? bandParameters(design, requested) : new URLSearchParams();
  if (!design) {
    if (Object.hasOwn(studyNames, requested)) navigation.set('piece', requested);
    if (material === 'gold' || material === 'silver') navigation.set('material', material);
  }
  for (const link of document.querySelectorAll('#studio-header .language-option[hreflang]')) {
    link.href = localLink('/commission.html' + (navigation.size ? '?' + navigation : ''), link.hreflang);
    link.addEventListener('click', event => {
      if (form.hidden || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (link.hreflang === language) { event.preventDefault(); return; }
      const edited = fileInput.files.length > 0 || draftFields.some((field, index) => field.value !== initialValues[index]);
      if (edited && !window.confirm(label('discardDraft'))) event.preventDefault();
    });
  }
  button.disabled = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    validateFile();
    validateContact();
    description.setCustomValidity(description.value.trim() ? '' : label('invalidDescription'));
    if (!form.reportValidity()) return;
    showError(error, '');
    const data = new FormData(form);
    for (const key of ['bandStyle', 'bandFinish', 'bandStone']) {
      if (!data.get(key)) data.delete(key);
    }
    data.set('language', language);
    const study = Object.entries(studyNames).find(([, name]) => name === piece.value.trim());
    if (study) data.set('piece', study[0]);
    const file = fileInput.files[0];
    if (!file) data.delete('reference');
    const submittedVia = label({email: 'viaEmail', whatsapp: 'viaWhatsapp', telegram: 'viaTelegram'}[channel.value]);
    const values = Array.from(data, ([key, value]) => key === 'reference' ? file : value);
    if (!idempotencyKey || values.length !== previousBody.length || values.some((value, index) => value !== previousBody[index])) {
      idempotencyKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      previousBody = values;
    }
    setBusy(form, button, true, label('sending'));
    try {
      const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: data });
      if (!response.ok) {
        const issue = response.status === 429 ? 'busy' : response.status === 413 ? 'fileSize'
          : response.status === 415 ? 'fileType' : response.status === 422 ? 'unreadableImage' : response.status === 400 ? 'badData' : 'saveRetry';
        showError(error, label(issue));
        return;
      }
      const result = await response.json();
      if (!result.reference || !result.trackingCode) {
        showError(error, label('saveRetry'));
        return;
      }
      find('receipt-ref').textContent = result.reference;
      find('receipt-code').textContent = result.trackingCode;
      find('receipt-next').textContent = label('receiptNext').replace('{channel}', submittedVia);
      find('open-tracking').href = trackingLink(result.trackingCode, language);
      switchTrackingLanguage(result.trackingCode);
      form.hidden = true;
      find('receipt').hidden = false;
      find('receipt-title').focus();
    } catch {
      showError(error, label('offline'));
    } finally {
      setBusy(form, button, false, sendText);
    }
  });
  find('copy-code').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(find('receipt-code').textContent);
      find('copy-feedback').textContent = label('copied');
    } catch {
      find('receipt-code').focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(find('receipt-code'));
      selection.removeAllRanges();
      selection.addRange(range);
      find('copy-feedback').textContent = label('copyAlternative');
    }
  });
}

function setupTracking() {
  const form = find('track-form');
  const code = find('tracking-code');
  const button = find('track-submit');
  const checkText = button.textContent;
  const result = find('track-result');
  const error = find('track-error');
  const dateFormat = new Intl.DateTimeFormat({en: 'en-GB', hy: 'hy-AM', ka: 'ka-GE', ru: 'ru-RU'}[language], {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
  });
  const knownStatuses = ['received', 'quoted', 'confirmed', 'in_progress', 'ready', 'dispatched', 'delivered', 'collected', 'closed'];
  const statusLabel = status => label(knownStatuses.includes(status) ? status : 'unknown');
  const displayDate = (value) => value && !Number.isNaN(Date.parse(value)) ? dateFormat.format(new Date(value)) : '';
  function render(data) {
    find('track-reference').textContent = data.reference;
    find('track-result-title').textContent = statusLabel(data.status);
    const updated = displayDate(data.updatedAt);
    find('updated-at').textContent = updated ? label('updated') + ' · ' + updated : '';
    const list = find('tracking-history');
    list.replaceChildren();
    for (const entry of data.history) {
      const row = document.createElement('li');
      const status = document.createElement('span');
      status.textContent = statusLabel(entry.status);
      const time = document.createElement('time');
      time.dateTime = entry.at;
      time.textContent = displayDate(entry.at);
      row.append(status, time);
      list.append(row);
    }
    const carrier = find('carrier-link');
    carrier.hidden = true;
    carrier.removeAttribute('href');
    if (data.carrierUrl && ['dispatched', 'delivered'].includes(data.status)) {
      try {
        const url = new URL(data.carrierUrl);
        if (['https:', 'http:'].includes(url.protocol)) {
          carrier.href = url.href;
          carrier.hidden = false;
        }
      } catch { /* A carrier link is optional. */ }
    }
    switchTrackingLanguage(code.value.trim());
    result.hidden = false;
    find('track-result-title').focus();
  }
  code.addEventListener('invalid', () => {
    if (code.validity.valueMissing) code.setCustomValidity(label('requiredCode'));
  });
  code.addEventListener('input', () => {
    code.setCustomValidity('');
    switchTrackingLanguage(code.value.trim());
    result.hidden = true;
    showError(error, '');
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const submittedCode = code.value.trim();
    code.value = submittedCode;
    if (!form.reportValidity()) return;
    showError(error, '');
    result.hidden = true;
    setBusy(form, button, true, label('checking'));
    try {
      const response = await fetch('/api/track', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({code: submittedCode}), cache: 'no-store'
      });
      if (code.value.trim() !== submittedCode) return;
      if (!response.ok) {
        showError(error, label(response.status === 429 ? 'busy' : [400,404].includes(response.status) ? 'missing' : 'trackRetry'));
        return;
      }
      const data = await response.json();
      if (code.value.trim() !== submittedCode) return;
      if (data.reference && data.status && Array.isArray(data.history)) render(data);
      else showError(error, label('trackRetry'));
    } catch {
      if (code.value.trim() === submittedCode) showError(error, label('offline'));
    } finally {
      setBusy(form, button, false, checkText);
    }
  });
  button.disabled = false;
  const privateCode = new URLSearchParams(location.hash.slice(1)).get('code');
  if (privateCode) {
    history.replaceState(null, '', location.pathname + location.search);
    code.value = privateCode;
    switchTrackingLanguage(privateCode);
    form.requestSubmit();
  }
}
