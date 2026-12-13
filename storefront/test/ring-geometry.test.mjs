import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRingGeometry } from '../public/ring-geometry.js';

const baseline = {style: 'band', profile: 'rounded', width: 4, metal: 'gold', finish: 'polished'};

function checkMesh({positions, normals, indices, materials}, expectedMaterials) {
  assert.ok(positions instanceof Float32Array);
  assert.ok(normals instanceof Float32Array);
  assert.ok(indices instanceof Uint16Array);
  assert.ok(materials instanceof Uint8Array);
  assert.ok(positions.length && indices.length);
  assert.equal(positions.length % 3, 0);
  assert.equal(normals.length, positions.length);
  assert.equal(materials.length, positions.length / 3);
  assert.equal(indices.length % 3, 0);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(normals.every(Number.isFinite));
  assert.deepEqual(new Set(materials), new Set(expectedMaterials));

  const welded = [];
  const unique = new Map();
  for (let i = 0; i < positions.length; i += 3) {
    assert.ok(Math.abs(Math.hypot(normals[i], normals[i + 1], normals[i + 2]) - 1) < 1e-4, 'unit vertex normal');
    // Facets and other sharp edges may represent one position with multiple render vertices.
    const key = positions.subarray(i, i + 3).join(',');
    if (!unique.has(key)) unique.set(key, unique.size);
    welded.push(unique.get(key));
  }

  const edges = new Map();
  let signedVolume = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.subarray(i, i + 3);
    const [a, b, c] = face;
    assert.ok(face.every(index => index < materials.length), 'index inside vertex buffer');
    assert.equal(materials[a], materials[b]);
    assert.equal(materials[a], materials[c]);
    const [ax, ay, az] = positions.subarray(3 * a, 3 * a + 3);
    const ux = positions[3 * b] - ax, uy = positions[3 * b + 1] - ay, uz = positions[3 * b + 2] - az;
    const vx = positions[3 * c] - ax, vy = positions[3 * c + 1] - ay, vz = positions[3 * c + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    assert.ok(Math.hypot(nx, ny, nz) > 0, 'triangle has positive area');
    const normalX = normals[3 * a] + normals[3 * b] + normals[3 * c];
    const normalY = normals[3 * a + 1] + normals[3 * b + 1] + normals[3 * c + 1];
    const normalZ = normals[3 * a + 2] + normals[3 * b + 2] + normals[3 * c + 2];
    assert.ok(nx * normalX + ny * normalY + nz * normalZ > 0, 'shading normals face the rendered side');
    signedVolume += (ax * nx + ay * ny + az * nz) / 6;
    for (let j = 0; j < 3; j++) {
      const from = welded[face[j]], to = welded[face[(j + 1) % 3]];
      const edgeKey = Math.min(from, to) + ',' + Math.max(from, to);
      const edge = edges.get(edgeKey) || {uses: 0, orientation: 0};
      edge.uses++;
      edge.orientation += from < to ? 1 : -1;
      edges.set(edgeKey, edge);
    }
  }
  assert.ok(signedVolume > 0, 'outward-facing triangles enclose positive volume');
  for (const [key, edge] of edges) {
    assert.equal(edge.uses, 2, `edge ${key}: two adjoining faces`);
    assert.equal(edge.orientation, 0, `edge ${key}: opposite traversal`);
  }
}

function span(vertices, coordinate) {
  let low = Infinity, high = -Infinity;
  for (let i = coordinate; i < vertices.length; i += 3) {
    low = Math.min(low, vertices[i]);
    high = Math.max(high, vertices[i]);
  }
  return high - low;
}

test('band and signet styles produce closed, consistently wound metal solids', () => {
  for (const style of ['band', 'signet']) {
    for (const profile of ['rounded', 'flat']) {
      checkMesh(createRingGeometry({...baseline, style, profile}), [0]);
    }
  }
});

test('solitaire separates the faceted stone from its metal setting', () => {
  const mesh = createRingGeometry({...baseline, style: 'solitaire', stone: 'clear'});
  checkMesh(mesh, [0, 1]);
  const firstNormal = new Map();
  let sharpEdge = false;
  for (let i = 0; i < mesh.materials.length; i++) {
    if (mesh.materials[i] !== 1) continue;
    const point = mesh.positions.subarray(i * 3, i * 3 + 3).join(',');
    const normal = mesh.normals.subarray(i * 3, i * 3 + 3);
    if (firstNormal.has(point)) {
      const previous = firstNormal.get(point);
      const dot = normal[0] * previous[0] + normal[1] * previous[1] + normal[2] * previous[2];
      if (dot < 0.99) sharpEdge = true;
    } else {
      firstNormal.set(point, normal);
    }
  }
  assert.ok(sharpEdge, 'adjacent stone facets meet with visibly different normals');
});

test('band width changes the model along the finger axis and repeated construction is deterministic', () => {
  const narrow = createRingGeometry({...baseline, width: 2});
  const wide = createRingGeometry({...baseline, width: 8});
  assert.ok(span(wide.positions, 2) > span(narrow.positions, 2), 'wider band has a wider Z span');
  const repeat = createRingGeometry({...baseline, width: 2});
  for (const key of ['positions', 'normals', 'indices', 'materials']) assert.deepEqual(narrow[key], repeat[key]);
});

const reliefSize = 65;
function signetRelief(heightAt) {
  const heights = Float32Array.from({length: reliefSize * reliefSize}, (_, i) =>
    heightAt(Math.floor(i / reliefSize), i % reliefSize));
  return createRingGeometry({...baseline, style: 'signet', relief: {size: reliefSize, heights}});
}

// Compare the exposed surface along +Y at shared X/Z coordinates. Materials may
// split render vertices at an edge or change triangle order without changing the surface.
function faceHeights(mesh) {
  const heights = new Map();
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const [x, y, z] = mesh.positions.subarray(i, i + 3);
    const key = x + ',' + z;
    if (!heights.has(key) || y > heights.get(key)) heights.set(key, y);
  }
  return heights;
}

test('a 65 × 65 signet relief rises on +Y and preserves top-left image orientation', () => {
  const blank = faceHeights(signetRelief(() => 0));
  const patch = signetRelief((row, col) => row >= 12 && row <= 20 && col >= 14 && col <= 22 ? 1 : 0);
  checkMesh(patch, [0]);
  let lifted = 0;
  for (const [key, y] of faceHeights(patch)) {
    const original = blank.get(key);
    if (original === undefined || Math.abs(y - original) <= 1e-5) continue;
    const [x, z] = key.split(',').map(Number);
    assert.ok(y > original && original > 0, 'the uploaded relief projects from the top of the signet');
    assert.ok(x < 0 && z < 0, 'top-left pixels face -X and -Z in the default view');
    lifted++;
  }
  assert.ok(lifted > 0, 'an asymmetric patch changes the metal face');
});

test('a full-height relief blends into the signet face at its boundary', () => {
  const blank = faceHeights(signetRelief(() => 0));
  const solid = faceHeights(signetRelief(() => 1));
  const offsets = [];
  for (const [key, y] of solid) {
    if (blank.has(key)) offsets.push(y - blank.get(key));
  }
  const peak = offsets.reduce((max, value) => Math.max(max, value), 0);
  assert.ok(peak > 1e-5);
  assert.ok(offsets.some(delta => delta > 1e-5 && delta < peak - 1e-5), 'a soft edge has intermediate relief heights');
  assert.ok(offsets.some(delta => Math.abs(delta) <= 1e-5), 'metal away from the relief keeps its original surface');
});
