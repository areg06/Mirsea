import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitRingPhoto } from '../public/ring-photo-fit.js';

function reference({kind = 'band', color = 'gold', turn = 0.4, aspect = 0.71, transparent = false, crop = false} = {}) {
  const width = 192, height = 152;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - (crop ? 29 : width / 2), dy = y - height / 2;
      const u = (dx * Math.cos(turn) + dy * Math.sin(turn)) / 61;
      const v = (-dx * Math.sin(turn) + dy * Math.cos(turn)) / (61 * aspect);
      const radius = Math.hypot(u, v);
      let inside = radius < 1 && Math.hypot(u / 0.81, (v - 0.04) / 0.67) > 1;
      if (kind === 'disc') inside = radius < 1;
      if (kind === 'rectangle') inside = Math.max(Math.abs(u), Math.abs(v)) < 1 && Math.max(Math.abs(u), Math.abs(v)) > 0.70;
      if (kind === 'crowned') inside ||= Math.abs(u) < 0.32 && v < -0.72 && v > -1.7;
      const angle = Math.atan2(v, u);
      const wall = (radius - 0.78) / 0.22;
      const specular = Math.exp(-((wall - 0.48 - 0.2 * Math.sin(angle)) ** 2) / 0.035);
      let light = 130 + 44 * Math.cos(2 * angle) + 62 * specular + 19 * Math.sin(8 * wall);
      if (kind === 'icon') light = 145;
      if (kind === 'gradient icon') light = 100 + 0.6 * x;
      const pigment = color === 'gold' ? [1.17, 1.04, 0.70] : color === 'silver' ? [1, 1.01, 1.02] : [1.20, 0.83, 0.81];
      const bg = kind === 'busy' && ((x >> 4) + (y >> 4)) % 2 ? 92 : 246;
      const pixel = 4 * (width * y + x);
      for (let c = 0; c < 3; c++) data[pixel + c] = inside ? pigment[c] * light : bg;
      data[pixel + 3] = inside || !transparent ? 255 : 0;
    }
  }
  return {width, height, data};
}

test('isolated shaded bands match over different angles, projections and backgrounds', () => {
  assert.deepEqual(fitRingPhoto(reference()), {style: 'band', metal: 'gold'});
  assert.deepEqual(fitRingPhoto(reference({color: 'silver', turn: -0.89, aspect: 0.49, transparent: true})), {style: 'band', metal: 'silver'});
  assert.deepEqual(fitRingPhoto(reference({color: 'ambiguous', turn: 0, aspect: 0.91})), {style: 'band'});
});

test('a suggestion requires an intact band outline, visible opening, clean background and interior shading', () => {
  for (const kind of ['icon', 'gradient icon', 'disc', 'rectangle', 'crowned', 'busy']) {
    assert.equal(fitRingPhoto(reference({kind})), null, kind);
  }
  assert.equal(fitRingPhoto(reference({crop: true})), null);
  assert.equal(fitRingPhoto({width: 80, height: 80, data: new Uint8ClampedArray(4 * 80 * 80)}), null);
  assert.equal(fitRingPhoto({width: 80, height: 80, data: new Uint8ClampedArray(7)}), null);
});
