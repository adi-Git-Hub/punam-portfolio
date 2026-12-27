/**
 * Immersive Fullscreen Artwork Viewer (Lightbox)
 * Supports prev/next, keyboard navigation, Escape, mobile swipe, image zoom,
 * real video playback controls, honest preview state for placeholder media,
 * focus trapping, and restoring scroll + focus position on close.
 */
import { icon } from './icons.js';
import { renderArtworkPlaceholder } from './placeholders.js';

export function createLightbox() {
  const el = document.createElement('div');
  el.className = 'lightbox';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Artwork viewer');
  el.hidden = true;

  el.innerHTML = `
    <div class="lightbox__backdrop" data-lb-close></div>
    <div class="lightbox__shell">
      <header class="lightbox__top">
        <div class="lightbox__meta">
          <span class="lightbox__counter" data-lb-counter>01 / 01</span>
          <span class="lightbox__dot" aria-hidden="true"></span>
          <span class="lightbox__category" data-lb-category>Social</span>
          <span class="lightbox__badge" data-lb-badge hidden>Preview Placeholder</span>
        </div>
        <div class="lightbox__actions">
          <button class="lb-btn" type="button" data-lb-zoom aria-label="Toggle zoom">
            ${icon('zoom-in')}
          </button>
          <button class="lb-btn" type="button" data-lb-close aria-label="Close viewer">
            ${icon('x')}
          </button>
        </div>
      </header>

      <div class="lightbox__stage" data-lb-stage>
        <button class="lb-nav lb-nav--prev" type="button" data-lb-prev aria-label="Previous artwork">
          ${icon('chevron-left')}
        </button>

        <div class="lightbox__media-wrap" data-lb-media-wrap></div>

        <button class="lb-nav lb-nav--next" type="button" data-lb-next aria-label="Next artwork">
          ${icon('chevron-right')}
        </button>
      </div>

      <footer class="lightbox__bottom">
        <div>
          <h3 class="lightbox__title" data-lb-title></h3>
          <p class="lightbox__subtitle" data-lb-subtitle></p>
        </div>
        <span class="lightbox__spec" data-lb-spec></span>
      </footer>
    </div>
  `;

  document.body.append(el);

  const mediaWrap = el.querySelector('[data-lb-media-wrap]');
  const counterEl = el.querySelector('[data-lb-counter]');
  const categoryEl = el.querySelector('[data-lb-category]');
  const badgeEl = el.querySelector('[data-lb-badge]');
  const titleEl = el.querySelector('[data-lb-title]');
  const subtitleEl = el.querySelector('[data-lb-subtitle]');
  const specEl = el.querySelector('[data-lb-spec]');
  const zoomBtn = el.querySelector('[data-lb-zoom]');
  const prevBtn = el.querySelector('[data-lb-prev]');
  const nextBtn = el.querySelector('[data-lb-next]');
  const stageEl = el.querySelector('[data-lb-stage]');

  let items = [];
  let index = 0;
  let zoomed = false;
  let lastTrigger = null;
  let lastScrollY = 0;
  let activeVideo = null;
  let touchStartX = 0;
  let touchStartY = 0;

  const formatNum = (n) => String(n).padStart(2, '0');

  const stopVideo = () => {
    if (activeVideo) {
      activeVideo.pause();
      activeVideo = null;
    }
  };

  const setZoom = (next) => {
    zoomed = Boolean(next);
    mediaWrap.classList.toggle('is-zoomed', zoomed);
    zoomBtn.innerHTML = icon(zoomed ? 'zoom-out' : 'zoom-in');
    zoomBtn.setAttribute('aria-label', zoomed ? 'Reset zoom' : 'Zoom in');
    if (!zoomed) {
      mediaWrap.style.removeProperty('--pan-x');
      mediaWrap.style.removeProperty('--pan-y');
    }
  };

  const renderItem = () => {
    stopVideo();
    setZoom(false);

    const item = items[index];
    if (!item) return;

    counterEl.textContent = `${formatNum(index + 1)} / ${formatNum(items.length)}`;
    categoryEl.textContent = item.categoryLabel || item.category;
    titleEl.textContent = item.title;
    subtitleEl.textContent = item.subtitle || item.format || '';
    specEl.textContent = [
      item.format,
      item.aspectRatio?.replace('/', ':'),
      item.duration || '',
    ].filter(Boolean).join(' · ');

    badgeEl.hidden = !item.isPlaceholder;

    const showZoom = item.type === 'image';
    zoomBtn.hidden = !showZoom;

    prevBtn.disabled = items.length <= 1;
    nextBtn.disabled = items.length <= 1;

    mediaWrap.innerHTML = '';

    const frame = document.createElement('div');
    frame.className = 'lightbox__frame';
    frame.style.setProperty('--ar', item.aspectRatio || '4/5');

    if (item.isPlaceholder) {
      frame.innerHTML = renderArtworkPlaceholder(item, { large: true });
      const phImg = frame.querySelector('img');
      if (phImg && item.type === 'image') {
        phImg.classList.add('lightbox__img');
        phImg.addEventListener('click', () => setZoom(!zoomed));
      }
      if (item.type === 'video') {
        const note = document.createElement('div');
        note.className = 'lightbox__video-pending';
        note.innerHTML = `<span>Preview only — upload <code>${item.src}</code> and set <code>isPlaceholder: false</code> to enable playback.</span>`;
        frame.append(note);
      }
      mediaWrap.append(frame);
      return;
    }

    if (item.type === 'video') {
      const video = document.createElement('video');
      video.className = 'lightbox__video';
      video.src = item.src;
      if (item.poster) video.poster = item.poster;
      video.playsInline = true;
      video.loop = true;
      video.preload = 'metadata';

      const controls = document.createElement('div');
      controls.className = 'lb-video-controls';
      controls.innerHTML = `
        <button class="lb-vc-btn" type="button" data-vc-play aria-label="Play video">${icon('play')}</button>
        <div class="lb-vc-track"><input type="range" min="0" max="100" value="0" step="0.1" data-vc-seek aria-label="Video progress"></div>
        <span class="lb-vc-time" data-vc-time>00:00</span>
        <button class="lb-vc-btn" type="button" data-vc-mute aria-label="Mute audio">${icon('volume-2')}</button>
      `;

      const playBtn = controls.querySelector('[data-vc-play]');
      const muteBtn = controls.querySelector('[data-vc-mute]');
      const seek = controls.querySelector('[data-vc-seek]');
      const timeEl = controls.querySelector('[data-vc-time]');

      const fmt = (sec) => {
        const s = Math.max(0, Math.floor(sec || 0));
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      };

      const togglePlay = () => {
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      };

      playBtn.addEventListener('click', togglePlay);
      video.addEventListener('click', togglePlay);
      video.addEventListener('play', () => {
        playBtn.innerHTML = icon('pause');
        playBtn.setAttribute('aria-label', 'Pause video');
      });
      video.addEventListener('pause', () => {
        playBtn.innerHTML = icon('play');
        playBtn.setAttribute('aria-label', 'Play video');
      });
      video.addEventListener('timeupdate', () => {
        if (video.duration) seek.value = String((video.currentTime / video.duration) * 100);
        timeEl.textContent = fmt(video.currentTime);
      });
      seek.addEventListener('input', () => {
        if (video.duration) video.currentTime = (Number(seek.value) / 100) * video.duration;
      });
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        muteBtn.innerHTML = icon(video.muted ? 'volume-x' : 'volume-2');
        muteBtn.setAttribute('aria-label', video.muted ? 'Unmute audio' : 'Mute audio');
      });

      frame.append(video, controls);
      mediaWrap.append(frame);
      activeVideo = video;
      return;
    }

    // Real image
    const img = document.createElement('img');
    img.className = 'lightbox__img';
    img.src = item.src;
    img.alt = item.alt || item.title;
    img.decoding = 'async';
    img.addEventListener('click', () => setZoom(!zoomed));
    frame.append(img);
    mediaWrap.append(frame);
  };

  const step = (dir) => {
    if (items.length <= 1) return;
    index = (index + dir + items.length) % items.length;
    renderItem();
  };

  const open = (list, startIndex = 0, triggerEl = null) => {
    items = list;
    index = Math.max(0, Math.min(startIndex, list.length - 1));
    lastTrigger = triggerEl || document.activeElement;
    lastScrollY = window.scrollY;

    el.hidden = false;
    document.body.classList.add('is-lightbox-open');
    requestAnimationFrame(() => el.classList.add('is-open'));
    renderItem();

    const closeBtn = el.querySelector('.lightbox__actions [data-lb-close]');
    closeBtn?.focus({ preventScroll: true });
  };

  const close = () => {
    if (el.hidden) return;
    stopVideo();
    el.classList.remove('is-open');
    document.body.classList.remove('is-lightbox-open');
    window.setTimeout(() => {
      el.hidden = true;
      mediaWrap.innerHTML = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus({ preventScroll: true });
      }
      if (Math.abs(window.scrollY - lastScrollY) > 4) {
        window.scrollTo(0, lastScrollY);
      }
    }, 320);
  };

  el.querySelectorAll('[data-lb-close]').forEach((btn) => btn.addEventListener('click', close));
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  zoomBtn.addEventListener('click', () => setZoom(!zoomed));

  // Mouse pan when zoomed
  mediaWrap.addEventListener('pointermove', (e) => {
    if (!zoomed) return;
    const rect = mediaWrap.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width - 0.5) * -45;
    const py = ((e.clientY - rect.top) / rect.height - 0.5) * -45;
    mediaWrap.style.setProperty('--pan-x', `${px}%`);
    mediaWrap.style.setProperty('--pan-y', `${py}%`);
  });

  // Touch swipe navigation on mobile
  stageEl.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  stageEl.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      step(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Keyboard & focus trap
  window.addEventListener('keydown', (e) => {
    if (el.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Tab') {
      const focusables = [...el.querySelectorAll('button:not([hidden]):not([disabled]), input, [tabindex="0"]')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  return { open, close };
}
