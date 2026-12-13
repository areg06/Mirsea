import assert from 'node:assert/strict';
import test from 'node:test';
import {observeProductImages, releaseProductImages, retryProductImage, setProductImageAlternates, setProductImageSource} from '../public/product-image.js';

function fixture({ready = false, src = 'photos/front.webp'} = {}) {
  const frame = new EventTarget();
  const img = new EventTarget();
  const attrs = new Map();
  const requests = [];
  frame.dataset = {};
  frame.baseURI = 'https://studio.test/catalog/';
  frame.matches = () => true;
  frame.querySelector = () => img;
  frame.querySelectorAll = () => [];
  frame.setAttribute = (key, value) => attrs.set(key, value);
  frame.removeAttribute = key => attrs.delete(key);
  img.loading = 'lazy';
  img.complete = ready;
  img.naturalWidth = ready ? 600 : 0;
  img.getAttribute = () => src;
  img.setAttribute = (_, url) => {
    src = url;
    requests.push(src);
    img.complete = false;
    img.naturalWidth = 0;
  };
  function finish(width) {
    img.naturalWidth = width;
    img.complete = true;
    img.dispatchEvent(new Event(width ? 'load' : 'error'));
  }
  return {frame, img, requests, finish, attrs};
}

test('cached and late photos become ready without a minimum loading delay', () => {
  const cached = fixture({ready: true});
  observeProductImages(cached.frame);
  assert.equal(cached.frame.dataset.imageState, 'ready');
  assert.deepEqual(cached.requests, []);
  const {frame, finish, attrs} = fixture();
  observeProductImages(frame);
  assert.equal(attrs.get('aria-busy'), 'true');
  finish(600);
  assert.equal(frame.dataset.imageState, 'ready');
  assert.equal(attrs.get('aria-busy'), 'false');
  releaseProductImages(frame);
  finish(0);
  assert.equal(frame.dataset.imageState, 'ready');
});

test('a failed cover tries one distinct alternate, exposes failure, and can retry the cover', () => {
  const {frame, requests, finish} = fixture();
  setProductImageAlternates(frame, ['photos/front.webp', 'photos/side.webp', 'photos/back.webp']);
  observeProductImages(frame);
  finish(0);
  assert.equal(frame.dataset.imageState, 'loading');
  assert.deepEqual(requests, ['photos/side.webp']);
  finish(0);
  assert.equal(frame.dataset.imageState, 'error');
  retryProductImage(frame);
  assert.match(requests.at(-1), /front\.webp\?_retry=/);
  finish(600);
  assert.equal(frame.dataset.imageState, 'ready');
});

test('a source change in the gallery ignores stale events and preserves signed URLs on retry', () => {
  const {frame, img, requests, finish} = fixture({ready: true});
  const next = 'https://photos.test/view.avif?signature=keep';
  observeProductImages(frame);
  setProductImageSource(frame, next);
  img.dispatchEvent(new Event('error'));
  setProductImageSource(frame, next);
  assert.deepEqual(requests, [next]);
  assert.equal(frame.dataset.imageState, 'loading');
  finish(0);
  retryProductImage(frame);
  assert.equal(requests.at(-1), next);
  finish(500);
  assert.equal(frame.dataset.imageState, 'ready');
});

test('only time spent in view can end a stalled wait, and a late real photo still appears', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  let onVisibility;
  const original = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class {
    constructor(callback) { onVisibility = callback; }
    observe() {}
    unobserve() {}
  };
  t.after(() => {
    if (original) globalThis.IntersectionObserver = original;
    else delete globalThis.IntersectionObserver;
  });
  const {observeProductImages} = await import('../public/product-image.js?visibility-test');
  const {frame, finish} = fixture();
  observeProductImages(frame);
  t.mock.timers.tick(60_000);
  assert.equal(frame.dataset.imageState, 'loading');
  onVisibility([{target: frame, isIntersecting: true}]);
  t.mock.timers.tick(30_000);
  assert.equal(frame.dataset.imageState, 'error');
  finish(600);
  assert.equal(frame.dataset.imageState, 'ready');
});
