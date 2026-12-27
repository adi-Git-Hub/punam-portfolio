/**
 * Cinematic ASCII Eyes Preloader — Real-Time Offscreen Canvas Edition
 *
 * Architecture & Optimizations:
 *   1. Single authoritative master timeline (`INTRO_TIMING`, 3600ms total) driven by `rAF`.
 *   2. Offscreen pre-rendered ASCII frame atlas: each unique 136×39 frame is rasterized
 *      ONCE into an offscreen canvas with 3-tier monochrome shading (#30303A / #9999A7 /
 *      #F0EFF5) and a baked soft elliptical vignette that blends all 4 edges into #09090D.
 *      During zoom, playback is a single GPU-accelerated `drawImage()` call (<0.5ms/frame)
 *      instead of ~3,000 vector `fillText()` rasterizations per frame.
 *   3. Logarithmic optical camera zoom anchored on the real pupil (0.745, 0.515).
 *   4. Multi-stop feathered radial dissolve (NO hard circular edge) + pre-allocated
 *      typed-array particle dust layer transitioning into the live WebGL2 portrait hero.
 *   5. Records real frame-pacing telemetry on `window.__asciiLoaderStats`.
 */

export const INTRO_TIMING = {
  eyesOpen:     [0, 950],     // Unchanged slow, graceful eyelid opening
  initialFocus: [950, 1350],  // Unchanged direct eye contact hold (400ms)
  lookLeft:     [1350, 1890], // ~35% slower, smooth gaze to viewer's left (540ms)
  leftHold:     [1890, 2450], // Calm pause holding left gaze (560ms)
  returnCenter: [2450, 2990], // ~35% slower, controlled return to center (540ms)
  preBlinkHold: [2990, 3170], // Subtle natural pause before blink (180ms)
  blink:        [3170, 3450], // Natural crisp blink (280ms: fast close, slower reopen)
  finalFocus:   [3450, 3930], // Direct eye contact + subtle push-in (480ms)
  pupilZoom:    [3930, 5230], // Unchanged 1300ms logarithmic optical zoom & hero handoff
};

const CONFIG = {
  dataUrl: './js/data/ascii-eyes-frames.json',
  sessionKey: 'mp_ascii_intro_seen',
  playOncePerSession: true,
  totalMs: INTRO_TIMING.pupilZoom[1],
  hardTimeoutMs: 7800,
  bg: '#09090d',
  inkShadow: '#30303a',
  inkMid: '#9999a7',
  inkBright: '#f0eff5',
  inkAccent: '#b8a1ff',
  desktopWidthFrac: 0.72, // 70–75vw
  tabletWidthFrac: 0.82,
  mobileWidthFrac: 0.94,
  atlasW: 1360,
  atlasH: 798,
  zoomStart: 1.06,
  zoomEnd: 16.5,
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const span = (t, [s, e]) => clamp01((t - s) / Math.max(1, e - s));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutQuint = (t) => 1 - (1 - t) ** 5;

/**
 * Eyelid opening aperture curve (`0–950ms`, equivalent to GSAP `sine.inOut`):
 *   0–150ms   almost closed while face structure softly emerges
 *   150–400ms upper eyelids gradually begin lifting
 *   400–750ms pupils and iris details progressively reveal
 *   750–950ms gentle settle into fully open position (no bounce/overshoot)
 */
const eyelidAperture = (tMs) => {
  if (tMs <= 0) return 0;
  if (tMs >= 950) return 1;
  if (tMs < 150) {
    return 0.08 * easeInOutSine(tMs / 150);
  }
  if (tMs < 400) {
    return 0.08 + 0.28 * easeInOutSine((tMs - 150) / 250);
  }
  if (tMs < 750) {
    return 0.36 + 0.50 * easeInOutSine((tMs - 400) / 350);
  }
  return 0.86 + 0.14 * easeInOutSine((tMs - 750) / 200);
};
// Smooth sine-cubic blend for continuous optical zoom velocity (no end snap)
const smoothZoomCurve = (u) => {
  const sine = 0.5 - 0.5 * Math.cos(Math.PI * u);
  return sine * 0.6 + easeInOutCubic(u) * 0.4;
};

/**
 * Continuous floating-point stage sampler — eliminates hard integer frame stepping.
 * Returns `{ idxA, idxB, mix }` with a crisp smoothstep transition window so
 * adjacent frames glide smoothly without lingering halfway (avoids pupil ghosting).
 */
function sampleStage(list, localT) {
  if (!list?.length) return { idxA: 0, idxB: 0, mix: 0 };
  if (list.length === 1) return { idxA: list[0], idxB: list[0], mix: 0 };
  const f = clamp01(localT) * (list.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(list.length - 1, i0 + 1);
  const frac = f - i0;
  return { idxA: list[i0], idxB: list[i1], mix: smoothstep(0.18, 0.82, frac) };
}

function shouldSkipLoader() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('intro')) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (CONFIG.playOncePerSession) {
    try {
      if (sessionStorage.getItem(CONFIG.sessionKey) === '1') return true;
    } catch {
      /* ignore storage access errors */
    }
  }
  return false;
}

function markSeen() {
  try {
    sessionStorage.setItem(CONFIG.sessionKey, '1');
  } catch {
    /* ignore */
  }
}

/**
 * Build a 3×10 pre-rasterized character sprite atlas (3 monochrome tiers × 10 ramp chars).
 * Baking an entire 136×39 frame then uses fast bitmap blits (~1ms) instead of
 * 5,304 CoreText `fillText()` calls (~40ms each!).
 */
function createGlyphAtlas(cw, ch, ramp) {
  const tw = Math.ceil(cw);
  const th = Math.ceil(ch);
  const fontPx = Math.min(ch * 0.94, cw * 1.48);
  const tiers = [CONFIG.inkShadow, CONFIG.inkMid, CONFIG.inkBright];
  const sheet = document.createElement('canvas');
  sheet.width = tw * ramp.length;
  sheet.height = th * tiers.length;
  const g = sheet.getContext('2d', { alpha: true });
  g.font = `500 ${fontPx.toFixed(2)}px "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let t = 0; t < tiers.length; t++) {
    g.fillStyle = tiers[t];
    for (let k = 1; k < ramp.length; k++) {
      g.fillText(ramp[k], k * tw + tw * 0.5, t * th + th * 0.5);
    }
  }
  return { sheet, tw, th };
}

function bakeFrameCanvas(grid, cols, rows, glyphAtlas, vignetteCanvas) {
  const off = document.createElement('canvas');
  off.width = CONFIG.atlasW;
  off.height = CONFIG.atlasH;
  const g = off.getContext('2d', { alpha: true });

  const cw = CONFIG.atlasW / cols;
  const ch = CONFIG.atlasH / rows;
  const { sheet, tw, th } = glyphAtlas;

  for (let r = 0; r < rows; r++) {
    const base = r * cols;
    const dy = r * ch;
    for (let c = 0; c < cols; c++) {
      const lvl = grid.charCodeAt(base + c) - 48;
      if (lvl <= 0) continue;
      const tier = lvl <= 2 ? 0 : lvl <= 5 ? 1 : 2;
      g.drawImage(sheet, lvl * tw, tier * th, tw, th, c * cw, dy, cw, ch);
    }
  }

  g.globalCompositeOperation = 'destination-in';
  g.drawImage(vignetteCanvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return off;
}

/**
 * Separable smoothstep edge falloff mask (Horizontal 11%, Vertical 13%).
 * Eliminates BOTH hard rectangular boundaries AND obvious oval cropping
 * while keeping full 100% contrast across both eyes, brows, and bridge.
 */
function createVignetteMask() {
  const vc = document.createElement('canvas');
  vc.width = CONFIG.atlasW;
  vc.height = CONFIG.atlasH;
  const g = vc.getContext('2d');
  const img = g.createImageData(vc.width, vc.height);
  const data = img.data;
  const w = vc.width;
  const h = vc.height;
  const featherX = 0.11;
  const featherY = 0.13;

  // Precompute 1D smoothstep ramps for instant creation (<2ms)
  const rx = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w;
    rx[x] = smoothstep(0, featherX, u) * smoothstep(0, featherX, 1 - u);
  }
  const ry = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    ry[y] = smoothstep(0, featherY, v) * smoothstep(0, featherY, 1 - v);
  }

  for (let y = 0; y < h; y++) {
    const ay = ry[y];
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      // Gentle separable power curve fades corners softly with zero oval silhouette
      const a = Math.pow(rx[x] * ay, 1.15);
      const o = rowOff + x * 4;
      data[o] = 255;
      data[o + 1] = 255;
      data[o + 2] = 255;
      data[o + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return vc;
}

/**
 * Lightweight pre-allocated draw-in reveal mask using deterministic `appear` grid
 * from `ascii_eyes.py` (used only during 0–450ms `eyesOpen`).
 */
function createRevealCanvas(cols, rows) {
  const rc = document.createElement('canvas');
  rc.width = cols;
  rc.height = rows;
  return rc;
}

export function runAsciiEyesLoader({ onHeroReady, onRevealStart, onComplete } = {}) {
  const existing = document.querySelector('[data-ascii-loader]');

  if (shouldSkipLoader()) {
    existing?.remove();
    document.documentElement.classList.remove('is-preloading');
    document.body.classList.remove('is-preloading');
    onHeroReady?.();
    onRevealStart?.();
    onComplete?.();
    return { active: false };
  }

  const overlay = existing || document.createElement('div');
  if (!existing) {
    overlay.className = 'ascii-loader';
    overlay.setAttribute('data-ascii-loader', '');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = '<canvas class="ascii-loader__canvas"></canvas>';
    document.body.prepend(overlay);
  }

  const canvas = overlay.querySelector('.ascii-loader__canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    overlay.remove();
    document.documentElement.classList.remove('is-preloading');
    document.body.classList.remove('is-preloading');
    onHeroReady?.();
    onRevealStart?.();
    onComplete?.();
    return { active: false };
  }

  let finished = false;
  let revealTriggered = false;
  let heroKickoffTriggered = false;
  let rafId = 0;
  let timeoutId = 0;
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Offscreen resources released explicitly on cleanup
  let atlas = [];
  let compCanvas = document.createElement('canvas');
  let compCtx = compCanvas.getContext('2d', { alpha: true });

  // Precomputed telemetry buffer
  const frameDeltas = [];
  let lastFrameAt = 0;
  let bootAt = performance.now();

  let updateBoxFn = null;
  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    compCanvas.width = canvas.width;
    compCanvas.height = canvas.height;
    updateBoxFn?.();
  };

  const cleanup = (reason = 'complete') => {
    if (finished) return;
    finished = true;
    markSeen();
    if (rafId) cancelAnimationFrame(rafId);
    clearTimeout(timeoutId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    overlay.removeEventListener('click', onSkip);

    // Record real measured frame-pacing stats
    if (frameDeltas.length > 0) {
      const sorted = [...frameDeltas].sort((a, b) => a - b);
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      window.__asciiLoaderStats = {
        reason,
        frames: sorted.length,
        totalDurationMs: Math.round(performance.now() - bootAt),
        avgFrameMs: Number((sum / sorted.length).toFixed(2)),
        p95FrameMs: Number(sorted[Math.floor(sorted.length * 0.95)].toFixed(2)),
        maxFrameMs: Number(sorted[sorted.length - 1].toFixed(2)),
      };
    }

    // Release temporary offscreen canvases
    atlas.length = 0;
    compCanvas.width = 0;
    compCanvas.height = 0;
    compCanvas = null;
    compCtx = null;

    document.documentElement.classList.remove('is-preloading');
    document.body.classList.remove('is-preloading');
    if (!heroKickoffTriggered) {
      heroKickoffTriggered = true;
      onHeroReady?.();
    }
    if (!revealTriggered) {
      revealTriggered = true;
      onRevealStart?.();
    }
    overlay.remove();
    onComplete?.();
  };

  const onSkip = () => cleanup('skip-tap');
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cleanup('skip-esc');
    }
  };

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', onKeyDown);
  overlay.addEventListener('click', onSkip);
  resize();

  // Fail-safe hard timeout: never trap a visitor behind the loader
  timeoutId = setTimeout(() => cleanup('timeout'), CONFIG.hardTimeoutMs);

  fetch(CONFIG.dataUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      if (finished) return;

      const { cols, rows, aspect, ramp, pupil, appear, stages, frames, seeds } = data;
      const vignetteCanvas = createVignetteMask();
      const revealCanvas = createRevealCanvas(cols, rows);
      const revealCtx = revealCanvas.getContext('2d');
      const revealImgData = revealCtx.createImageData(cols, rows);
      const totalCells = cols * rows;
      const appearArr = new Float32Array(totalCells);
      for (let i = 0; i < totalCells; i++) appearArr[i] = (appear.charCodeAt(i) - 48) / 9;

      // Pre-rasterize only the 3×10 character sprite sheet ONCE (~2ms);
      // bake each unique frame lazily on first request (zero boot freeze!)
      const glyphAtlas = createGlyphAtlas(CONFIG.atlasW / cols, CONFIG.atlasH / rows, ramp);
      atlas = new Array(frames.length).fill(null);
      const getFrameCanvas = (idx) => {
        if (!atlas[idx]) {
          atlas[idx] = bakeFrameCanvas(frames[idx], cols, rows, glyphAtlas, vignetteCanvas);
        }
        return atlas[idx];
      };
      // Warm only the opening frame immediately so eyes appear on frame 0
      getFrameCanvas(stages.eyesOpen[0]);

      // Pre-allocate typed arrays for the ASCII -> particle dust dissolve (zero per-frame alloc)
      const pCount = seeds.length;
      const pBaseX = new Float32Array(pCount);
      const pBaseY = new Float32Array(pCount);
      const pLvl = new Float32Array(pCount);
      const pDirX = new Float32Array(pCount);
      const pDirY = new Float32Array(pCount);
      const pSpeed = new Float32Array(pCount);
      const pSize = new Float32Array(pCount);

      for (let i = 0; i < pCount; i++) {
        const [sx, sy, lvl] = seeds[i];
        pBaseX[i] = sx;
        pBaseY[i] = sy;
        pLvl[i] = lvl;
        const dx = sx - pupil.x;
        const dy = sy - pupil.y;
        const d = Math.hypot(dx, dy) + 0.001;
        const h1 = Math.sin(i * 12.9898) * 43758.5453;
        const h2 = Math.sin(i * 78.233) * 24634.6345;
        const jx = (h1 - Math.floor(h1)) * 2 - 1;
        const jy = (h2 - Math.floor(h2)) * 2 - 1;
        pDirX[i] = dx / d + jx * 0.45;
        pDirY[i] = dy / d + jy * 0.45;
        pSpeed[i] = 0.65 + (h1 - Math.floor(h1)) * 1.15;
        pSize[i] = 1.1 + (lvl / 9) * 1.9;
      }

      // Compute responsive layout box once per resize (no per-frame DOM reads)
      let boxW = 0;
      let boxH = 0;
      let boxLeft = 0;
      let boxTop = 0;
      let pupilX = 0;
      let pupilY = 0;
      const updateBox = () => {
        const frac = vw >= 1024 ? CONFIG.desktopWidthFrac : vw >= 768 ? CONFIG.tabletWidthFrac : CONFIG.mobileWidthFrac;
        boxW = vw * frac;
        boxH = boxW / aspect;
        const maxH = vh * 0.78;
        if (boxH > maxH) {
          boxH = maxH;
          boxW = boxH * aspect;
        }
        boxLeft = (vw - boxW) * 0.5;
        boxTop = (vh - boxH) * 0.48;
        pupilX = boxLeft + pupil.x * boxW;
        pupilY = boxTop + pupil.y * boxH;
      };
      updateBoxFn = updateBox;
      updateBox();

      const startTime = performance.now();
      lastFrameAt = startTime;
      const logStart = Math.log(CONFIG.zoomStart);
      const logEnd = Math.log(CONFIG.zoomEnd);
      let lastRevealThreshold = -1;

      const updateRevealMask = (threshold) => {
        if (Math.abs(threshold - lastRevealThreshold) < 0.006) return;
        lastRevealThreshold = threshold;
        const buf = revealImgData.data;
        // Soft smoothstep band eliminates harsh binary popping on initial reveal
        const band = 0.28;
        for (let i = 0; i < totalCells; i++) {
          const val = appearArr[i];
          // Map deterministic cell threshold continuously into [0, 1] opacity
          const a = smoothstep(val - band, val + band * 0.15, threshold * (1 + band) - band * 0.25);
          const o = i * 4;
          buf[o] = 255;
          buf[o + 1] = 255;
          buf[o + 2] = 255;
          buf[o + 3] = Math.round(a * 255);
        }
        revealCtx.putImageData(revealImgData, 0, 0);
      };

      const render = (now) => {
        if (finished) return;

        const dt = now - lastFrameAt;
        if (dt > 0 && dt < 250) frameDeltas.push(dt);
        lastFrameAt = now;

        const elapsed = now - startTime;
        const t = Math.min(elapsed, CONFIG.totalMs);

        // Single authoritative timeline evaluation with continuous floating-point blending
        let sample = { idxA: stages.finalFocus[0], idxB: stages.finalFocus[0], mix: 0 };
        let eyeAlpha = 1;
        let revealThreshold = 1;
        let zoom = 1;
        let zoomU = 0;
        let dissolve = 0;
        let particleAlpha = 0;
        let veilAlpha = 1;
        let feathRadius = 0;

        if (t < INTRO_TIMING.eyesOpen[1]) {
          // 0–950ms: Independent brightness emergence vs. actual eyelid-opening aperture
          const u = span(t, INTRO_TIMING.eyesOpen);
          const aperture = eyelidAperture(t);
          // Sample real anatomical opening frames continuously via sine.inOut aperture
          sample = sampleStage(stages.eyesOpen, aperture);
          // ASCII character brightness & grid emergence settle smoothly ahead of iris reveal
          const lumU = clamp01(t / 580);
          const lumEased = easeInOutSine(lumU);
          revealThreshold = lerp(0.14, 1.0, lumEased);
          eyeAlpha = lerp(0.10, 1.0, easeOutCubic(clamp01(t / 460)));
          // Very gentle global calm breathing push as eyes awaken
          zoom = lerp(0.992, 1.0, easeInOutSine(u));
        } else if (t < INTRO_TIMING.initialFocus[1]) {
          // 950–1350ms: Hold direct eye contact
          sample = sampleStage(stages.initialFocus, span(t, INTRO_TIMING.initialFocus));
        } else if (t < INTRO_TIMING.lookLeft[1]) {
          // 1350–1890ms: Slower, controlled gaze toward viewer's left (sine.inOut)
          sample = sampleStage(stages.lookLeft, easeInOutSine(span(t, INTRO_TIMING.lookLeft)));
        } else if (t < INTRO_TIMING.leftHold[1]) {
          // 1890–2450ms: Calm pause holding left gaze
          sample = sampleStage(stages.leftHold, span(t, INTRO_TIMING.leftHold));
        } else if (t < INTRO_TIMING.returnCenter[1]) {
          // 2450–2990ms: Slower, smooth return to center (sine.inOut)
          sample = sampleStage(stages.returnCenter, easeInOutSine(span(t, INTRO_TIMING.returnCenter)));
        } else if (t < INTRO_TIMING.preBlinkHold[1]) {
          // 2990–3170ms: Subtle pause at center before blink
          sample = { idxA: stages.finalFocus[0], idxB: stages.finalFocus[0], mix: 0 };
        } else if (t < INTRO_TIMING.blink[1]) {
          // 3170–3450ms: Natural blink (faster close ~40%, slower reopen ~60%)
          const u = span(t, INTRO_TIMING.blink);
          sample = u < 0.4
            ? sampleStage(stages.blinkClose, easeInOutSine(u / 0.4))
            : sampleStage(stages.blinkOpen, easeInOutSine((u - 0.4) / 0.6));
        } else if (t < INTRO_TIMING.finalFocus[1]) {
          // 3450–3930ms: Direct eye contact + restrained camera push-in (1.0 -> 1.06)
          const u = span(t, INTRO_TIMING.finalFocus);
          sample = sampleStage(stages.finalFocus, u);
          zoom = lerp(1.0, CONFIG.zoomStart, easeInOutSine(u));
        } else {
          // 3930–5230ms (1300ms): Unchanged continuous logarithmic optical zoom into pupil
          zoomU = span(t, INTRO_TIMING.pupilZoom);
          sample = { idxA: stages.finalFocus[0], idxB: stages.finalFocus[0], mix: 0 };
          zoom = Math.exp(lerp(logStart, logEnd, smoothZoomCurve(zoomU)));

          // Wake hero particle portrait during final ~600ms (zoomU 0.54 -> ~3450ms)
          if (zoomU >= 0.54 && !heroKickoffTriggered) {
            heroKickoffTriggered = true;
            onHeroReady?.();
          }

          // Smooth feathered radial dissolve & calm ASCII -> particle handoff
          dissolve = clamp01((zoomU - 0.44) / 0.54);
          eyeAlpha = lerp(1.0, 0.0, Math.pow(dissolve, 1.1));
          particleAlpha = Math.sin(clamp01((zoomU - 0.36) / 0.64) * Math.PI);
          feathRadius = clamp01((zoomU - 0.40) / 0.60);
          veilAlpha = 1 - smoothZoomCurve(clamp01((zoomU - 0.48) / 0.52));

          if (zoomU >= 0.60 && !revealTriggered) {
            revealTriggered = true;
            overlay.classList.add('is-revealing');
            document.body.classList.remove('is-preloading');
            onRevealStart?.();
          }
        }

        // Compose onto offscreen buffer so destination-out feathered mask never touches hero
        compCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        compCtx.clearRect(0, 0, vw, vh);

        // 1. Solid #09090D cinema backdrop
        if (veilAlpha > 0.004) {
          compCtx.fillStyle = CONFIG.bg;
          compCtx.globalAlpha = veilAlpha;
          compCtx.fillRect(0, 0, vw, vh);
          compCtx.globalAlpha = 1;
        }

        // 2. Smoothly cross-blended drawImage() of lazily cached ASCII frame canvases
        if (eyeAlpha > 0.006) {
          const canvasA = getFrameCanvas(sample.idxA);
          const canvasB = sample.mix > 0.01 && sample.idxB !== sample.idxA ? getFrameCanvas(sample.idxB) : null;
          compCtx.save();
          compCtx.translate(pupilX, pupilY);
          compCtx.scale(zoom, zoom);
          compCtx.translate(-pupilX, -pupilY);
          compCtx.imageSmoothingEnabled = true;

          // Draw base frame A at full opacity (no 0.75 alpha dip over #09090D),
          // then cross-blend adjacent frame B smoothly on top
          compCtx.globalAlpha = eyeAlpha;
          compCtx.drawImage(canvasA, boxLeft, boxTop, boxW, boxH);

          if (canvasB) {
            compCtx.globalAlpha = eyeAlpha * sample.mix;
            compCtx.drawImage(canvasB, boxLeft, boxTop, boxW, boxH);
          }

          // Smooth continuous opening reveal mask (smoothed bilinearly — zero chunky popping)
          if (revealThreshold < 0.995) {
            updateRevealMask(revealThreshold);
            compCtx.globalCompositeOperation = 'destination-in';
            compCtx.globalAlpha = 1;
            compCtx.imageSmoothingEnabled = true;
            compCtx.drawImage(revealCanvas, boxLeft, boxTop, boxW, boxH);
            compCtx.globalCompositeOperation = 'source-over';
          }
          compCtx.restore();
        }

        // 3. Soft feathered radial dissolve from real pupil (ZERO hard circular boundary!)
        if (feathRadius > 0.002) {
          const maxR = Math.hypot(vw, vh) * 0.92;
          const outerR = Math.max(40, Math.pow(feathRadius, 1.3) * maxR);
          const innerR = outerR * 0.12;
          compCtx.save();
          compCtx.globalCompositeOperation = 'destination-out';
          const grad = compCtx.createRadialGradient(pupilX, pupilY, innerR, pupilX, pupilY, outerR);
          grad.addColorStop(0.0, 'rgba(0,0,0,1)');
          grad.addColorStop(0.32, 'rgba(0,0,0,0.82)');
          grad.addColorStop(0.62, 'rgba(0,0,0,0.38)');
          grad.addColorStop(0.84, 'rgba(0,0,0,0.10)');
          grad.addColorStop(1.0, 'rgba(0,0,0,0)');
          compCtx.fillStyle = grad;
          compCtx.fillRect(0, 0, vw, vh);
          compCtx.restore();
        }

        // Blit composited loader canvas to main screen canvas
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, vw, vh);
        ctx.drawImage(compCanvas, 0, 0, vw, vh);

        // 4. Fine monochrome/lavender particle transition radiating out of the pupil zoom
        if (particleAlpha > 0.01) {
          const spread = Math.pow(clamp01((zoomU - 0.36) / 0.64), 1.25);
          const travel = Math.min(vw, vh) * 0.64 * spread;
          ctx.save();
          // Primary monochrome pearl particles
          ctx.fillStyle = CONFIG.inkBright;
          ctx.globalAlpha = particleAlpha * 0.72;
          for (let i = 0; i < pCount; i += 2) {
            const x = boxLeft + pBaseX[i] * boxW + pDirX[i] * travel * pSpeed[i];
            const y = boxTop + pBaseY[i] * boxH + pDirY[i] * travel * pSpeed[i];
            ctx.fillRect(x, y, pSize[i], pSize[i]);
          }
          // Subtle lavender accent dust matching the hero palette
          ctx.fillStyle = CONFIG.inkAccent;
          ctx.globalAlpha = particleAlpha * 0.42;
          for (let i = 1; i < pCount; i += 5) {
            const x = boxLeft + pBaseX[i] * boxW + pDirX[i] * travel * pSpeed[i] * 1.15;
            const y = boxTop + pBaseY[i] * boxH + pDirY[i] * travel * pSpeed[i] * 1.15;
            ctx.fillRect(x, y, pSize[i] * 1.15, pSize[i] * 1.15);
          }
          ctx.restore();
        }

        if (elapsed >= CONFIG.totalMs) {
          cleanup('complete');
          return;
        }
        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
    })
    .catch((err) => {
      console.warn('[ASCII Loader] Skipping intro due to load error:', err);
      cleanup('error');
    });

  return { active: true, skip: () => cleanup('skip-api') };
}
