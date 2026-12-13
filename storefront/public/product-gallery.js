import { observeProductImages, retryProductImage, setProductImageSource } from './product-image.js';

// All photographs and their captions are already in the document. Enhancement
// adds one-at-a-time viewing and an inspector without fetching product data.
const gallery = document.querySelector('[data-product-gallery]');
if (gallery) enhanceGallery(gallery);

// Keep the ordinary catalog destination for bookmarks and new tabs. If the
// visitor actually came from this language's catalog, return to its saved
// history entry, including the view they filtered and their scroll position.
const back = document.querySelector('.product-back');
if (back && window.navigation?.currentEntry) {
  const previous = navigation.entries().find(entry => entry.index === navigation.currentEntry.index - 1);
  const base = document.documentElement.dataset.pagesBase || '/';
  if (previous?.url) {
    const url = new URL(previous.url);
    const path = url.pathname.slice(base.length);
    const native = /^(?:catalog\/([a-z]{2})|catalog\/pages\/([a-z]{2})\/\d+|catalog\/browse-([a-z]{2}))\.html$/.exec(path);
    const locale = path === 'catalog.html' ? (url.searchParams.get('lang') || 'en') : native?.slice(1).find(Boolean);
    if (url.origin === location.origin && url.pathname.startsWith(base) && locale === document.documentElement.lang) {
      back.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        history.back();
      });
    }
  }
}

function enhanceGallery(root) {
  const figures = [...root.querySelectorAll('[data-view]')];
  const plates = figures.map(figure => figure.querySelector('[data-product-image]'));
  const photoUrls = plates.map(plate => plate.querySelector('img').src);
  const thumbs = [...root.querySelectorAll('[data-thumb]')];
  const dialog = root.querySelector('dialog');
  const open = root.querySelector('[data-enlarge]');
  const large = dialog.querySelector('[data-large]');
  const largeFrame = large.closest('[data-product-image]');
  const viewport = dialog.querySelector('.product-viewport');
  const zoom = dialog.querySelector('.product-zoom');
  const status = root.querySelector('[data-position]');
  const dialogStatus = dialog.querySelector('[data-dialog-position]');
  const dialogAnnouncement = dialog.querySelector('[data-dialog-announcement]');
  const photoNames = figures.map(figure => figure.querySelector('figcaption').textContent);
  let current = 0;

  function imageStatus(frame) {
    if (frame.dataset.imageState === 'loading') return ' · ' + root.dataset.loadingLabel;
    if (frame.dataset.imageState === 'error') return ' · ' + root.dataset.unavailableLabel;
    return '';
  }
  function updateStatus() {
    status.textContent = photoNames[current] + imageStatus(plates[current]);
    if (!dialog.open) return;
    dialogStatus.textContent = photoNames[current];
    dialogAnnouncement.textContent = imageStatus(largeFrame);
    zoom.disabled = largeFrame.dataset.imageState !== 'ready';
    if (zoom.disabled && viewport.classList.contains('product-zoomed')) setZoom(false);
  }
  root.addEventListener('product-image-state', event => {
    const frame = event.target;
    const index = thumbs.indexOf(frame);
    if (index !== -1) {
      const hint = frame.dataset.imageState === 'error' ? imageStatus(frame) + ' · ' + root.dataset.retryLabel : '';
      frame.setAttribute('aria-label', photoNames[index] + hint);
    }
    if (frame === plates[current] || frame === largeFrame) updateStatus();
  });
  observeProductImages(root);

  function setZoom(enabled) {
    zoom.setAttribute('aria-pressed', String(enabled));
    viewport.classList.toggle('product-zoomed', enabled);
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
  }
  function updateDialog() {
    const original = figures[current].querySelector('img');
    large.alt = original.alt;
    // Keep the canonical source when a previous inline retry added a cache key.
    setProductImageSource(largeFrame, photoUrls[current]);
    updateStatus();
    setZoom(false);
  }
  function retryPhoto(index) {
    const frames = [plates[index], thumbs[index]];
    if (dialog.open && current === index) frames.push(largeFrame);
    for (const frame of frames) {
      if (frame?.dataset.imageState === 'error') retryProductImage(frame);
    }
  }
  for (const button of root.querySelectorAll('[data-retry-photo]')) {
    button.addEventListener('click', () => {
      const frame = button.closest('[data-product-image]');
      // The retry button disappears during the request. Keep keyboard focus
      // on the same photograph, including inside the open inspector.
      (frame === largeFrame ? viewport : frame).focus({preventScroll: true});
      retryPhoto(frame === largeFrame ? current : plates.indexOf(frame));
    });
  }
  function choose(index, storeSelection = false) {
    current = (index + figures.length) % figures.length;
    figures.forEach((figure, i) => { figure.hidden = i !== current; });
    thumbs.forEach((thumb, i) => {
      if (i === current) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    if (dialog.open) updateDialog();
    else updateStatus();
    if (storeSelection) {
      const hash = '#' + figures[current].id;
      history.replaceState(history.state, '', hash);
      for (const link of document.querySelectorAll('a.language-option')) link.hash = hash;
    }
  }
  const fromFragment = () => {
    const index = figures.findIndex(figure => '#' + figure.id === location.hash);
    choose(index < 0 ? 0 : index);
  };
  fromFragment();
  window.addEventListener('hashchange', fromFragment);
  thumbs.forEach((thumb, index) => thumb.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    choose(index, true);
    retryPhoto(index);
  }));
  for (const button of root.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => choose(current + Number(button.dataset.step), true));
  }
  root.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || figures.length < 2) return;
    if (event.target === viewport && viewport.classList.contains('product-zoomed')) return;
    const index = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: figures.length - 1 }[event.key];
    if (index !== undefined) {
      event.preventDefault();
      choose(index, true);
      if (event.target.matches('[data-thumb]')) thumbs[current].focus();
    }
  });
  open.hidden = typeof dialog.showModal !== 'function';
  open.addEventListener('click', () => {
    dialog.showModal();
    updateDialog();
  });
  zoom.addEventListener('click', () => {
    const enlarged = zoom.getAttribute('aria-pressed') !== 'true';
    setZoom(enlarged);
    if (enlarged) viewport.focus({preventScroll: true});
  });
  dialog.addEventListener('close', () => open.focus({preventScroll: true}));
  root.querySelector('[data-enhanced]').hidden = false;
}
