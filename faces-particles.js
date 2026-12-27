/**
 * Faces Particles — WebGL2 particle-cloud portrait morphing engine
 * Adapted for seamless hero-section embedding (non-blocking scroll,
 * IntersectionObserver pause/resume, programmatic controls, auto-cycle).
 */
(() => {
  'use strict';

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (v, n) => ((v % n) + n) % n;

  const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`[QPC] Failed to load image: ${src}`));
    img.src = src;
  });

  function sample(img, count, size, order) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    const { data } = ctx.getImageData(0, 0, size, size);

    const lum = new Float32Array(size * size);
    const sum = new Float64Array(size * size);
    let total = 0;
    for (let i = 0; i < lum.length; i++) {
      lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
      total += Math.max(0, lum[i] - 0.05) ** 0.7;
      sum[i] = total;
    }

    const picked = [];
    for (let n = 0; n < count; n++) {
      const pick = Math.random() * total;
      let lo = 0;
      let hi = sum.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sum[mid] < pick) lo = mid + 1;
        else hi = mid;
      }
      picked.push([
        ((lo % size) + Math.random()) / size * 2 - 1,
        1 - (Math.floor(lo / size) + Math.random()) / size * 2,
        lum[lo],
      ]);
    }

    const row = Math.ceil(Math.sqrt(count));
    picked.sort((a, b) => b[1] - a[1]);
    const points = new Float32Array(count * 3);
    for (let start = 0; start < count; start += row) {
      picked
        .slice(start, start + row)
        .sort((a, b) => a[0] - b[0])
        .forEach((point, i) => points.set(point, order[start + i] * 3));
    }
    return points;
  }

  function loadFaces({ dir = 'img/', el, count = 100000, size = 400 } = {}) {
    const root = el || document.querySelector('.qpc-faces-particles');
    if (!root) return Promise.reject(new Error('[QPC] Missing .qpc-faces-particles'));

    const members = [...root.querySelectorAll('.qpc-faces-particles__member')];
    const order = Uint32Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    return Promise.all(
      members.map((member) =>
        loadImage(dir + member.dataset.img).then((img) => ({
          el: member,
          name: member.querySelector('.qpc-faces-particles__name')?.textContent?.trim() || '',
          role: member.querySelector('.qpc-faces-particles__role')?.textContent?.trim() || '',
          points: sample(img, count, size, order),
        }))
      )
    ).then((faces) => ({ el: root, faces, count }));
  }

  function splitChars(line) {
    const text = line.textContent.trim();
    const label = document.createElement('span');
    label.className = 'qpc-faces-particles__label';
    label.textContent = text;
    line.replaceChildren(label);

    const chars = [];
    text.split(' ').forEach((word) => {
      const mask = document.createElement('span');
      mask.className = 'qpc-faces-particles__word';
      mask.setAttribute('aria-hidden', 'true');
      [...word].forEach((letter) => {
        const char = document.createElement('span');
        char.className = 'qpc-faces-particles__char';
        char.textContent = letter;
        mask.append(char);
        chars.push(char);
      });
      line.append(mask, ' ');
    });
    return chars;
  }

  function createTextReveal(member) {
    const lines = [...member.querySelectorAll('.qpc-faces-particles__name, .qpc-faces-particles__role')].map(splitChars);
    const chars = lines.flat();
    gsap.set(chars, { yPercent: 110 });

    return {
      show(instant) {
        gsap.killTweensOf(chars);
        gsap.set(member, { autoAlpha: 1 });
        if (instant) return gsap.set(chars, { yPercent: 0 });
        lines.forEach((line, i) =>
          gsap.fromTo(
            line,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 0.9,
              ease: 'power4.out',
              stagger: { amount: 0.45 },
              delay: i * 0.16,
            }
          )
        );
      },
      hide(instant) {
        gsap.killTweensOf(chars);
        if (instant) return gsap.set(member, { autoAlpha: 0 });
        gsap.to(chars, {
          yPercent: -110,
          duration: 0.32,
          ease: 'power2.in',
          stagger: { amount: 0.1 },
          onComplete: () => gsap.set(member, { autoAlpha: 0 }),
        });
      },
    };
  }

  const POS = 0;
  const VEL = 1;
  const FROM = 2;
  const TO = 3;
  const SEED = 4;
  const STRIDE = 7 * 4;

  const VERT_UPDATE = `#version 300 es
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 2) in vec3 aFrom;
layout(location = 3) in vec3 aTo;
layout(location = 4) in vec4 aSeed;
uniform float uT;
uniform float uTime;
uniform float uStep;
uniform float uSnap;
uniform vec3 uPointer;
uniform vec2 uPointerVel;
uniform vec3 uBurst;
uniform float uDrift;
out vec4 vPos;
out vec3 vVel;

vec3 flow(vec3 p) {
  return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x)) * .5;
}

void main() {
  float delay = (.5 - aFrom.y * .5) * .55 + aSeed.x * .25;
  vec3 face = uT > delay ? aTo : aFrom;
  vec3 target = vec3(face.xy, 0.);
  float beat = uTime * (.5 + aSeed.x * .7) + aSeed.w * 6.2832;
  target.xy += vec2(sin(beat), cos(beat * .83 + aSeed.y * 6.2832)) * uDrift * (.4 + aSeed.z * .6);

  vec3 pos = aPos.xyz;
  vec3 toTarget = target - pos;
  float dist = length(toTarget);

  vec3 speed = toTarget / max(dist, 1e-5) * min(dist, 1.) * .038 * (.6 + aSeed.y * .35);
  vec3 carry = aVel * (.6 + aSeed.z * .05) * flow(pos * 1.7) * 1.2;
  vec3 push = carry + speed;

  vec3 wiggle = flow(pos * 2.3 + uTime * .9 + aSeed.w * 6.) * .55 * smoothstep(0., .06, dist);
  vec3 vel = normalize(normalize(push + 1e-6) + wiggle) * length(push);

  vec2 away = pos.xy - uPointer.xy;
  float near = smoothstep(.16, 0., length(away)) * uPointer.z;
  vel.xy += (normalize(away + 1e-5) * .0009 + uPointerVel * .06) * near;

  vec2 out2 = pos.xy - uBurst.xy;
  float blast = uBurst.z * exp(-dot(out2, out2) * 2.5) * (.3 + aSeed.y * 1.2);
  vel += vec3(normalize(out2 + 1e-5), aSeed.z - .5) * blast;

  vPos = vec4(pos + vel * uStep, mix(aPos.w, face.z, min(1., .08 * uStep)));
  vVel = vel;

  if (uSnap > .5) {
    vPos = vec4(target, face.z);
    vVel = vec3(0.);
  }
}`;

  const FRAG_NONE = `#version 300 es
precision mediump float;
void main() {}`;

  const VERT_PARTICLES = `#version 300 es
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 4) in vec4 aSeed;
uniform float uSize;
uniform float uAlpha;
uniform vec2 uScale;
uniform float uOffsetY;
out vec3 vColor;

const vec3 REST = vec3(1., .96, .92);
const vec3 RGB[3] = vec3[3](vec3(1., .12, .18), vec3(0.0, 0.66, 1.0), vec3(1.0, 0.98, 0.0));

void main() {
  float persp = 1. / (1. - aPos.z * .4);
  gl_Position = vec4(aPos.xy * persp * uScale + vec2(0., uOffsetY), 0., 1.);

  float speed = clamp(length(aVel) * 170., 0., 1.);
  speed *= speed;
  float lum = aPos.w;
  gl_PointSize = uSize * (.55 + aSeed.x * .9) * persp * (1. + speed * aSeed.w * 1.2);
  vec3 color = mix(REST, RGB[int(aSeed.z * 2.999)], speed);
  vColor = color * (.06 + .94 * lum * lum) * uAlpha * (1. + speed * .5);
}`;

  const FRAG_PARTICLES = `#version 300 es
precision mediump float;
in vec3 vColor;
out vec4 color;
void main() {
  float d = length(gl_PointCoord - .5);
  color = vec4(vColor * smoothstep(.5, .32, d), 1.);
}`;

  const VERT_SCREEN = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2. - 1., 0., 1.);
}`;

  const FRAG_FINAL = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform float uShift;
uniform float uWarp;
uniform float uTime;
uniform float uAspect;
uniform vec3 uGround;
uniform vec3 uPointer;
uniform vec2 uPointerVel;
uniform float uGrain;
uniform float uGrainColor;
out vec4 color;

vec3 hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

vec3 split(vec2 uv, vec2 offset) {
  return vec3(texture(uScene, uv + offset).r, texture(uScene, uv).g, texture(uScene, uv - offset).b);
}

void main() {
  vec2 d = vUv - .5;
  vec3 c = uGround * (1.5 - .5 * smoothstep(0., .72, length(d)));

  vec2 uv = vUv;
  uv.x += sin(vUv.y * 26. + uTime * 5.) * sin(vUv.y * 7. - uTime * 3.) * .006 * uWarp;

  float a = uTime * .25;
  vec2 offset = vec2(cos(a), sin(a)) * uShift * (.6 + dot(d, d) * 5.);

  vec2 fromPointer = (vUv - uPointer.xy) * vec2(uAspect, 1.);
  offset += uPointerVel * uPointer.z * exp(-dot(fromPointer, fromPointer) * 40.);

  c += split(uv, offset);

  vec3 n = hash(vec3(gl_FragCoord.xy, mod(floor(uTime * 24.), 997.))) - .5;
  c += mix(vec3(n.x), n, uGrainColor) * uGrain;
  color = vec4(c, 1.);
}`;

  function createProgram(gl, vert, frag, varyings) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    if (varyings) gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

    program.u = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i);
      program.u[name] = gl.getUniformLocation(program, name);
    }
    return program;
  }

  function createFacesParticles({
    el,
    faces,
    count,
    distortion = 1.5,
    speed = 2,
    hover = 0.5,
    burst: burstForce = 1,
    size = 1,
    grain = 2.4,
    grainColor = 1,
    drift = 1,
    offsetY = 0.06,
    gentleStart = false,
    deferLoop = false,
    background,
    autoCycleMs = 5500,
    onChange,
  } = {}) {
    const canvas = el.querySelector('.qpc-faces-particles__stage');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('[QPC] WebGL2 is not available');

    if (background) el.style.setProperty('--ground', background);
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    pixel.fillStyle = getComputedStyle(el).backgroundColor;
    pixel.fillRect(0, 0, 1, 1);
    const ground = [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);

    const update = createProgram(gl, VERT_UPDATE, FRAG_NONE, ['vPos', 'vVel']);
    const particles = createProgram(gl, VERT_PARTICLES, FRAG_PARTICLES);
    const final = createProgram(gl, VERT_SCREEN, FRAG_FINAL);

    const buffer = (data, usage = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return b;
    };
    const attribute = (location, attrSize, stride = 0, offset = 0) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, attrSize, gl.FLOAT, false, stride, offset);
    };

    const start = new Float32Array(count * 7);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      // Gentle calm cloud during ASCII loader handoff so the portrait forms elegantly;
      // interactive click-to-burst and hover ripple remain full-strength.
      const r = gentleStart ? (0.10 + Math.random() * 0.42) : (1.15 + Math.random() * 1.45);
      const lumStart = gentleStart ? (0.32 + Math.random() * 0.38) : 0.5;
      start.set([Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * (gentleStart ? 0.22 : 1), lumStart], i * 7);
    }

    const seeds = buffer(Float32Array.from({ length: count * 4 }, Math.random));
    const targets = faces.map((face) => buffer(face.points));
    const states = [0, 1].map(() => {
      const state = { buffer: buffer(start, gl.DYNAMIC_COPY), update: gl.createVertexArray(), draw: gl.createVertexArray() };
      [state.update, state.draw].forEach((vao) => {
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer);
        attribute(POS, 4, STRIDE, 0);
        attribute(VEL, 3, STRIDE, 16);
        gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
        attribute(SEED, 4);
      });
      return state;
    });
    const screen = gl.createVertexArray();
    let read = 0;

    let pair = -1;
    const bindPair = (from) => {
      if (from === pair) return;
      pair = from;
      states.forEach((state) => {
        gl.bindVertexArray(state.update);
        [from, (from + 1) % faces.length].forEach((face, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, targets[face]);
          attribute(FROM + i, 3);
        });
      });
    };

    const scene = { fbo: gl.createFramebuffer(), tex: gl.createTexture() };
    gl.bindTexture(gl.TEXTURE_2D, scene.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.tex, 0);

    let side = 0;
    let drawn = count;
    let dirty = true;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, el.clientWidth);
      const ch = Math.max(1, el.clientHeight);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      // Slightly boost portrait visual presence (~12–15%) while preserving framing margins
      side = Math.min(canvas.width * 1.24, canvas.height * 1.28);
      drawn = Math.round(count * (cw < 768 ? 0.6 : 1));
      dirty = true;
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let settled = 0;
    let p = 0;
    let active = -1;
    let autoTimer = 0;

    const resetAutoCycle = () => {
      clearInterval(autoTimer);
      if (autoCycleMs > 0 && !reduce.matches) {
        autoTimer = setInterval(() => {
          if (visible && !document.hidden) step(1);
        }, autoCycleMs);
      }
    };

    const step = (dir) => {
      settled += dir;
      dirty = true;
      resetAutoCycle();
    };

    const goTo = (targetIdx) => {
      const normalized = wrap(targetIdx, faces.length);
      const current = wrap(Math.round(settled), faces.length);
      let diff = normalized - current;
      if (diff > faces.length / 2) diff -= faces.length;
      if (diff < -faces.length / 2) diff += faces.length;
      if (diff !== 0) {
        settled += diff;
        dirty = true;
      }
      resetAutoCycle();
    };

    // Horizontal keyboard navigation only (never hijacks page vertical scroll or Space)
    const onKeyDown = (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (!visible) return;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKeyDown);

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, force: 0, over: false };
    const burst = { x: 0, y: 0, force: 0 };
    let down = null;

    const locate = (e) => {
      const box = el.getBoundingClientRect();
      return [(e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2];
    };

    const onPointerMove = (e) => {
      const [x, y] = locate(e);
      if (pointer.over) {
        pointer.vx += x - pointer.x;
        pointer.vy += y - pointer.y;
      }
      Object.assign(pointer, { x, y, over: true });
    };

    const onPointerDown = (e) => {
      const [x, y] = locate(e);
      Object.assign(pointer, { x, y, over: true });
      down = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    };

    const onPointerUp = (e) => {
      if (e.pointerType === 'touch') pointer.over = false;
      const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.time < 500;
      down = null;
      if (!tap || !burstForce || reduce.matches || e.target.closest('button, a')) return;
      Object.assign(burst, { x: pointer.x, y: pointer.y, force: 1 });
      resetAutoCycle();
    };

    const onPointerLeave = () => {
      pointer.over = false;
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('pointercancel', onPointerLeave);

    const draw = (time, dt) => {
      const from = Math.floor(p);
      const t = p - from;
      const still = reduce.matches;
      const w = canvas.width;
      const h = canvas.height;
      const scaleX = side / w;
      const scaleY = side / h;

      const write = 1 - read;
      bindPair(wrap(from, faces.length));
      gl.useProgram(update);
      gl.bindVertexArray(states[read].update);
      gl.uniform1f(update.u.uT, t);
      gl.uniform1f(update.u.uTime, time);
      gl.uniform1f(update.u.uStep, Math.min(dt * 60, 2));
      gl.uniform1f(update.u.uSnap, still ? 1 : 0);
      gl.uniform3f(update.u.uPointer, pointer.x / scaleX, (pointer.y - offsetY) / scaleY, pointer.force * hover);
      gl.uniform2f(update.u.uPointerVel, pointer.vx / scaleX, pointer.vy / scaleY);
      gl.uniform3f(update.u.uBurst, burst.x / scaleX, (burst.y - offsetY) / scaleY, burst.force * 0.03 * burstForce);
      gl.uniform1f(update.u.uDrift, still ? 0 : drift * 0.004);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[write].buffer);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, drawn);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      read = write;

      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(particles);
      gl.bindVertexArray(states[read].draw);
      gl.uniform1f(particles.u.uSize, (side / 520) * size);
      gl.uniform1f(particles.u.uAlpha, (0.5 * 100000) / drawn / (size * size));
      gl.uniform2f(particles.u.uScale, scaleX, scaleY);
      gl.uniform1f(particles.u.uOffsetY, offsetY);
      gl.drawArrays(gl.POINTS, 0, drawn);
      gl.disable(gl.BLEND);

      const warp = still ? 0 : Math.max(Math.sin(t * Math.PI), burst.force);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(final);
      gl.bindVertexArray(screen);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.uniform1i(final.u.uScene, 0);
      gl.uniform1f(final.u.uShift, distortion * (0.0004 + warp * 0.009));
      gl.uniform1f(final.u.uWarp, distortion * warp);
      gl.uniform1f(final.u.uTime, time);
      gl.uniform1f(final.u.uAspect, w / h);
      gl.uniform3f(final.u.uGround, ...ground);
      gl.uniform3f(final.u.uPointer, pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5, pointer.force * hover);
      gl.uniform2f(final.u.uPointerVel, pointer.vx * distortion * 0.12, pointer.vy * distortion * 0.12);
      gl.uniform1f(final.u.uGrain, grain * 0.1);
      gl.uniform1f(final.u.uGrainColor, grainColor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const reveals = faces.map((face) => createTextReveal(face.el));

    let then = performance.now();
    let age = 0;
    let rafId = 0;
    let visible = true;
    let paused = Boolean(deferLoop);
    let destroyed = false;

    const frame = (now) => {
      if (destroyed || !visible || paused) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - then) / 1000, 0.1);
      then = now;
      age += dt;

      const before = p;
      const still = reduce.matches;
      if (still) {
        p = settled;
      } else {
        p += (settled - p) * (1 - Math.exp(-dt * speed));
        if (Math.abs(settled - p) < 0.0005) p = settled;
      }

      pointer.force += ((pointer.over && !still ? 1 : 0) - pointer.force) * (1 - Math.exp(-dt * 6));
      pointer.vx *= Math.exp(-dt * 9);
      pointer.vy *= Math.exp(-dt * 9);
      burst.force *= Math.exp(-dt * 9);

      const closest = Math.round(p);
      const next = (still || age > 1.8) && Math.abs(p - closest) < 0.08 ? wrap(closest, faces.length) : -1;
      if (next !== active) {
        reveals[active]?.hide(still);
        reveals[next]?.show(still);
        active = next;
        faces.forEach((face, i) => face.el.classList.toggle('is-active', i === active));
        if (next >= 0 && typeof onChange === 'function') onChange(next, faces[next]);
      }

      if (still) {
        if (dirty || p !== before) draw(0, 0);
      } else {
        draw(now / 1000, dt);
      }
      dirty = false;
    };

    const startLoop = () => {
      if (destroyed || rafId || !visible || paused || document.hidden) return;
      then = performance.now();
      rafId = requestAnimationFrame(frame);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && visible) startLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(el);

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
      },
      { threshold: 0.02 }
    );
    visibilityObserver.observe(el);

    resize();
    // Draw one warm frame immediately so WebGL2 shaders & textures are compiled in VRAM
    draw(0, 0.016);
    if (!paused) {
      startLoop();
      resetAutoCycle();
    }

    return {
      next: () => step(1),
      prev: () => step(-1),
      goTo,
      resume() {
        if (!paused || destroyed) return;
        paused = false;
        startLoop();
        resetAutoCycle();
      },
      getIndex: () => wrap(Math.round(settled), faces.length),
      count: faces.length,
      destroy() {
        destroyed = true;
        clearInterval(autoTimer);
        if (rafId) cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('keydown', onKeyDown);
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerdown', onPointerDown);
        el.removeEventListener('pointerup', onPointerUp);
        el.removeEventListener('pointerleave', onPointerLeave);
        el.removeEventListener('pointercancel', onPointerLeave);
      },
    };
  }

  window.QPC = { loadFaces, facesParticles: createFacesParticles };
})();
