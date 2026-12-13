import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deriveRelief, reliefCrop, reliefImageHeader } from '../public/photo-relief.js';

const size = 65;
function image(color) {
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) rgba.set(color(x, y), (y * size + x) * 4);
  }
  return rgba;
}
const gray = light => [light, light, light, 255];

test('row-major depth values retain image orientation and normalize the contrast of a pencil drawing', () => {
  const pixels = image((x, y) => gray(y < 10 && x > 32 ? 130 : x < 18 ? 169 : 210));
  const relief = deriveRelief(pixels);
  assert.equal(relief.size, size);
  assert.ok(relief.heights instanceof Float32Array);
  assert.equal(relief.heights.length, size ** 2);
  assert.equal(relief.heights[43], 1);
  assert.equal(relief.heights[60 * size + 43], 0);
  assert.ok(Math.abs(relief.heights[60 * size] - 0.5125) < 1e-6);
  const inverted = deriveRelief(pixels, true);
  for (let i = 0; i < size ** 2; i++) {
    assert.ok(Math.abs(inverted.heights[i] + relief.heights[i] - 1) < 1e-6);
  }
});

test('thin strokes survive trimming while flat images and near-invisible noise have no relief', () => {
  const thin = deriveRelief(image((x, y) => gray(x === 31 && y < 15 ? 42 : 220)));
  assert.equal(thin.heights[31], 1);
  assert.equal(thin.heights[46 * size + 31], 0);
  assert.equal(deriveRelief(image(() => gray(120))), null);
  assert.equal(deriveRelief(image((x, y) => gray(180 + (x + y) % 9))), null);
  assert.equal(deriveRelief(image((x, y) => gray(x === 0 && y === 0 ? 0 : 240))), null);
  assert.throws(() => deriveRelief(new Uint8Array(4)), RangeError);
});

test('alpha is composited onto paper before luminance is sampled and RGB channels have perceptual weights', () => {
  const pixels = image(x => x < 10 ? [0, 0, 0, 0] : x < 20 ? [255, 0, 0, 255] : x < 40 ? [0, 255, 0, 255] : gray(0));
  const {heights} = deriveRelief(pixels);
  assert.equal(heights[0], 0);
  assert.equal(heights[60], 1);
  assert.ok(heights[19] > heights[20]);
  assert.ok(heights[20] > heights[0]);
});

test('square crop can reach the boundaries and zoom/pan without sampling beyond the image', () => {
  assert.deepEqual(reliefCrop(400, 200, 1, 0, 0), {x: 100, y: 0, side: 200});
  assert.deepEqual(reliefCrop(200, 400, 1, 0, -1), {x: 0, y: 0, side: 200});
  assert.deepEqual(reliefCrop(400, 200, 2, 1, 1), {x: 300, y: 100, side: 100});
});

test('checks PNG and JPEG dimensions before decoding, and safely rejects damaged or foreign headers', () => {
  const png = Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,65,0,0,0,90]);
  assert.deepEqual(reliefImageHeader(png), {width: 65, height: 90, type: 'image/png'});
  const jpeg = Uint8Array.from([255,216,255,224,0,4,99,99,255,255,194,0,11,8,1,0,2,0,1,1,17,0]);
  assert.deepEqual(reliefImageHeader(jpeg), {width: 512, height: 256, type: 'image/jpeg'});
  assert.equal(reliefImageHeader(jpeg.slice(0,15)), null);
  assert.equal(reliefImageHeader(png.slice(0,16)), null);
  assert.equal(reliefImageHeader(new Uint8Array([255,216,255,255,255,255])), null);
  assert.equal(reliefImageHeader(new TextEncoder().encode('<svg>…</svg>')), null);
});
