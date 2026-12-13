import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRingGeometry } from '../public/ring-geometry.js';
import { createRingSTL } from '../public/ring-stl.js';

const base = {style: 'band', width: 4, metal: 'gold', profile: 'rounded', finish: 'polished'};

function checkExport(design) {
  const mesh = createRingGeometry(design);
  const file = createRingSTL(design);
  assert.ok(file instanceof ArrayBuffer);
  const data = new DataView(file);
  const header = new TextDecoder().decode(new Uint8Array(file, 0, 80)).replace(/\0+$/, '');
  assert.equal(header, 'Mirsea | ring design study | units: mm');
  const count = data.getUint32(80, true);
  assert.ok(count > 0);
  assert.equal(count, mesh.indices.length / 3);
  assert.equal(file.byteLength, 84 + count * 50);
  for (let triangle = 0; triangle < count; triangle++) {
    const start = 84 + triangle * 50;
    const vertices = [];
    for (let corner = 0; corner < 3; corner++) {
      const vertex = [];
      const source = 3 * mesh.indices[triangle * 3 + corner];
      for (let axis = 0; axis < 3; axis++) {
        const mm = data.getFloat32(start + 12 + corner * 12 + axis * 4, true);
        assert.equal(mm, mesh.positions[source + axis]);
        vertex.push(mm);
      }
      vertices.push(vertex);
    }
    const normal = [0, 4, 8].map(offset => data.getFloat32(start + offset, true));
    assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6);
    const [a, b, c] = vertices;
    const ab = b.map((v, j) => v - a[j]);
    const ac = c.map((v, j) => v - a[j]);
    const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const dot = cross.reduce((total, value, j) => total + value * normal[j], 0);
    assert.ok(dot / Math.hypot(...cross) > 0.999999, 'facet normal follows vertex winding');
    assert.equal(data.getUint16(start + 48, true), 0);
  }
  return Buffer.from(file);
}

test('binary STL exports the complete millimetre mesh for each ring style', () => {
  for (const style of ['band', 'signet', 'solitaire']) {
    checkExport({...base, style, ...(style === 'solitaire' ? {stone: 'green'} : {})});
  }
});

test('an applied signet relief changes the exported triangles', () => {
  const size = 65;
  const heights = new Float32Array(size * size);
  for (let row = 1; row < size - 1; row++) {
    for (let col = 1; col < size - 1; col++) {
      heights[row * size + col] = (col / (size - 1)) * Math.sin(Math.PI * row / (size - 1));
    }
  }
  const signet = {...base, style: 'signet', width: 6};
  const plain = Buffer.from(createRingSTL(signet));
  const embossed = checkExport({...signet, relief: {size, heights}});
  assert.equal(embossed.equals(plain), false);
});
