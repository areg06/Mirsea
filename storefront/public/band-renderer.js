import { createRingGeometry } from './ring-geometry.js';

const radians = Math.PI / 180;
const initialTilt = 52 * radians;
const roll = 17 * radians;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function smooth(low, high, value) {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

// An ivory sweep, a dark flag and two large rectangular lights. The near boxes move
// slightly across the reflection with the point on the surface as they do on a real set.
function studioLight(x, y, z) {
  const bounce = .15 + .37 * smooth(.08, -.72, y);
  const flag = smooth(-.35, -.19, y) * (1 - smooth(.06, .30, y));
  const diffuser = .17 + .83 * smooth(-.32, .36, x + .36*y - .54*z);
  const left = smooth(.25, .49, -.83*x + .47*y + .31*z) * (.24 + 1.25*smooth(-.23, .29, y)) * diffuser;
  const right = smooth(.66, .77, .85*x + .40*y - .35*z) * (1.25 + .44*y);
  const rim = smooth(.47, .55, z) * (1 - smooth(.63, .79, z)) * smooth(-.45, .28, x);
  return Math.max(.025, bounce * (1 - .84*flag) + left + right + .52*rim);
}
function displayChannel(light) {
  const value = Math.max(0, light);
  return Math.sqrt(clamp(value * (2.51 * value + .03) / (value * (2.43 * value + .59) + .14), 0, 1));
}

function renderMesh(design) {
  const geometry = createRingGeometry(design);
  // Sample the pavilion direction below each triangular cut. It is used to
  // approximate internal reflection through the real, separately shaded crown facets.
  const pavilion = new Float32Array(geometry.materials.length * 2);
  const {materials, positions, indices} = geometry;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (!materials[a]) continue;
    const x = positions[a*3] + positions[b*3] + positions[c*3];
    const z = positions[a*3+2] + positions[b*3+2] + positions[c*3+2];
    const angle = Math.round(Math.atan2(z, x) * 8 / Math.PI) * Math.PI / 8;
    for (const vertex of [a,b,c]) {
      pavilion[2*vertex] = Math.cos(angle); pavilion[2*vertex+1] = Math.sin(angle);
    }
  }
  return {...geometry, pavilion, vertices: new Float32Array(positions.length * 2)};
}

const metals = {gold: [1.02, .53, .15], silver: [.82, .87, .94]};
const gemstones = {clear: [.78, .88, 1.0], green: [.004, .20, .062], blue: [.009, .058, .43]};
function pose(mesh, design, yaw, tilt) {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const xx = cr * cy, xy = cr * sy * st - sr * ct, xz = cr * sy * ct + sr * st;
  const yx = sr * cy, yy = sr * sy * st + cr * ct, yz = sr * sy * ct - cr * st;
  const zx = -sy, zy = cy * st, zz = cy * ct;
  const tint = metals[design.metal], gem = gemstones[design.stone] || gemstones.clear;
  const satin = design.finish === 'satin';
  const {positions, normals, vertices, materials, pavilion} = mesh;
  let footX = 0, footY = Infinity;
  for (let j = 0, i = 0; j < materials.length; j++, i += 6) {
    const k = j*3, x = positions[k], y = positions[k+1], z = positions[k+2];
    const nx = normals[k], ny = normals[k+1], nz = normals[k+2];
    const u = xx*nx + xy*ny + xz*nz, v = yx*nx + yy*ny + yz*nz, w = zx*nx + zy*ny + zz*nz;
    const px = xx*x + xy*y + xz*z, py = yx*x + yy*y + yz*z;
    vertices[i] = px; vertices[i+1] = py; vertices[i+2] = zx*x + zy*y + zz*z;
    if (py < footY) { footY = py; footX = px; }
    const rx = 2*w*u + .042*px, ry = 2*w*v + .023*py, rz = 2*w*w - 1;
    const front = studioLight(rx, ry, rz);
    const grazing = (1 - clamp(w, 0, 1)) ** 5;
    if (materials[j]) {
      // Follow light into the crown (Snell's law), off one pavilion facet and back to the set.
      const eta = .47, cos = clamp(w, 0, 1);
      const refract = eta * cos - Math.sqrt(1 - eta*eta*(1 - cos*cos));
      const tx = -eta*zx + refract*nx, ty = -eta*zy + refract*ny, tz = -eta*zz + refract*nz;
      const hx = .72*pavilion[2*j], hy = -.694, hz = .72*pavilion[2*j+1];
      const dot = 2*(tx*hx + ty*hy + tz*hz);
      const dx = tx-dot*hx, dy = ty-dot*hy, dz = tz-dot*hz;
      const returnLight = studioLight(xx*dx+xy*dy+xz*dz, yx*dx+yy*dy+yz*dz, zx*dx+zy*dy+zz*dz);
      const fire = .040 + 1.38 * returnLight ** 1.5;
      const strip = smooth(.985, .998, .24*(2*w*u) + .85*(2*w*v) + .47*rz);
      const edgeLight = smooth(.986, .998, -.60*(2*w*u) + .77*(2*w*v) - .21*rz);
      const whiteReflection = design.stone === 'clear' ? .105 : .025;
      const sheen = (whiteReflection + .43*grazing)*front + .90*strip + .45*edgeLight;
      for (let c = 0; c < 3; c++) vertices[i+3+c] = displayChannel(gem[c]*fire + sheen);
    } else {
      const bore = clamp(-(nx*x + ny*y)/9, 0, 1);
      let light = front;
      if (satin) {
        // Broaden the reflection across the grain and soften the dark card on a satin finish.
        const broad = studioLight(rx+.32, ry+.22, rz) + studioLight(rx-.32, ry-.22, rz);
        light = .065 + .25*front + .19*broad + .11*Math.max(0, .38*u+.80*v+.44*w);
      }
      const occlusion = 1 - (satin ? .53 : .34)*bore;
      for (let c = 0; c < 3; c++) {
        const reflectance = tint[c] + (1-tint[c])*grazing;
        vertices[i+3+c] = displayChannel(light*reflectance*occlusion);
      }
    }
  }
  return {footX, footY};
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
  const ratio = Math.min(1.45, 980 / Math.max(width, height));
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
  paper.addColorStop(0, '#faf7ef');
  paper.addColorStop(0.57, '#efe9dc');
  paper.addColorStop(1, '#ddd4c2');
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
  const design = {width: 5, profile: 'rounded', metal: 'gold', style: 'band', finish: 'polished', stone: 'clear', relief: null};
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
    const scale = Math.min(w * 0.36 / 11, h * 0.39 / 11);
    const centerY = h * 0.515;
    const { footX, footY } = pose(mesh, design, yaw, tilt);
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
    const width = Number.isFinite(options.width) ? clamp(options.width, 2, 8) : design.width;
    const profile = ['flat','rounded'].includes(options.profile) ? options.profile : design.profile;
    const style = ['band','signet','solitaire'].includes(options.style) ? options.style : design.style;
    let relief = null;
    if (style === 'signet') {
      relief = 'relief' in options || 'style' in options ? options.relief ?? null : design.relief;
    }
    const rebuild = !mesh || width !== design.width || profile !== design.profile || style !== design.style || relief !== design.relief;
    Object.assign(design, {width, profile, style, relief});
    if (['gold','silver'].includes(options.metal)) design.metal = options.metal;
    if (['polished','satin'].includes(options.finish)) design.finish = options.finish;
    if (['clear','green','blue'].includes(options.stone)) design.stone = options.stone;
    if (rebuild) mesh = renderMesh(design);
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
