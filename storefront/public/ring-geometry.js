// Model space is in millimetres. The finger follows Z, the seal faces +Y.
// The displayed ring and the STL use this same closed exterior.
const pi = Math.PI;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const mix = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function displacement(relief, x, z, half) {
  if (Math.abs(x) >= half || Math.abs(z) >= half) return 0;
  const last = relief.size - 1;
  const u = (x / half + 1) * last / 2, v = (z / half + 1) * last / 2;
  const col = Math.floor(u), row = Math.floor(v);
  const data = relief.heights;
  const top = mix(data[row * relief.size + col], data[row * relief.size + col + 1], u - col);
  const bottom = mix(data[(row + 1) * relief.size + col], data[(row + 1) * relief.size + col + 1], u - col);
  const feather = smooth(0, 1.6, Math.min(u, v, last - u, last - v));
  return 0.78 * feather * clamp(mix(top, bottom, v - row) || 0, 0, 1);
}

export function createRingGeometry(design = {}) {
  const width = Number.isFinite(design.width) ? clamp(design.width, 2, 8) : 5;
  const signet = design.style === 'signet', solitaire = design.style === 'solitaire';
  const round = design.profile !== 'flat';
  const relief = signet && design.relief?.size === 65 && design.relief.heights?.length === 65 * 65 ? design.relief : null;
  // The fine grid is confined to the head. The band back uses the same bore for every style.
  const shoulderSteps = 60, frontSteps = relief ? 128 : 48, outerSteps = relief ? 96 : 32;
  const innerSteps = 24, stride = outerSteps + innerSteps, arcCount = 2 * shoulderSteps + frontSteps;
  const headStart = shoulderSteps + frontSteps / 2;
  const positions = [], indices = [], materials = [];
  const index = (arc, side) => (arc % arcCount) * stride + side % stride;
  function point(x, y, z, material = 0) {
    positions.push(x, y, z);
    materials.push(material);
    return materials.length - 1;
  }
  function coordinates(i) { return positions.slice(i * 3, i * 3 + 3); }
  function quad(a, b, c, d) { indices.push(a, b, c, a, c, d); }

  const tabletHalf = 3.70 + .16 * (width - 2);
  const stoneRadius = 3.30 + .085 * (width - 2);
  const faceY = 11.72;
  for (let arc = 0; arc < arcCount; arc++) {
    let angle;
    if (arc < shoulderSteps) angle = mix(-pi, -.54, arc / shoulderSteps);
    else if (arc < shoulderSteps + frontSteps) angle = mix(-.54, .54, (arc - shoulderSteps) / frontSteps);
    else angle = mix(.54, pi, (arc - shoulderSteps - frontSteps) / shoulderSteps);
    const sx = Math.sin(angle), cy = Math.cos(angle), a = Math.abs(angle);
    const shoulder = 1 - smooth(.30, 1.31, a);
    let halfWidth = width / 2;
    if (signet) halfWidth = mix(halfWidth, tabletHalf * (1 - .13 * smooth(.28, .49, a)), shoulder);
    if (solitaire) halfWidth = mix(halfWidth, Math.max(2.24, halfWidth), 1 - smooth(.12, .94, a));
    for (let side = 0; side < stride; side++) {
      if (side <= outerSteps) {
        const u = 2 * side / outerSteps - 1, edge = Math.abs(u);
        const crown = round ? 1.15 * Math.sqrt(Math.max(0, 1 - u * u)) : .86 * Math.pow(Math.max(0, 1 - edge ** 8), .30);
        let radius = 9.85 + crown;
        const z = halfWidth * u;
        if (signet && a < 1.02) {
          // A gently chamfered cushion tablet flows into broad shoulders in one continuous casting.
          const bevel = .36 * smooth(.82, .98, edge) + .39 * smooth(.96, 1, edge) + .22 * smooth(.32, .47, a);
          radius = mix(radius, (faceY - bevel) / cy, 1 - smooth(.35, 1.02, a));
        }
        const x = sx * radius;
        const lift = relief && a < .40 ? displacement(relief, x, z, Math.min(3.62, tabletHalf * .79)) : 0;
        point(x, cy * radius + lift, z);
      } else {
        const phi = pi * (side - outerSteps) / innerSteps;
        const radius = 9.85 - .85 * Math.sin(phi) ** .57;
        const c = Math.cos(phi);
        point(sx * radius, cy * radius, halfWidth * Math.sign(c) * Math.abs(c) ** .55);
      }
    }
  }

  const a0 = headStart - 8, a1 = headStart + 8, s0 = outerSteps / 2 - 8, s1 = outerSteps / 2 + 8;
  for (let arc = 0; arc < arcCount; arc++) {
    for (let side = 0; side < stride; side++) {
      if (solitaire && arc >= a0 && arc < a1 && side >= s0 && side < s1) continue;
      quad(index(arc, side), index(arc, side + 1), index(arc + 1, side + 1), index(arc + 1, side));
    }
  }

  if (solitaire) {
    // Replace a patch of the shank with the expanding gallery, turned bezel and inset crown.
    // Each successive course shares its boundary with the last, including the flush stone seat.
    let rim = [];
    for (let s = s0; s < s1; s++) rim.push(index(a0, s));
    for (let a = a0; a < a1; a++) rim.push(index(a, s1));
    for (let s = s1; s > s0; s--) rim.push(index(a1, s));
    for (let a = a1; a > a0; a--) rim.push(index(a, s0));
    // The gallery leaves the shank at a crease. Keep separate shading normals,
    // while preserving exactly matching positions for the STL surface.
    rim = rim.map(i => point(...coordinates(i)));
    const count = rim.length, facets = 16, perFacet = count / facets;
    const cornerAngle = -3 * pi / 4;
    const circle = (i, radius, y) => {
      const angle = cornerAngle - 2 * pi * i / count;
      return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
    };
    function course(radius, y, polygon = false) {
      const next = [];
      for (let i = 0; i < count; i++) {
        let pos = circle(i, radius, y);
        if (polygon) {
          const first = i - i % perFacet, fraction = (i - first) / perFacet;
          const p = circle(first, radius, y), q = circle((first + perFacet) % count, radius, y);
          pos = p.map((v, axis) => mix(v, q[axis], fraction));
        }
        next.push(point(...pos));
      }
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count;
        quad(rim[i], rim[j], next[j], next[i]);
      }
      rim = next;
    }
    course(stoneRadius * .69, 11.16);
    course(stoneRadius * .77, 11.54);
    course(stoneRadius + .34, 12.92);
    course(stoneRadius + .41, 13.09);
    course(stoneRadius + .34, 13.20);
    course(stoneRadius + .15, 13.23);
    course(stoneRadius, 13.15, true);

    // Split vertices at each cut so its triangular facets keep their own plane normals.
    const stars = [], table = [];
    for (let j = 0; j < facets; j++) {
      stars.push(circle((j + .5) * perFacet, stoneRadius * .81, 13.78));
      table.push(circle(j * perFacet, stoneRadius * .55, 14.12));
    }
    function facet(p, q, r) {
      indices.push(point(...p, 1), point(...q, 1), point(...r, 1));
    }
    for (let j = 0; j < facets; j++) {
      const next = (j + 1) % facets, prev = (j + facets - 1) % facets;
      for (let k = 0; k < perFacet; k++) {
        const i = j * perFacet + k;
        facet(coordinates(rim[i]), coordinates(rim[(i + 1) % count]), stars[j]);
      }
      facet(coordinates(rim[j * perFacet]), stars[j], stars[prev]);
      facet(stars[j], stars[next], table[next]);
      facet(stars[j], table[next], table[j]);
      facet(table[j], table[next], [0, 14.12, 0]);
    }
  }

  // A patch replacement may leave interior grid samples unused. Compact the model and
  // accumulate area-weighted normals on the shared metal skin; the stone facets stay sharp.
  const used = new Uint8Array(materials.length);
  for (const i of indices) used[i] = 1;
  const remap = new Uint16Array(materials.length);
  const keptPositions = [], keptMaterials = [];
  for (let i = 0; i < used.length; i++) if (used[i]) {
    remap[i] = keptMaterials.length;
    keptPositions.push(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]);
    keptMaterials.push(materials[i]);
  }
  const pos = Float32Array.from(keptPositions);
  const ix = Uint16Array.from(indices, i => remap[i]);
  const normals = new Float32Array(pos.length);
  for (let f = 0; f < ix.length; f += 3) {
    const a = 3 * ix[f], b = 3 * ix[f + 1], c = 3 * ix[f + 2];
    const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
    const ex = pos[c] - pos[a], ey = pos[c + 1] - pos[a + 1], ez = pos[c + 2] - pos[a + 2];
    const nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
    for (const v of [a, b, c]) {
      normals[v] += nx; normals[v + 1] += ny; normals[v + 2] += nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    normals[i] /= length; normals[i + 1] /= length; normals[i + 2] /= length;
  }
  return {positions: pos, normals, indices: ix, materials: Uint8Array.from(keptMaterials)};
}
