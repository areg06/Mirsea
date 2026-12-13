import { selectCopy } from './locales.js';

const gridSize = 65;
const maxSide = 5000;
const maxBytes = 8 * 1024 * 1024;
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

// Read dimensions before decoding so a highly compressed, oversized photo can be declined.
export function reliefImageHeader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((b, i) => bytes[i] === b) &&
      view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452) {
    return {type: 'image/png', width: view.getUint32(16), height: view.getUint32(20)};
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < bytes.length && bytes[offset] === 0xff) {
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return null;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 8) return null;
      return {type: 'image/jpeg', width: view.getUint16(offset + 5), height: view.getUint16(offset + 3)};
    }
    offset += length;
  }
  return null;
}

export function reliefCrop(width, height, zoom, horizontal, vertical) {
  const side = Math.min(width, height) / zoom;
  return {
    x: (width - side) * (1 + horizontal) / 2,
    y: (height - side) * (1 + vertical) / 2,
    side
  };
}

export function deriveRelief(rgba, invert = false) {
  const count = gridSize * gridSize;
  if (rgba.length !== count * 4) throw new RangeError('Expected a 65 × 65 RGBA image.');
  const levels = new Uint8Array(count);
  const histogram = new Uint16Array(256);
  for (let i = 0; i < count; i++) {
    const p = 4 * i;
    const alpha = rgba[p + 3] / 255;
    const luma = 0.2126 * rgba[p] + 0.7152 * rgba[p + 1] + 0.0722 * rgba[p + 2];
    const level = Math.round(255 + (luma - 255) * alpha);
    levels[i] = level;
    histogram[level]++;
  }
  const percentile = n => {
    let sum = 0;
    for (let level = 0; level < 255; level++) {
      sum += histogram[level];
      if (sum > n) return level;
    }
    return 255;
  };
  // Trim sampling noise. Keep thin, high-contrast pen marks that cover under 1% of the crop.
  let low = percentile(Math.floor(count * 0.01));
  let high = percentile(Math.floor(count * 0.99));
  if (high - low < 14) {
    low = percentile(Math.floor(count * 0.001));
    high = percentile(Math.floor(count * 0.999));
  }
  if (high - low < 14) return null;
  const heights = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const light = clamp((levels[i] - low) / (high - low), 0, 1);
    heights[i] = invert ? light : 1 - light;
  }
  return {size: gridSize, heights};
}

// Light the same grid sent to the model so ridges, recesses and broad plateaus read in the preview.
function paintRelief(canvas, relief) {
  const {size, heights} = relief;
  const ctx = canvas.getContext('2d');
  const output = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = heights[y * size + Math.min(x + 1, size - 1)] - heights[y * size + Math.max(x - 1, 0)];
      const dy = heights[Math.min(y + 1, size - 1) * size + x] - heights[Math.max(y - 1, 0) * size + x];
      const light = (0.78 + 2 * dx + 2.6 * dy) / Math.hypot(1, 3.5 * dx, 3.5 * dy);
      const shade = clamp(0.54 + 0.30 * light + 0.12 * heights[i], 0.27, 1);
      output.data.set([238 * shade, 225 * shade, 198 * shade, 255], i * 4);
    }
  }
  canvas.width = canvas.height = size;
  ctx.putImageData(output, 0, 0);
}

function reliefCopy(language) {
  const t = selectCopy.bind(null, language);
  return {
    noCanvas: t('Image relief is unavailable in this browser. You can still choose the ring details and download a brief.', 'Այս դիտարկիչում պատկերից ռելիեֆ ստեղծել հնարավոր չէ։ Կարող եք ընտրել մատանու մանրամասներն ու ներբեռնել էսքիզը։', 'ამ ბრაუზერში გამოსახულებიდან რელიეფის შექმნა შეუძლებელია. ბეჭდის დეტალების შერჩევა და ესკიზის ჩამოტვირთვა კვლავ შეგიძლიათ.', 'В этом браузере недоступно создание рельефа по изображению. Вы можете выбрать параметры кольца и скачать эскиз.'),
    title: t('Create a relief from an image', 'Պատկերից ռելիեֆ ստեղծել', 'რელიეფის შექმნა გამოსახულებიდან', 'Создать рельеф по изображению'),
    help: t('Draw a bold motif on plain paper and photograph it straight on in even light. Dark marks will rise above the signet face.',
      'Միագույն թղթի վրա հստակ գծերով նախշ նկարեք։ Լուսանկարեք ուղիղ վերևից՝ հավասար լուսավորությամբ։ Մուգ գծերը կբարձրանան մատանու հարթակի մակերեսից։',
      'ერთფეროვან ქაღალდზე მკაფიო ხაზებით დახატეთ ორნამენტი. გადაიღეთ ზუსტად ზემოდან, თანაბარ განათებაში. მუქი ხაზები ბეჭდის ზედაპირზე ამოიწევა.',
      'Нарисуйте мотив чёткими линиями на однотонной бумаге. Снимите его строго сверху при ровном свете. Тёмные линии станут выпуклыми на площадке перстня.'),
    privacy: t('The image stays on this device. JPEG or PNG, up to 8 MB.', 'Պատկերը մնում է այս սարքում։ JPEG կամ PNG՝ մինչև 8 ՄԲ։',
      'გამოსახულება ამ მოწყობილობაზე რჩება. JPEG ან PNG, მაქსიმუმ 8 მბ.', 'Изображение остаётся на этом устройстве. JPEG или PNG до 8 МБ.'),
    choose: t('Choose a photo or sketch', 'Ընտրել լուսանկար կամ էսքիզ', 'აირჩიეთ ფოტო ან ესკიზი', 'Выбрать фото или эскиз'),
    sample: t('Try a sample motif', 'Փորձել նմուշը', 'სანიმუშო ორნამენტის მოსინჯვა', 'Попробовать образец'),
    reference: t('Use the reference photo panel for pictures of a whole ring.', 'Ամբողջական մատանու լուսանկարը տեղադրեք նմուշի լուսանկարների բաժնում։',
      'მთლიანი ბეჭდის სურათისთვის გამოიყენეთ სანიმუშო ფოტოს განყოფილება.', 'Фото кольца целиком можно добавить в раздел с фотографией для ориентира.'),
    replace: t('Choose another image', 'Ընտրել այլ պատկեր', 'სხვა გამოსახულების არჩევა', 'Выбрать другое изображение'),
    source: t('Cropped image', 'Կտրված պատկեր', 'შერჩეული ფრაგმენტი', 'Выбранный фрагмент'),
    relief: t('Relief preview', 'Ռելիեֆի նախադիտում', 'რელიეფის წინასწარი ხედი', 'Предпросмотр рельефа'),
    zoom: t('Crop zoom', 'Հատվածի խոշորացում', 'ფრაგმენტის გადიდება', 'Масштаб фрагмента'),
    horizontal: t('Horizontal position', 'Հորիզոնական դիրք', 'ჰორიზონტალური მდებარეობა', 'По горизонтали'),
    vertical: t('Vertical position', 'Ուղղահայաց դիրք', 'ვერტიკალური მდებარეობა', 'По вертикали'),
    invert: t('Raise light areas instead', 'Բարձրացնել բաց գույնի հատվածները', 'ღია უბნების ამოწევა', 'Сделать выпуклыми светлые участки'),
    apply: t('Apply to signet', 'Կիրառել մատանու վրա', 'ბეჭედზე დატანა', 'Нанести на перстень'),
    cancel: t('Cancel changes', 'Չեղարկել փոփոխությունները', 'ცვლილებების გაუქმება', 'Отменить изменения'),
    clear: t('Remove applied relief', 'Հեռացնել կիրառված ռելիեֆը', 'დატანილი რელიეფის მოცილება', 'Убрать нанесённый рельеф'),
    applied: t('Applied to the signet', 'Ռելիեֆը կիրառված է մատանու վրա', 'რელიეფი ბეჭედზე დატანილია', 'Рельеф нанесён на перстень'),
    viewRing: t('View my ring', 'Դիտել իմ մատանին', 'ჩემი ბეჭდის ნახვა', 'Посмотреть моё кольцо'),
    checking: t('Preparing image…', 'Պատկերը մշակվում է…', 'გამოსახულება მუშავდება…', 'Обработка изображения…'),
    ready: t('Adjust the crop, then apply the relief.', 'Ընտրեք պատկերի հատվածը, ապա կիրառեք ռելիեֆը։', 'შეარჩიეთ ფრაგმენტი და დაიტანეთ რელიეფი.', 'Выберите фрагмент и нанесите рельеф.'),
    canceled: t('Changes canceled.', 'Փոփոխությունները չեղարկված են։', 'ცვლილებები გაუქმებულია.', 'Изменения отменены.'),
    removed: t('Relief removed.', 'Ռելիեֆը հեռացված է։', 'რელიეფი მოცილებულია.', 'Рельеф убран.'),
    unsupported: t('Choose a JPEG or PNG image.', 'Ընտրեք JPEG կամ PNG պատկեր։', 'აირჩიეთ JPEG ან PNG გამოსახულება.', 'Выберите изображение JPEG или PNG.'),
    unreadable: t('This image could not be opened. Export it as JPEG or PNG and try again.',
      'Չհաջողվեց բացել պատկերը։ Պահպանեք այն JPEG կամ PNG ձևաչափով և փորձեք կրկին։', 'გამოსახულება ვერ გაიხსნა. შეინახეთ JPEG ან PNG ფორმატში და სცადეთ ხელახლა.',
      'Не удалось открыть изображение. Сохраните его в формате JPEG или PNG и попробуйте снова.'),
    largeFile: t('The file is larger than 8 MB. Choose a smaller copy.', 'Ֆայլը գերազանցում է 8 ՄԲ-ը։ Ընտրեք ավելի փոքր պատճեն։', 'ფაილი 8 მბ-ზე დიდია. აირჩიეთ უფრო მცირე ზომის ასლი.', 'Файл больше 8 МБ. Выберите копию меньшего размера.'),
    largeImage: t('Resize the image to 5,000 pixels or less on its longest side.', 'Փոքրացրեք պատկերը, որպեսզի երկար կողմը չգերազանցի 5000 պիքսելը։', 'შეამცირეთ გამოსახულება ისე, რომ გრძელი გვერდი 5000 პიქსელს არ აღემატებოდეს.', 'Уменьшите длинную сторону изображения до 5000 пикселей.'),
    small: t('Choose an image at least 65 pixels wide and 65 pixels high.', 'Ընտրեք առնվազն 65 պիքսել լայնությամբ և բարձրությամբ պատկեր։', 'აირჩიეთ გამოსახულება, რომლის ორივე გვერდი მინიმუმ 65 პიქსელია.', 'Выберите изображение размером не менее 65 × 65 пикселей.'),
    flat: t('This crop has too little contrast. Include a distinct line or choose a clearer image.',
      'Այս հատվածում հակադրությունը թույլ է։ Ընտրեք հստակ գիծ պարունակող հատված կամ ավելի պարզ պատկեր։', 'ამ ფრაგმენტს კონტრასტი აკლია. შეარჩიეთ მონაკვეთი მკაფიო ხაზით ან სხვა გამოსახულება.',
      'В этом фрагменте мало контраста. Включите в кадр чёткую линию или выберите другое изображение.')
  };
}

export function initPhotoRelief(container, {language, onApply, onClear}) {
  const copy = reliefCopy(language);
  const formatter = new Intl.NumberFormat(language, {style: 'percent', maximumFractionDigits: 0});
  const percent = value => formatter.format(value / 100);
  const slider = (control, label, min, max, initial) => `<label class="relief-slider">
    <span>${label}</span><span class="relief-percent" aria-hidden="true">${percent(initial)}</span>
    <input type="range" data-range="${control}" min="${min}" max="${max}" value="${initial}" aria-valuetext="${percent(initial)}"></label>`;
  container.innerHTML = `<details class="photo-relief"><summary>${copy.title}</summary>
    <div class="relief-workspace"><p>${copy.help} ${copy.reference}</p><p class="relief-file-note">${copy.privacy}</p>
      <div class="relief-applied" data-applied hidden><canvas width="65" height="65" aria-hidden="true"></canvas>
        <strong>${copy.applied}</strong><div class="relief-applied-actions"><a href="#ring-preview">${copy.viewRing}</a>
        <button type="button" data-clear>${copy.clear}</button></div></div>
      <div class="relief-source-actions"><label class="relief-picker"><input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png"><span>${copy.choose}</span></label>
        <button type="button" data-sample>${copy.sample}</button></div>
      <div data-draft hidden><div class="relief-proofs">
        <figure><div class="relief-frame"><canvas data-source width="260" height="260" role="img" aria-label="${copy.source}"></canvas></div><figcaption>${copy.source}</figcaption></figure>
        <figure><div class="relief-frame"><canvas data-proof width="65" height="65" role="img" aria-label="${copy.relief}"></canvas></div><figcaption>${copy.relief}</figcaption></figure></div>
        ${slider('zoom', copy.zoom, 100, 300, 100)}${slider('x', copy.horizontal, -100, 100, 0)}${slider('y', copy.vertical, -100, 100, 0)}
        <label class="relief-invert"><input type="checkbox" data-invert><span>${copy.invert}</span></label></div>
      <div class="relief-actions" hidden><button type="button" data-apply disabled>${copy.apply}</button><button type="button" data-cancel>${copy.cancel}</button></div>
      <p class="relief-status" role="status" aria-live="polite" aria-atomic="true"></p></div></details>`;
  const find = selector => container.querySelector(selector);
  const openTarget = () => {
    if (container.id && location.hash === '#' + container.id) find('details').open = true;
  };
  openTarget();
  window.addEventListener('hashchange', openTarget);
  const file = find('[type=file]');
  const choose = find('.relief-picker span');
  const status = find('.relief-status');
  const draft = find('[data-draft]');
  const applied = find('[data-applied]');
  const source = find('[data-source]');
  const proof = find('[data-proof]');
  const zoom = find('[data-range=zoom]');
  const horizontal = find('[data-range=x]');
  const vertical = find('[data-range=y]');
  const invert = find('[data-invert]');
  const actions = find('.relief-actions');
  const apply = find('[data-apply]');
  const sample = document.createElement('canvas');
  sample.width = sample.height = gridSize;
  const sampleCtx = sample.getContext('2d', {willReadFrequently: true});
  if (!sampleCtx) {
    file.disabled = find('[data-sample]').disabled = true;
    status.textContent = copy.noCanvas;
    return {setApplied() {}};
  }
  let photo = null;
  let result = null;
  let revision = 0;
  function announce(message) {
    if (status.textContent !== message) status.textContent = message;
  }
  function discard() {
    revision++;
    photo = result = null;
    source.getContext('2d').clearRect(0, 0, source.width, source.height);
    proof.getContext('2d').clearRect(0, 0, proof.width, proof.height);
    sampleCtx.clearRect(0, 0, gridSize, gridSize);
    file.value = '';
    draft.hidden = actions.hidden = true;
    apply.disabled = true;
    choose.textContent = applied.hidden ? copy.choose : copy.replace;
  }
  function setApplied(map) {
    discard();
    applied.hidden = !map;
    const thumb = applied.querySelector('canvas');
    if (map) paintRelief(thumb, map);
    else thumb.getContext('2d').clearRect(0, 0, thumb.width, thumb.height);
    choose.textContent = map ? copy.replace : copy.choose;
    announce('');
  }
  function update() {
    if (!photo) return;
    const width = photo.naturalWidth || photo.width;
    const height = photo.naturalHeight || photo.height;
    const {x, y, side} = reliefCrop(width, height, zoom.valueAsNumber / 100, horizontal.valueAsNumber / 100, vertical.valueAsNumber / 100);
    horizontal.disabled = width - side < 1;
    vertical.disabled = height - side < 1;
    for (const input of [zoom, horizontal, vertical]) {
      input.parentElement.querySelector('.relief-percent').textContent = percent(input.valueAsNumber);
      input.setAttribute('aria-valuetext', percent(input.valueAsNumber));
    }
    const ctx = source.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, source.width, source.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, x, y, side, side, 0, 0, source.width, source.height);
    sampleCtx.imageSmoothingQuality = 'high';
    sampleCtx.drawImage(source, 0, 0, gridSize, gridSize);
    result = deriveRelief(sampleCtx.getImageData(0, 0, gridSize, gridSize).data, invert.checked);
    proof.hidden = !result;
    if (result) paintRelief(proof, result);
    apply.disabled = !result;
    announce(result ? copy.ready : copy.flat);
  }
  function frameImage(image) {
    photo = image;
    const shortSide = Math.min(photo.naturalWidth || photo.width, photo.naturalHeight || photo.height);
    zoom.max = String(Math.min(300, Math.floor(shortSide * 100 / gridSize)));
    zoom.disabled = Number(zoom.max) <= 100;
    zoom.value = '100';
    horizontal.value = vertical.value = '0';
    invert.checked = false;
    draft.hidden = actions.hidden = false;
    choose.textContent = copy.replace;
    update();
  }
  draft.addEventListener('input', update);
  find('[data-sample]').addEventListener('click', () => {
    discard();
    const drawing = document.createElement('canvas');
    drawing.width = drawing.height = 320;
    const ctx = drawing.getContext('2d');
    ctx.fillStyle = '#faf7ed';
    ctx.fillRect(0, 0, drawing.width, drawing.height);
    ctx.strokeStyle = '#21313c';
    ctx.lineWidth = 20;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(68, 235);
    ctx.lineTo(89, 85);
    ctx.lineTo(160, 183);
    ctx.lineTo(231, 85);
    ctx.lineTo(252, 235);
    ctx.stroke();
    frameImage(drawing);
  });
  file.addEventListener('change', async () => {
    const imageFile = file.files[0];
    if (!imageFile) return;
    discard();
    const version = revision;
    if (imageFile.size > maxBytes) { announce(copy.largeFile); return; }
    actions.hidden = false;
    announce(copy.checking);
    let url;
    try {
      const header = reliefImageHeader(new Uint8Array(await imageFile.arrayBuffer()));
      if (version !== revision) return;
      if (!header) { actions.hidden = true; announce(copy.unsupported); return; }
      if (Math.min(header.width, header.height) < gridSize) { actions.hidden = true; announce(copy.small); return; }
      if (Math.max(header.width, header.height) > maxSide) { actions.hidden = true; announce(copy.largeImage); return; }
      url = URL.createObjectURL(imageFile.slice(0, imageFile.size, header.type));
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode();
      if (version !== revision) return;
      frameImage(decoded);
    } catch {
      if (version === revision) { discard(); announce(copy.unreadable); }
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  });
  apply.addEventListener('click', () => {
    if (!result) return;
    const map = result;
    setApplied(map);
    onApply(map);
    announce(copy.applied);
    file.focus();
  });
  find('[data-cancel]').addEventListener('click', () => {
    discard();
    announce(copy.canceled);
    file.focus();
  });
  find('[data-clear]').addEventListener('click', () => {
    setApplied(null);
    onClear();
    announce(copy.removed);
    file.focus();
  });
  return {setApplied};
}
