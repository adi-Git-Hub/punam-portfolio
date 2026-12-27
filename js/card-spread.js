/**
 * Creative Playground — Interactive Fanned Card Spread Deck
 *
 * NOTE: The official React Bits Pro `@reactbits-starter/card-spread-tw` component
 * could not be installed in this environment because:
 *   1. `REACTBITS_LICENSE_KEY` is not configured (`NOT_SET`).
 *   2. This project is vanilla HTML/CSS/ES modules (no React/Tailwind/shadcn).
 *
 * This lightweight vanilla ES-module implementation delivers a tactile fanned deck
 * that smoothly spreads open on hover/tap/focus, lifts individual hovered cards,
 * supports keyboard navigation, opens the existing fullscreen Lightbox on click,
 * respects `prefers-reduced-motion`, and switches to a touch carousel on mobile.
 */
import { icon } from './icons.js';
import { renderSpreadPlaceholder } from './placeholders.js';

export function initCardSpread({ container, items, lightbox, toggleBtn }) {
  if (!container || !items?.length) return null;

  const deck = document.createElement('div');
  deck.className = 'spread-deck';
  deck.setAttribute('role', 'group');
  deck.setAttribute('aria-label', 'Creative explorations fanned card deck');

  const n = items.length;
  const mid = (n - 1) / 2;
  const buttons = [];

  items.forEach((item, idx) => {
    const offset = idx - mid; // e.g. -3 .. +3
    const absOff = Math.abs(offset);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'spread-card';
    // At rest: compact fanned arc
    btn.style.setProperty('--rest-x', `${(offset * 46).toFixed(1)}px`);
    btn.style.setProperty('--rest-y', `${(absOff * absOff * 4.5).toFixed(1)}px`);
    btn.style.setProperty('--rest-rot', `${(offset * 5.2).toFixed(1)}deg`);
    // On spread (hover / toggle): wide readable fan staying within viewport
    btn.style.setProperty('--open-x', `${(offset * 142).toFixed(1)}px`);
    btn.style.setProperty('--open-y', `${(absOff * absOff * 3.2 - 8).toFixed(1)}px`);
    btn.style.setProperty('--open-rot', `${(offset * 2.6).toFixed(1)}deg`);
    btn.style.setProperty('--z', String(10 - Math.round(absOff)));
    btn.setAttribute('aria-label', `Inspect ${item.title} — ${item.subtitle}`);

    const mediaHTML = item.isPlaceholder
      ? renderSpreadPlaceholder(item)
      : `<img src="${item.thumbnail || item.src}" alt="${item.alt || item.title}" loading="lazy" decoding="async">`;

    btn.innerHTML = `
      <span class="spread-card__media">${mediaHTML}</span>
      <span class="spread-card__info">
        <span class="spread-card__title">${item.title}</span>
        <span class="spread-card__expand" aria-hidden="true">${icon('maximize-2')}</span>
      </span>
    `;

    btn.addEventListener('pointerenter', () => {
      deck.classList.add('is-spread');
      buttons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    });

    btn.addEventListener('focus', () => {
      deck.classList.add('is-spread');
      buttons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        buttons[(idx + 1) % n]?.focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        buttons[(idx - 1 + n) % n]?.focus();
      } else if (e.key === 'Escape') {
        btn.blur();
        deck.classList.remove('is-spread', 'is-pinned-open');
        buttons.forEach((b) => b.classList.remove('is-active'));
      }
    });

    btn.addEventListener('click', () => {
      lightbox.open(items, idx, btn);
    });

    deck.append(btn);
    buttons.push(btn);
  });

  // Compute responsive spread scale so the 7-card deck never overflows narrower desktops
  const updateSpreadScale = () => {
    const w = container.clientWidth || window.innerWidth;
    const cardW = Math.min(260, Math.max(195, w * 0.19));
    // Total width when fanned = cardW + 6 * stepX; keep <= w - 48px
    const maxStep = Math.max(42, Math.min(148, (w - cardW - 48) / Math.max(1, n - 1)));
    const restStep = Math.max(24, Math.min(54, maxStep * 0.36));

    deck.style.setProperty('--card-w', `${cardW.toFixed(1)}px`);
    buttons.forEach((btn, idx) => {
      const offset = idx - mid;
      btn.style.setProperty('--rest-x', `${(offset * restStep).toFixed(1)}px`);
      btn.style.setProperty('--open-x', `${(offset * maxStep).toFixed(1)}px`);
    });
  };

  deck.addEventListener('pointerenter', () => deck.classList.add('is-spread'));
  deck.addEventListener('pointerleave', () => {
    if (!deck.classList.contains('is-pinned-open')) {
      deck.classList.remove('is-spread');
    }
    buttons.forEach((b) => b.classList.remove('is-active'));
  });
  deck.addEventListener('focusout', (e) => {
    if (!deck.contains(e.relatedTarget) && !deck.classList.contains('is-pinned-open')) {
      deck.classList.remove('is-spread');
      buttons.forEach((b) => b.classList.remove('is-active'));
    }
  });

  if (toggleBtn) {
    const syncLabel = (open) => {
      toggleBtn.setAttribute('aria-pressed', String(open));
      const span = toggleBtn.querySelector('span');
      if (span) span.textContent = open ? 'Close Deck' : 'Spread Deck';
    };
    toggleBtn.addEventListener('click', () => {
      const next = !deck.classList.contains('is-pinned-open');
      deck.classList.toggle('is-pinned-open', next);
      deck.classList.toggle('is-spread', next);
      syncLabel(next);
    });
  }

  container.append(deck);
  const ro = new ResizeObserver(updateSpreadScale);
  ro.observe(container);
  updateSpreadScale();

  return {
    destroy() {
      ro.disconnect();
    },
  };
}
