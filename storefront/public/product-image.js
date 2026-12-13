const frames = new WeakMap();
const initialAlternates = new WeakMap();
const visibleWait = 30_000;
let visibility;

function updateState(frame, state) {
  const changed = frame.dataset.imageState !== state;
  frame.dataset.imageState = state;
  frame.setAttribute('aria-busy', String(state === 'loading'));
  if (changed) frame.dispatchEvent(new CustomEvent('product-image-state', {bubbles: true, detail: {state}}));
}

function stopWaiting(frame, entry) {
  clearTimeout(entry.timer);
  entry.timer = undefined;
  visibility?.unobserve(frame);
}

function startTimer(frame, entry) {
  if (entry.timer !== undefined) return;
  entry.timer = setTimeout(() => {
    stopWaiting(frame, entry);
    if (entry.img.complete) settle(frame, entry);
    else updateState(frame, 'error');
  }, visibleWait);
}

function waitForImage(frame, entry) {
  updateState(frame, 'loading');
  if (typeof IntersectionObserver === 'undefined') {
    if (entry.img.loading !== 'lazy') startTimer(frame, entry);
    return;
  }
  visibility ??= new IntersectionObserver(changes => {
    for (const change of changes) {
      const entry = frames.get(change.target);
      if (!entry || change.target.dataset.imageState !== 'loading') continue;
      if (change.isIntersecting) startTimer(change.target, entry);
      else {
        clearTimeout(entry.timer);
        entry.timer = undefined;
      }
    }
  });
  visibility.observe(frame);
}

function request(frame, entry, url) {
  stopWaiting(frame, entry);
  waitForImage(frame, entry);
  entry.img.setAttribute('src', url);
  // A decoded image may already be available in the browser cache.
  if (entry.img.complete) settle(frame, entry);
}

function settle(frame, entry) {
  if (!entry.img.getAttribute('src') || !entry.img.complete) return;
  stopWaiting(frame, entry);
  if (entry.img.naturalWidth) {
    updateState(frame, 'ready');
  } else if (entry.alternate && !entry.usedAlternate) {
    entry.usedAlternate = true;
    request(frame, entry, entry.alternate);
  } else {
    updateState(frame, 'error');
  }
}

function observeFrame(frame) {
  let entry = frames.get(frame);
  if (entry) return entry;
  const img = frame.querySelector('img');
  if (!img) return;
  const primary = img.getAttribute('src');
  entry = {img, primary, alternate: initialAlternates.get(frame), usedAlternate: false, retries: 0};
  frames.set(frame, entry);
  entry.onResult = () => settle(frame, entry);
  img.addEventListener('load', entry.onResult);
  img.addEventListener('error', entry.onResult);
  frame.setAttribute('data-image-active', '');
  if (primary) {
    if (img.complete) settle(frame, entry);
    else waitForImage(frame, entry);
  }
  return entry;
}

function forEachFrame(root, callback) {
  if (root.matches?.('[data-product-image]')) callback(root);
  root.querySelectorAll('[data-product-image]').forEach(callback);
}

export function observeProductImages(root) {
  forEachFrame(root, observeFrame);
}

export function releaseProductImages(root) {
  forEachFrame(root, frame => {
    const entry = frames.get(frame);
    if (!entry) return;
    stopWaiting(frame, entry);
    entry.img.removeEventListener('load', entry.onResult);
    entry.img.removeEventListener('error', entry.onResult);
    frames.delete(frame);
    frame.removeAttribute('data-image-active');
  });
}

// Only the catalog supplies another photographed view of the very same product.
export function setProductImageAlternates(frame, urls) {
  const entry = frames.get(frame);
  const primary = entry?.primary || frame.querySelector('img')?.getAttribute('src');
  if (!primary) return;
  const absolute = new URL(primary, frame.baseURI).href;
  const alternate = urls.find(url => url && new URL(url, frame.baseURI).href !== absolute);
  initialAlternates.set(frame, alternate);
  if (entry && entry.alternate !== alternate) {
    entry.alternate = alternate;
    entry.usedAlternate = false;
    if (frame.dataset.imageState === 'error' && entry.img.complete) settle(frame, entry);
  }
}

export function setProductImageSource(frame, src) {
  const entry = observeFrame(frame);
  if (!entry || !src || entry.primary === src) return;
  entry.primary = src;
  entry.alternate = undefined;
  entry.usedAlternate = false;
  entry.retries = 0;
  request(frame, entry, src);
}

export function retryProductImage(frame) {
  const entry = observeFrame(frame);
  if (!entry?.primary || frame.dataset.imageState !== 'error') return;
  entry.usedAlternate = false;
  const url = new URL(entry.primary, frame.baseURI);
  // Local static hosts can cache a failed response. Bypass it on explicit retry
  // while preserving third-party URLs exactly, including any signatures.
  if (url.origin === new URL(frame.baseURI).origin && !url.search) {
    url.searchParams.set('_retry', String(++entry.retries));
  }
  request(frame, entry, url.href);
}
