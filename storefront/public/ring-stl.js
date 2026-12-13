import { createRingGeometry } from './ring-geometry.js';

// Binary STL stores one normal and three vertices per facet. Units are implicit
// in the format. The millimetres supplied by the studio mesh are kept as drawn.
export function createRingSTL(design) {
  const { positions, indices } = createRingGeometry(design);
  const triangleCount = indices.length / 3;
  const buffer = new ArrayBuffer(84 + 50 * triangleCount);
  const data = new DataView(buffer);
  new Uint8Array(buffer, 0, 80).set(new TextEncoder().encode('Mirsea | ring design study | units: mm'));
  data.setUint32(80, triangleCount, true);

  let offset = 84;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const abX = positions[b] - positions[a];
    const abY = positions[b + 1] - positions[a + 1];
    const abZ = positions[b + 2] - positions[a + 2];
    const acX = positions[c] - positions[a];
    const acY = positions[c + 1] - positions[a + 1];
    const acZ = positions[c + 2] - positions[a + 2];
    const nx = abY * acZ - abZ * acY;
    const ny = abZ * acX - abX * acZ;
    const nz = abX * acY - abY * acX;
    const length = Math.hypot(nx, ny, nz);
    if (!Number.isFinite(length) || length === 0) throw new RangeError('The ring contains an invalid facet.');
    data.setFloat32(offset, nx / length, true);
    data.setFloat32(offset + 4, ny / length, true);
    data.setFloat32(offset + 8, nz / length, true);
    offset += 12;
    for (let vertex = 0; vertex < 3; vertex++) {
      const start = indices[i + vertex] * 3;
      for (let axis = 0; axis < 3; axis++) {
        data.setFloat32(offset, positions[start + axis], true);
        offset += 4;
      }
    }
    // The zero-initialized final uint16 is the standard STL attribute byte count.
    offset += 2;
  }
  return buffer;
}
