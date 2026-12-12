// A surface of revolution with a comfort-fit bore. Dimensions are model millimetres.
const segments = 180;
const slices = 56;
const radians = Math.PI / 180;
const initialTilt = 53 * radians;
const roll = 24 * radians;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const signedPower = (value, exponent) => Math.sign(value) * Math.abs(value) ** exponent;
const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeBand(width, profile) {
  const section = [];
  const points = new Float32Array(segments * slices * 6);
  const indices = new Uint16Array(segments * slices * 6);
  for (let side = 0; side < slices; side++) {
    const angle = 2 * Math.PI * side / slices;
    const c = Math.cos(angle), s = Math.sin(angle);
    const domed = profile === 'rounded' && c > 0;
    // The softer exterior has an elliptical crown. The inner bore has rounded shoulders.
    const exponent = domed ? 1.1 : 0.37;
    const r = 9.85 + (domed ? 1.2 : 0.85) * signedPower(c, exponent);
    section.push({ r, z: width / 2 * signedPower(s, exponent) });
  }
  for (let arc = 0; arc < segments; arc++) {
    const angle = 2 * Math.PI * arc / segments;
    const x = Math.cos(angle), y = Math.sin(angle);
    for (let side = 0; side < slices; side++) {
      const i = arc * slices + side;
      const j = (side + 1) % slices;
      const nextArc = (arc + 1) % segments * slices;
      const previous = section[(side + slices - 1) % slices];
      const next = section[j];
      const radial = next.z - previous.z, axial = previous.r - next.r;
      const length = Math.hypot(radial, axial);
      const { r, z } = section[side];
      points.set([x * r, y * r, z, x * radial / length, y * radial / length, axial / length], i * 6);
      indices.set([i, nextArc + side, nextArc + j, i, nextArc + j, arc * slices + j], i * 6);
    }
  }
  return { points, indices, vertices: new Float32Array(points.length) };
}

// A diffuse paper floor, two softboxes and a dark card reflected in the polished metal.
function studioLight(x, y, z) {
  let exposure = 0.24 + 0.17 * y + 0.46 * smooth(-0.18, -0.81, y);
  const flag = smooth(-0.33, -0.18, y) * (1 - smooth(0.10, 0.29, y));
  exposure *= 1 - 0.80 * flag;
  const softbox = smooth(0.24, 0.42, -0.82*x + 0.38*y + 0.43*z);
  exposure += softbox * (0.28 + 1.28 * smooth(-0.05, 0.36, y)) * (0.72 + 0.28*z);
  const strip = smooth(0.62, 0.73, 0.81*x + 0.31*y - 0.50*z);
  exposure += 1.75 * strip * (0.80 + 0.20 * y);
  // A reflecting card beside the camera gives the near edge a thin, bright contour.
  const edge = smooth(0.53, 0.58, z) * (1 - smooth(0.63, 0.74, z));
  exposure += 0.48 * edge * smooth(-0.55, 0.25, x);
  return Math.max(0.045, exposure);
}
function displayChannel(linear) {
  // Filmic compression rolls a bright softbox toward the color of the light.
  const numerator = linear * (2.51 * linear + 0.03);
  const denominator = linear * (2.43 * linear + 0.59) + 0.14;
  return Math.sqrt(clamp(numerator / denominator, 0, 1));
}
function pose(mesh, material, yaw, tilt) {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  // Compose three rotations once per frame for both positions and surface normals.
  const xx = cr * cy, xy = cr * sy * st - sr * ct, xz = cr * sy * ct + sr * st;
  const yx = sr * cy, yy = sr * sy * st + cr * ct, yz = sr * sy * ct - cr * st;
  const zx = -sy, zy = cy * st, zz = cy * ct;
  const reflectance = material === 'gold' ? [0.98, 0.56, 0.21] : [0.88, 0.90, 0.94];
  const { points, vertices } = mesh;
  let footX = 0, footY = Infinity;
  for (let i = 0; i < points.length; i += 6) {
    const x = points[i], y = points[i + 1], z = points[i + 2];
    const nx = points[i + 3], ny = points[i + 4], nz = points[i + 5];
    const u = xx * nx + xy * ny + xz * nz;
    const v = yx * nx + yy * ny + yz * nz;
    const w = zx * nx + zy * ny + zz * nz;
    vertices[i] = xx * x + xy * y + xz * z;
    vertices[i + 1] = yx * x + yy * y + yz * z;
    vertices[i + 2] = zx * x + zy * y + zz * z;
    if (vertices[i + 1] < footY) {
      footY = vertices[i + 1];
      footX = vertices[i];
    }

    const inside = clamp(-(nx * x + ny * y) / 9, 0, 1);
    const light = studioLight(2 * w * u, 2 * w * v, 2 * w * w - 1) * (1 - 0.39 * inside);
    const fresnel = (1 - clamp(w, 0, 1)) ** 5;
    for (let channel = 0; channel < 3; channel++) {
      const base = reflectance[channel];
      vertices[i + 3 + channel] = displayChannel(light * (base + (1 - base) * fresnel));
    }
  }
  return { footX, footY };
}

function gpuLayer() {
  const layer = document.createElement('canvas');
  let gl;
  try {
    gl = layer.getContext('webgl', { antialias: true, alpha: true, depth: true });
  } catch {
    return null;
  }
  if (!gl) return null;
  const program = gl.createProgram();
  const vertexShader = `
    attribute vec3 point;
    attribute vec3 tint;
    uniform vec3 frame;
    varying vec3 color;
    void main() {
      vec2 position = point.xy * frame.xy + vec2(0.0, frame.z);
      gl_Position = vec4(position, -point.z / 32.0, 1.0);
      color = tint;
    }`;
  const fragmentShader = `
    precision mediump float;
    varying vec3 color;
    void main() {
      gl_FragColor = vec4(color, 1.0);
    }`;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertices = gl.createBuffer(), triangles = gl.createBuffer();
  const frame = gl.getUniformLocation(program, 'frame');
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  for (const [name, offset] of [['point', 0], ['tint', 12]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  let elements = null;
  return {
    draw(ctx, mesh, width, height, scale, centerY) {
      if (gl.isContextLost()) return false;
      if (layer.width !== width || layer.height !== height) {
        layer.width = width;
        layer.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
      if (elements !== mesh.indices) {
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
        elements = mesh.indices;
      }
      gl.uniform3f(frame, 2 * scale / width, 2 * scale / height, 1 - 2 * centerY / height);
      gl.drawElements(gl.TRIANGLES, elements.length, gl.UNSIGNED_SHORT, 0);
      ctx.drawImage(layer, 0, 0);
      return true;
    },
    destroy() {
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(triangles);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

// Rasterize the same triangles when WebGL is unavailable. Depth testing keeps the inside wall
// and opening correct at every angle, including when a touch drag turns the ring edge-on.
function drawSoftware(ctx, mesh, width, height, scale, centerY) {
  const ratio = Math.min(1, 880 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const raster = layer.getContext('2d');
  const bitmap = raster.createImageData(w, h);
  const depth = new Float32Array(w * h).fill(-Infinity);
  const { vertices, indices } = mesh;
  const screen = new Float32Array(vertices.length / 3);
  for (let i = 0, j = 0; i < vertices.length; i += 6, j += 2) {
    screen[j] = (width / 2 + vertices[i] * scale) * ratio;
    screen[j + 1] = (centerY - vertices[i + 1] * scale) * ratio;
  }

  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t], b = indices[t + 1], c = indices[t + 2];
    const ax = screen[a * 2], ay = screen[a * 2 + 1];
    const bx = screen[b * 2], by = screen[b * 2 + 1];
    const cx = screen[c * 2], cy = screen[c * 2 + 1];
    const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(area) < 0.0001) continue;

    const left = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const right = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const top = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const bottom = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    const va = a * 6, vb = b * 6, vc = c * 6;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        // Barycentric weights interpolate depth and metal color at this pixel center.
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const weightA = ((by - cy) * dx + (cx - bx) * dy) / area;
        const weightB = ((cy - ay) * dx + (ax - cx) * dy) / area;
        const weightC = 1 - weightA - weightB;
        if (Math.min(weightA, weightB, weightC) < 0) continue;

        const pixel = y * w + x;
        const z = weightA * vertices[va + 2] + weightB * vertices[vb + 2] + weightC * vertices[vc + 2];
        if (z <= depth[pixel]) continue;
        depth[pixel] = z;
        for (let channel = 0; channel < 3; channel++) {
          const offset = 3 + channel;
          const color = weightA * vertices[va + offset] + weightB * vertices[vb + offset] + weightC * vertices[vc + offset];
          bitmap.data[pixel * 4 + channel] = 255 * color;
        }
        bitmap.data[pixel * 4 + 3] = 255;
      }
    }
  }
  raster.putImageData(bitmap, 0, 0);
  ctx.drawImage(layer, 0, 0, width, height);
}

function ground(ctx, width, height, footX, footY, scale) {
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#faf5e9');
  paper.addColorStop(0.62, '#f2eadd');
  paper.addColorStop(1, '#e7dece');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  function shadow(x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, 'rgba(65, 49, 33, ' + alpha + ')');
    shade.addColorStop(1, 'rgba(65, 49, 33, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  shadow(footX + 1.8 * scale, footY + 0.2 * scale, 9.1 * scale, 1.52 * scale, 0.21);
  shadow(footX + 0.25 * scale, footY, 3.1 * scale, 0.47 * scale, 0.24);
}

export function createBandRenderer(canvas, initial = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas drawing is unavailable.');
  const gpu = gpuLayer();
  let mesh, drag;
  let frame = 0, destroyed = false;
  let width = 5, profile = 'rounded', metal = 'gold';
  let yaw = 0, tilt = initialTilt;

  function draw() {
    frame = 0;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(box.width, box.height));
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(w * 0.36 / 11, h * 0.43 / 11);
    const centerY = h * 0.48;
    const { footX, footY } = pose(mesh, metal, yaw, tilt);
    ground(ctx, w, h, w / 2 + footX * scale, centerY - footY * scale, scale);
    if (gpu?.draw(ctx, mesh, w, h, scale, centerY)) {
      canvas.dataset.renderer = 'webgl';
    } else {
      drawSoftware(ctx, mesh, w, h, scale, centerY);
      canvas.dataset.renderer = 'canvas2d';
    }
  }

  function redraw() {
    if (!destroyed && !frame) frame = requestAnimationFrame(draw);
  }

  function set(options = {}) {
    const nextWidth = Number.isFinite(options.width) ? clamp(options.width, 2, 8) : width;
    const nextProfile = ['flat', 'rounded'].includes(options.profile) ? options.profile : profile;
    if (!mesh || nextWidth !== width || nextProfile !== profile) {
      mesh = makeBand(nextWidth, nextProfile);
    }
    width = nextWidth;
    profile = nextProfile;
    if (['gold', 'silver'].includes(options.metal)) metal = options.metal;
    redraw();
  }

  function rotate(degrees) {
    if (!Number.isFinite(degrees)) return;
    yaw += degrees * radians;
    redraw();
  }

  function reset() {
    yaw = 0;
    tilt = initialTilt;
    redraw();
  }

  function down(event) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    yaw += (event.clientX - drag.x) * 0.012;
    tilt = clamp(tilt + (event.clientY - drag.y) * 0.012, -Math.PI / 2, Math.PI / 2);
    drag.x = event.clientX;
    drag.y = event.clientY;
    redraw();
  }

  function end(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  const listeners = { pointerdown: down, pointermove: move, pointerup: end, pointercancel: end, lostpointercapture: end };
  for (const [event, handler] of Object.entries(listeners)) canvas.addEventListener(event, handler);
  const observer = new ResizeObserver(redraw);
  observer.observe(canvas);
  set(initial);

  function destroy() {
    destroyed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    for (const [event, handler] of Object.entries(listeners)) canvas.removeEventListener(event, handler);
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    gpu?.destroy();
  }
  return { set, rotate, reset, destroy };
}
