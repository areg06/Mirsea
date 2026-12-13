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
  const thumbs = [...root.querySelectorAll('[data-thumb]')];
  const dialog = root.querySelector('dialog');
  const open = root.querySelector('[data-enlarge]');
  const large = dialog.querySelector('[data-large]');
  const viewport = dialog.querySelector('.product-viewport');
  const zoom = dialog.querySelector('.product-zoom');
  const status = root.querySelector('[data-position]');
  const dialogStatus = dialog.querySelector('[data-dialog-position]');
  let current = 0;

  function reportImage(image, available) {
    image.hidden = !available;
    image.nextElementSibling.hidden = available;
  }
  for (const image of root.querySelectorAll('img')) {
    image.addEventListener('error', () => reportImage(image, false));
    image.addEventListener('load', () => reportImage(image, true));
    if (image.hasAttribute('src') && image.complete && !image.naturalWidth) reportImage(image, false);
  }

  function setZoom(enabled) {
    zoom.setAttribute('aria-pressed', String(enabled));
    viewport.classList.toggle('product-zoomed', enabled);
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
  }
  function updateDialog() {
    const original = figures[current].querySelector('img');
    large.alt = original.alt;
    large.src = original.src;
    reportImage(large, !original.hidden);
    dialogStatus.textContent = figures[current].querySelector('figcaption').textContent;
    setZoom(false);
  }
  function choose(index, storeSelection = false) {
    current = (index + figures.length) % figures.length;
    figures.forEach((figure, i) => { figure.hidden = i !== current; });
    thumbs.forEach((thumb, i) => {
      if (i === current) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    status.textContent = figures[current].querySelector('figcaption').textContent;
    if (dialog.open) updateDialog();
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
