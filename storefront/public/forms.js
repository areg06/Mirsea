import { hy, language } from './studio.js';

const pageUrl = new URL(location.href);
const armenian = {
  commissionTitle: 'Պատվիրեք ձեր զարդը', commissionLead: 'Մատանի, փորագրություն կամ միտք՝ թղթին հանձնված։ Պատմեք՝ ինչ զարդ եք պատկերացնում։',
  designStudy: 'Դիզայնի էսքիզ · Մոմ և մետաղ', afterTitle: 'Հարցումն ուղարկելուց հետո',
  afterCopy: 'Կստանաք հարցման ընթացքին հետևելու անձնական ծածկագիր։ Արհեստանոցը կուսումնասիրի ձեր գաղափարը և ձեր ընտրած եղանակով կկապվի ձեզ հետ՝ ձևն ու արժեքը քննարկելու համար։',
  projectTitle: 'Ձեր զարդը', descriptionLabel: 'Ի՞նչ զարդ կցանկանայիք պատվիրել։',
  descriptionHint: 'Սկսելու համար բավական է մի քանի բառով նկարագրել ձևը, մշակումը կամ առիթը։',
  pieceLabel: 'Զարդ կամ էսքիզ (ըստ ցանկության)', pieceExample: 'Օր.՝ ամուսնական մատանի',
  materialLabel: 'Նախընտրելի մետաղ (ըստ ցանկության)', undecided: 'Դեռ չեմ որոշել', gold: 'Ոսկի', silver: 'Արծաթ',
  referenceLabel: 'Լուսանկար կամ էսքիզ (ըստ ցանկության)', referenceHint: 'JPEG կամ PNG, առավելագույնը՝ 5 ՄիԲ։ Ընտրեք նկար, որը կարող եք տարածել։',
  remove: 'Հեռացնել նկարը', extraTitle: 'Չափ, փորագրություն, ժամկետ և բյուջե',
  sizeLabel: 'Չափը կամ չափի վերաբերյալ հարց', sizeExample: 'Օր.՝ օգնեք որոշել մատանու չափը',
  engravingLabel: 'Փորագրության տեքստը', targetLabel: 'Նախընտրելի ամսաթիվ', budgetLabel: 'Բյուջե և արժույթ', budgetExample: 'Օր.՝ 500 լարի',
  replyTitle: 'Կապի տվյալներ', nameLabel: 'Անուն (ըստ ցանկության)', channelLabel: 'Ինչպե՞ս կապվենք ձեզ հետ։', email: 'Էլ․ փոստ',
  submit: 'Ուղարկել հարցումը', receiptTitle: 'Հարցումն ընդունված է', reference: 'Հարցման համարը', trackingCode: 'Անձնական ծածկագիր',
  keepCode: 'Պահպանեք ծածկագիրը։ Այն ունեցող յուրաքանչյուր անձ կարող է տեսնել ձեր հարցման ընթացքը։',
  viewStatus: 'Հետևել ընթացքին', copy: 'Պատճենել ծածկագիրը',
  trackTitle: 'Հետևել հարցման ընթացքին', trackLead: 'Տեսեք՝ որ փուլում է ձեր պատվերը՝ առաջին հարցումից մինչև արհեստանոցի վերջին թարմացումը։',
  whereTitle: 'Որտե՞ղ գտնել ծածկագիրը։', whereCopy: 'Մուտքագրեք հարցումն ուղարկելուց հետո ստացած անձնական ծածկագիրը։ Այն տեղադրված է հաստատման էջում՝ հարցման համարի տակ։',
  lookupTitle: 'Արհեստանոցի թարմացումները', checkStatus: 'Ստուգել ընթացքը', history: 'Ընթացքի պատմություն', carrier: 'Հետևել առաքմանը',
};
const messages = {
  contactEmail: ['Email address', 'Էլ․ փոստի հասցե'], contactWhatsapp: ['WhatsApp phone number', 'WhatsApp-ի հեռախոսահամար'],
  contactTelegram: ['Telegram username or phone', 'Telegram-ի օգտանուն կամ հեռախոսահամար'],
  invalidPhone: ['Enter a phone number with 6–15 digits.', 'Մուտքագրեք 6–15 նիշից կազմված հեռախոսահամար։'],
  invalidTelegram: ['Enter your Telegram username or phone number.', 'Մուտքագրեք Telegram-ի ձեր օգտանունը կամ հեռախոսահամարը։'],
  invalidDescription: ['Describe your piece in a few words.', 'Մի քանի բառով նկարագրեք ձեր զարդը։'],
  invalidEmail: ['Enter a complete email address.', 'Մուտքագրեք էլ․ փոստի ամբողջական հասցեն։'],
  unreadableImage: ['Choose a readable JPEG or PNG of up to 32 megapixels.', 'Ընտրեք ընթեռնելի JPEG կամ PNG պատկեր՝ առավելագույնը 32 մեգափիքսել։'],
  fileSize: ['Choose an image up to 5 MiB.', 'Ընտրեք առավելագույնը 5 ՄիԲ ծավալով նկար։'],
  fileType: ['Choose a JPEG or PNG image.', 'Ընտրեք JPEG կամ PNG ձևաչափով նկար։'],
  sending: ['Sending inquiry…', 'Հարցումն ուղարկվում է…'], checking: ['Checking progress…', 'Ստուգվում է…'],
  offline: ['We couldn’t reach the workshop system. Check your connection and try again.', 'Չհաջողվեց կապվել համակարգին։ Ստուգեք կապը և կրկին փորձեք։'],
  badData: ['Check your details and the image format, then try again.', 'Ստուգեք տվյալներն ու նկարի ձևաչափը և կրկին փորձեք։'],
  busy: ['Too many attempts. Please try again later.', 'Փորձերի քանակը գերազանցված է։ Մի փոքր անց կրկին փորձեք։'],
  missing: ['We couldn’t find a request with that code. Check the private code on your receipt and try again.', 'Այս ծածկագրով հարցում չի գտնվել։ Ստուգեք ձեր ստացած անձնական ծածկագիրը և կրկին փորձեք։'],
  trackRetry: ['We couldn’t load your progress. Please try again.', 'Չհաջողվեց ցուցադրել հարցման ընթացքը։ Կրկին փորձեք։'],
  saveRetry: ['We couldn’t confirm receipt. Please retry with the same details.', 'Չհաջողվեց հաստատել հարցման ստացումը։ Կրկին փորձեք նույն տվյալներով։'],
  receiptNext: ['The workshop will review your brief and reply via', 'Արհեստանոցը կուսումնասիրի հարցումը և կպատասխանի այս միջոցով՝'],
  copied: ['Tracking code copied.', 'Ծածկագիրը պատճենված է։'], copyAlternative: ['Select and copy the private code above.', 'Ընտրեք և պատճենեք վերևի ծածկագիրը։'],
  updated: ['Updated', 'Թարմացվել է'], unknown: ['Workshop update', 'Արհեստանոցի թարմացում'],
  received: ['Inquiry received', 'Հարցումն ընդունված է'], quoted: ['Quote prepared', 'Գնառաջարկը պատրաստ է'],
  confirmed: ['Order confirmed', 'Պատվերը հաստատված է'], in_progress: ['In the workshop', 'Պատրաստման փուլում է'],
  ready: ['Ready', 'Պատրաստ է'], dispatched: ['Dispatched', 'Հանձնված է առաքման'], delivered: ['Delivered', 'Առաքված է'],
  collected: ['Collected', 'Վերցված է'], closed: ['Closed', 'Փակված է'],
};

const label = (key) => messages[key][language === 'hy' ? 1 : 0];
const find = (id) => document.getElementById(id);
for (const el of document.querySelectorAll('[data-t]')) {
  if (language === 'hy' && armenian[el.dataset.t]) el.textContent = armenian[el.dataset.t];
}
for (const el of document.querySelectorAll('[data-placeholder]')) {
  if (language === 'hy' && armenian[el.dataset.placeholder]) el.placeholder = armenian[el.dataset.placeholder];
}
document.title = document.querySelector('h1').textContent + ' · Mirséa';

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
  const url = new URL('/track.html', location.origin);
  if (lang === 'hy') url.searchParams.set('lang', 'hy');
  if (code) url.hash = new URLSearchParams({code}).toString();
  return url.href;
}

function switchTrackingLanguage(code) {
  const alternate = document.querySelector('#studio-header .switch-lang');
  if (alternate) alternate.href = trackingLink(code, hy ? 'en' : 'hy');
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
  const studyNames = {
    'soft-edge': hy ? 'Մեղմ եզր' : 'Soft Edge',
    'parallel-bands': hy ? 'Զուգահեռ մատանիներ' : 'Parallel Bands',
    'fold-pendant': hy ? 'Ծալք' : 'Fold Pendant',
  };
  const piece = find('piece');
  const requested = pageUrl.searchParams.get('piece');
  if (requested) piece.value = (Object.hasOwn(studyNames, requested) ? studyNames[requested] : requested).slice(0, piece.maxLength);
  for (const name of Object.values(studyNames)) {
    const option = document.createElement('option');
    option.value = name;
    find('pieces').append(option);
  }
  const material = (pageUrl.searchParams.get('material') || '').toLowerCase();
  if (material === 'gold' || material === 'silver') {
    form.elements.material.value = material === 'gold' ? 'Gold' : 'Silver';
  }
  function updateContact() {
    const isEmail = channel.value === 'email';
    const isPhone = channel.value === 'whatsapp';
    contact.type = isEmail ? 'email' : isPhone ? 'tel' : 'text';
    contact.autocomplete = isEmail ? 'email' : isPhone ? 'tel' : 'off';
    contact.placeholder = isEmail ? 'you@example.com' : isPhone ? '+995 …' : '@username';
    find('contact-label').textContent = label(isEmail ? 'contactEmail' : isPhone ? 'contactWhatsapp' : 'contactTelegram');
    contact.setCustomValidity('');
  }
  function validateContact() {
    contact.setCustomValidity('');
    const value = contact.value.trim();
    const phone = /^\+?[\d ()-]+$/.test(value) && /^\d{6,15}$/.test(value.replace(/\D/g, ''));
    if (value && channel.value === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) contact.setCustomValidity(label('invalidEmail'));
    if (value && channel.value === 'whatsapp' && !phone) contact.setCustomValidity(label('invalidPhone'));
    if (value && channel.value === 'telegram' && !phone && !/^@?[a-z][a-z0-9_]{4,31}$/i.test(value)) {
      contact.setCustomValidity(label('invalidTelegram'));
    }
  }
  function validateFile() {
    const file = fileInput.files[0];
    removeButton.hidden = !file;
    const message = file && file.size > 5 * 1024 * 1024 ? label('fileSize')
      : file && file.type && !['image/jpeg', 'image/png'].includes(file.type) ? label('fileType') : '';
    fileInput.setCustomValidity(message);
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
    const study = Object.entries(studyNames).find(([, name]) => name === piece.value.trim());
    if (study) data.set('piece', study[0]);
    const file = fileInput.files[0];
    if (!file) data.delete('reference');
    const submittedVia = channel.selectedOptions[0].textContent;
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
      find('receipt-next').textContent = label('receiptNext') + ' ' + submittedVia + (language === 'hy' ? '։' : '.');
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
  const dateFormat = new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'en-GB', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
  });
  const statusLabel = (status) => Object.hasOwn(messages, status) ? label(status) : label('unknown');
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
  code.addEventListener('input', () => {
    switchTrackingLanguage('');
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
    form.requestSubmit();
  }
}
