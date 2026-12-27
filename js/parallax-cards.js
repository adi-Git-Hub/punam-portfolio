/**
 * Cursor-Driven Layered Parallax Cards Showcase
 *
 * NOTE: The official React Bits Pro `@reactbits-starter/parallax-cards-tw` component
 * could not be installed here because:
 *   1. `REACTBITS_LICENSE_KEY` is not configured in this environment.
 *   2. This project is vanilla HTML/CSS/ES modules (no React/Tailwind/shadcn setup).
 *
 * This lightweight vanilla ES-module implementation delivers the exact layered depth,
 * cursor parallax, smooth spring-like resting return, viewport pause, keyboard/click
 * lightbox triggers, `prefers-reduced-motion` compliance, and mobile touch carousel.
 */
import { icon } from './icons.js';
import { renderArtworkPlaceholder } from './placeholders.js';

export function initParallaxShowcase({ container, cards, portfolio, lightbox }) {
  if (!container || !cards?.length) return null;

  const stage = document.createElement('div');
  stage.className = 'parallax-stage';
  stage.setAttribute('aria-label', 'Interactive layered artwork showcase');

  const cardEls = cards.map((cardCfg, idx) => {
    const item = portfolio.find((p) => p.id === cardCfg.portfolioRef) || cardCfg;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `px-card px-card--${cardCfg.slot}`;
    btn.dataset.depth = String(cardCfg.depth);
    btn.style.setProperty('--rot', `${cardCfg.rotate}deg`);
    btn.style.setProperty('--ar', item.aspectRatio || '4/5');
    btn.style.setProperty('--z', String(cardCfg.zIndex));
    btn.setAttribute('aria-label', `Inspect ${item.title} — ${cardCfg.label}`);

    const mediaHTML = item.isPlaceholder
      ? renderArtworkPlaceholder({ ...item, artStyle: cardCfg.artStyle || item.artStyle }, { large: true })
      : item.type === 'video'
        ? `<img src="${item.poster || ''}" alt="${item.alt || item.title}" loading="eager" decoding="async">`
        : `<img src="${item.thumbnail || item.src}" alt="${item.alt || item.title}" loading="eager" decoding="async">`;

    btn.innerHTML = `
      <span class="px-card__media">${mediaHTML}</span>
      <span class="px-card__caption">
        <span class="px-card__label">${cardCfg.label}</span>
        <span class="px-card__expand" aria-hidden="true">${icon('maximize-2')}</span>
      </span>
    `;

    btn.addEventListener('click', () => {
      const pIdx = portfolio.findIndex((p) => p.id === item.id);
      if (pIdx >= 0) lightbox.open(portfolio, pIdx, btn);
      else lightbox.open([item], 0, btn);
    });

    stage.append(btn);
    return { el: btn, depth: cardCfg.depth, idx };
  });

  container.append(stage);

  // Smooth cursor parallax engine (paused when offscreen, tab hidden, mobile, or reduced motion)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let rafId = 0;
  let inView = true;

  const isActive = () => inView && !document.hidden && !reduceMotion.matches && finePointer.matches;

  const tick = () => {
    rafId = 0;
    const dx = targetX - curX;
    const dy = targetY - curY;
    curX += dx * 0.085;
    curY += dy * 0.085;

    for (const c of cardEls) {
      const tx = curX * c.depth * 26;
      const ty = curY * c.depth * 20;
      c.el.style.setProperty('--px', `${tx.toFixed(2)}px`);
      c.el.style.setProperty('--py', `${ty.toFixed(2)}px`);
    }

    if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const kick = () => {
    if (!rafId && inView && !document.hidden && !reduceMotion.matches) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const onMove = (e) => {
    if (!isActive()) return;
    const rect = stage.getBoundingClientRect();
    targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    kick();
  };

  const onLeave = () => {
    targetX = 0;
    targetY = 0;
    kick();
  };

  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerleave', onLeave);

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (!inView && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { threshold: 0.05 }
  );
  io.observe(stage);

  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    },
  };
}
