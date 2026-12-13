// A conservative silhouette match for an isolated plain band. All pixels stay in
// this call; the result contains only editable options in the studio's vocabulary.
const gridLimit = 160;
const quantile = (sorted, fraction) => sorted[Math.floor((sorted.length - 1) * fraction)];

function sampleImage(image) {
  const {width, height, data} = image ?? {};
  if (!Number.isInteger(width) || !Number.isInteger(height) || !data ||
      width < 32 || height < 32 || data.length !== 4 * width * height) return null;
  const scale = Math.min(1, gridLimit / Math.max(width, height));
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (Math.min(w, h) < 28) return null;
  const rgba = new Uint8ClampedArray(4 * w * h);
  for (let y = 0; y < h; y++) {
    const sourceY = Math.floor((y + 0.5) * height / h);
    for (let x = 0; x < w; x++) {
      const sourceX = Math.floor((x + 0.5) * width / w);
      const src = 4 * (sourceY * width + sourceX);
      for (let c = 0; c < 4; c++) rgba[4 * (y * w + x) + c] = data[src + c];
    }
  }
  return {w, h, rgba};
}

function silhouette({w, h, rgba}) {
  const border = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border.push(4 * (y * w + x));
    }
  }
  const transparent = border.filter(i => rgba[i + 3] < 24).length > 0.96 * border.length;
  const background = [0, 1, 2].map(c => quantile(border.map(i => rgba[i + c]).sort((a, b) => a - b), 0.5));
  const distance = i => Math.max(...background.map((value, c) => Math.abs(rgba[i + c] - value)));
  if (!transparent && border.filter(i => rgba[i + 3] > 232 && distance(i) < 17).length < 0.94 * border.length) return null;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) {
    mask[i] = transparent ? Number(rgba[4 * i + 3] > 110) : Number(rgba[4 * i + 3] > 110 && distance(4 * i) > 24);
  }
  return mask;
}

function components(mask, value, w) {
  const seen = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  const regions = [];
  for (let seed = 0; seed < mask.length; seed++) {
    if (seen[seed] || mask[seed] !== value) continue;
    let length = 1;
    queue[0] = seed;
    seen[seed] = 1;
    function add(i) {
      if (mask[i] === value && !seen[i]) {
        seen[i] = 1;
        queue[length++] = i;
      }
    }
    for (let head = 0; head < length; head++) {
      const i = queue[head], x = i % w;
      if (x > 0) add(i - 1);
      if (x + 1 < w) add(i + 1);
      if (i >= w) add(i - w);
      if (i < mask.length - w) add(i + w);
    }
    regions.push(queue.slice(0, length));
  }
  return regions.sort((a, b) => b.length - a.length);
}

function ellipse(region, w, h) {
  let x = 0, y = 0;
  for (const i of region) { x += i % w; y += Math.floor(i / w); }
  x /= region.length;
  y /= region.length;
  let xx = 0, yy = 0, xy = 0;
  for (const i of region) {
    const dx = (i % w) - x, dy = Math.floor(i / w) - y;
    xx += dx * dx; yy += dy * dy; xy += dx * dy;
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const difference = Math.hypot(xx - yy, 2 * xy);
  // Variance along an axis of a filled ellipse equals its radius squared / 4.
  const a = Math.sqrt(2 * (xx + yy + difference) / region.length);
  const b = Math.sqrt(2 * (xx + yy - difference) / region.length);
  if (!(b >= 6) || a > 3.8 * b) return null;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  function radius(dx, dy) {
    return Math.hypot((dx * cos + dy * sin) / a, (-dx * sin + dy * cos) / b);
  }
  let intersection = 0, ideal = 0;
  for (const i of region) if (radius((i % w) - x, Math.floor(i / w) - y) <= 1) intersection++;
  for (let py = Math.max(0, Math.floor(y - a)); py <= Math.min(h - 1, Math.ceil(y + a)); py++) {
    for (let px = Math.max(0, Math.floor(x - a)); px <= Math.min(w - 1, Math.ceil(x + a)); px++) {
      if (radius(px - x, py - y) <= 1) ideal++;
    }
  }
  return {x, y, a, b, angle, radius, overlap: intersection / (region.length + ideal - intersection)};
}

function surface(region, mask, {w, rgba}) {
  const lights = [], gradients = [], reds = [], blues = [], chroma = [];
  const brightness = i => 0.2126 * rgba[4 * i] + 0.7152 * rgba[4 * i + 1] + 0.0722 * rgba[4 * i + 2];
  const tones = new Set();
  for (const i of region) {
    // Exclude the silhouette boundary. Antialiased edges can shade a flat icon.
    if (!mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w] || rgba[i * 4 + 3] < 230) continue;
    const [r, g, b] = rgba.subarray(i * 4, i * 4 + 3);
    const light = brightness(i);
    gradients.push(Math.hypot(brightness(i + 1) - brightness(i - 1), brightness(i + w) - brightness(i - w)) / 2);
    lights.push(light);
    tones.add(Math.floor(light / 5));
    reds.push(r - g); blues.push(g - b);
    chroma.push(Math.max(r, g, b) - Math.min(r, g, b));
  }
  if (lights.length < 65 || tones.size < 10) return null;
  for (const values of [lights, gradients, reds, blues, chroma]) values.sort((a, b) => a - b);
  if (quantile(lights, 0.90) - quantile(lights, 0.10) < 33 || quantile(gradients, 0.75) < 3.5) return null;

  // The suggestion describes screen colour and cannot establish the actual alloy.
  const red = quantile(reds, 0.5), blue = quantile(blues, 0.5);
  if (red >= 4 && blue >= 11 && red < 1.8 * blue && quantile(blues, 0.30) > 7) return {style: 'band', metal: 'gold'};
  if (quantile(chroma, 0.75) <= 15) return {style: 'band', metal: 'silver'};
  return {style: 'band'};
}

export function fitRingPhoto(imageData) {
  const grid = sampleImage(imageData);
  if (!grid) return null;
  const {w, h} = grid;
  const mask = silhouette(grid);
  if (!mask) return null;
  const touchesFrame = i => i < w || i >= mask.length - w || i % w === 0 || i % w === w - 1;
  const foreground = components(mask, 1, w);
  const ring = foreground[0];
  if (!ring || ring.length < 115 || ring.some(touchesFrame) ||
      ring.length < 0.95 * foreground.reduce((sum, r) => sum + r.length, 0)) return null;

  mask.fill(0);
  for (const i of ring) mask[i] = 1;
  const holes = components(mask, 0, w).filter(region => !region.some(touchesFrame));
  const finger = holes[0];
  if (!finger || holes.slice(1).some(region => region.length > finger.length * 0.025)) return null;
  const entire = [...ring, ...finger];
  const ratio = finger.length / entire.length;
  if (ratio < 0.19 || ratio > 0.88) return null;
  const inner = ellipse(finger, w, h);
  const outer = ellipse(entire, w, h);
  if (!inner || !outer || inner.overlap < 0.93 || outer.overlap < 0.93) return null;
  // The near wall of a wide band can partly occlude its opening in an oblique view.
  const aspectChange = (outer.a / outer.b) / (inner.a / inner.b);
  if (inner.radius(outer.x - inner.x, outer.y - inner.y) > 0.32 || aspectChange < 0.44 || aspectChange > 1.3) return null;
  if (inner.a > 1.22 * inner.b && outer.a > 1.22 * outer.b &&
      Math.abs(Math.cos(outer.angle - inner.angle)) < 0.96) return null;
  // A stone or signet head can be mistaken for either setting from one view.
  // A band suggestion requires every part of its exterior to follow the oval.
  for (const i of ring) {
    if (outer.radius(i % w - outer.x, Math.floor(i / w) - outer.y) > 1.105) return null;
  }
  return surface(ring, mask, grid);
}
