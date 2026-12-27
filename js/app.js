/**
 * MISS PANDE. — Compact 4-Section Portfolio Entry Point
 * 01. Interactive Particle Hero (#09090D)
 * 02. Parallax Creative Showcase (#F1EFEA)
 * 03. Compact Selected Works Gallery (#F6F5F2, 6 items + Fullscreen Archive)
 * 04. Merged About & Contact (#09090D)
 */
import { DESIGNER_PROFILE } from './data/designer-profile.js';
import { PARALLAX_SHOWCASE } from './data/featured-work.js';
import { PORTFOLIO_CATEGORIES, PORTFOLIO_ITEMS } from './data/portfolio.js';
import { CARD_SPREAD_META, cardSpreadItems } from './data/card-spread.js';
import { icon } from './icons.js';
import { renderArtworkPlaceholder } from './placeholders.js';
import { initParallaxShowcase } from './parallax-cards.js';
import { initCardSpread } from './card-spread.js';
import { createLightbox } from './lightbox.js';
import { initMotion } from './motion.js';
import { runAsciiEyesLoader } from './ascii-loader.js';

const formatNum = (n) => String(n).padStart(2, '0');
const HOMEPAGE_LIMIT = 6;

function injectStaticIcons() {
  const map = {
    'nav-cta': 'arrow-up-right',
    'burger': 'menu',
    'menu-close': 'x',
    'explore-arrow': 'arrow-right',
    'talk-arrow': 'arrow-up-right',
    'face-prev': 'chevron-left',
    'face-next': 'chevron-right',
    'scroll-down': 'arrow-down',
    'filter-icon': 'sliders-horizontal',
    'archive-arrow': 'arrow-up-right',
    'archive-close': 'x',
    'back-top': 'arrow-up',
  };

  Object.entries(map).forEach(([slot, iconName]) => {
    const el = document.querySelector(`[data-icon-slot="${slot}"]`);
    if (!el) return;
    if (slot === 'nav-cta') el.insertAdjacentHTML('beforeend', icon(iconName));
    else el.innerHTML = icon(iconName);
  });
}

function initMobileMenu() {
  const menu = document.querySelector('[data-mobile-menu]');
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = document.querySelector('[data-menu-close]');
  if (!menu || !openBtn) return;

  const setOpen = (isOpen) => {
    menu.classList.toggle('is-open', isOpen);
    menu.setAttribute('aria-hidden', String(!isOpen));
    openBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('is-menu-open', isOpen);
    if (isOpen) closeBtn?.focus({ preventScroll: true });
    else openBtn.focus({ preventScroll: true });
  };

  openBtn.addEventListener('click', () => setOpen(true));
  closeBtn?.addEventListener('click', () => setOpen(false));
  menu.querySelectorAll('[data-menu-link]').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false);
  });
}

function initHeroParticles(gentleStart = false, deferLoop = false, onReady) {
  const root = document.querySelector('[data-faces-root]');
  const statusEl = document.querySelector('[data-faces-status]');
  const indexEl = document.querySelector('[data-face-index]');
  const totalEl = document.querySelector('[data-face-total]');
  const dotsEl = document.querySelector('[data-face-dots]');
  const prevBtn = document.querySelector('[data-face-prev]');
  const nextBtn = document.querySelector('[data-face-next]');
  if (!root) return;

  const members = root.querySelectorAll('.qpc-faces-particles__member');
  if (totalEl) totalEl.textContent = formatNum(members.length);

  let controller = null;
  const dots = [];

  const setActiveUI = (idx) => {
    if (indexEl) indexEl.textContent = formatNum(idx + 1);
    dots.forEach((dot, i) => {
      const active = i === idx;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  };

  if (dotsEl) {
    members.forEach((member, i) => {
      const label = member.querySelector('.qpc-faces-particles__role')?.textContent?.trim() || `Portrait ${i + 1}`;
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `face-controls__dot${i === 0 ? ' is-active' : ''}`;
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Show ${label}`);
      dot.setAttribute('aria-selected', String(i === 0));
      dot.addEventListener('click', () => controller?.goTo(i));
      dotsEl.append(dot);
      dots.push(dot);
    });
  }

  prevBtn?.addEventListener('click', () => controller?.prev());
  nextBtn?.addEventListener('click', () => controller?.next());

  if (!window.QPC) {
    root.classList.add('is-fallback');
    statusEl?.classList.add('is-hidden');
    return;
  }

  window.QPC.loadFaces({
    el: root,
    dir: './faces/',
    count: 100000,
    size: 420,
  })
    .then((faces) => {
      controller = window.QPC.facesParticles({
        ...faces,
        distortion: 1.35,
        speed: 2,
        hover: 0.5,
        burst: 1,
        size: 1.05,
        grain: 2.2,
        grainColor: 1,
        drift: 0.85,
        offsetY: 0.04,
        gentleStart,
        deferLoop,
        background: '#09090d',
        autoCycleMs: 5200,
        onChange: (idx) => setActiveUI(idx),
      });
      onReady?.(controller);
      statusEl?.classList.add('is-hidden');
    })
    .catch((err) => {
      console.warn('[Portfolio] Falling back to static portrait:', err);
      root.classList.add('is-fallback');
      statusEl?.classList.add('is-hidden');
    });
}

function buildWorkCard(item, idx, list, lightbox) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'work-card';
  card.style.setProperty('--ar', item.aspectRatio || '4/5');
  card.setAttribute('aria-label', `View ${item.title} — ${item.categoryLabel}`);

  const mediaHTML = item.isPlaceholder
    ? renderArtworkPlaceholder(item)
    : item.type === 'video'
      ? `<img src="${item.poster || ''}" alt="${item.alt || item.title}" loading="lazy" decoding="async">`
      : `<img src="${item.thumbnail || item.src}" alt="${item.alt || item.title}" loading="lazy" decoding="async">`;

  const videoBadge = item.type === 'video'
    ? `<span class="work-card__badge">${item.duration || 'VIDEO'} · ${item.isPlaceholder ? 'PENDING' : 'REEL'}</span>`
    : '';

  card.innerHTML = `
    <div class="work-card__media">
      ${mediaHTML}
      <span class="work-card__expand" aria-hidden="true">${icon('maximize-2')}</span>
      ${videoBadge}
    </div>
    <div class="work-card__meta">
      <span class="work-card__title">${item.title}</span>
      <span class="work-card__sub">${item.format || item.categoryLabel}</span>
    </div>
  `;

  card.addEventListener('click', () => lightbox.open(list, idx, card));
  return card;
}

function initShowcase(enrichedPortfolio, lightbox, openArchive) {
  const copyEl = document.querySelector('[data-showcase-copy]');
  const rootEl = document.querySelector('[data-parallax-root]');
  if (!copyEl || !rootEl) return;

  copyEl.innerHTML = `
    <span class="showcase-eyebrow">${PARALLAX_SHOWCASE.eyebrow}</span>
    <h2 class="showcase-title" id="showcase-heading">
      ${PARALLAX_SHOWCASE.headingTop}<br>
      <span class="showcase-title__accent">${PARALLAX_SHOWCASE.headingBottom}</span>
    </h2>
    <p class="showcase-desc">${PARALLAX_SHOWCASE.summary}</p>
    <button class="showcase-cta" type="button" data-showcase-cta>
      <span>${PARALLAX_SHOWCASE.ctaLabel}</span>
      ${icon('arrow-up-right')}
    </button>
    <p class="showcase-note">Move cursor to explore depth · Click any card</p>
  `;

  copyEl.querySelector('[data-showcase-cta]')?.addEventListener('click', () => openArchive('all'));

  initParallaxShowcase({
    container: rootEl,
    cards: PARALLAX_SHOWCASE.cards,
    portfolio: enrichedPortfolio,
    lightbox,
  });
}

function initGalleryAndArchive(enrichedPortfolio, lightbox) {
  const filtersEl = document.querySelector('[data-gallery-filters]');
  const gridEl = document.querySelector('[data-work-grid]');
  const countEl = document.querySelector('[data-gallery-count]');
  const progressEl = document.querySelector('[data-gallery-progress]');
  const openArchiveBtn = document.querySelector('[data-open-archive]');

  // Archive overlay elements
  const overlay = document.querySelector('[data-archive-overlay]');
  const archiveGrid = document.querySelector('[data-archive-grid]');
  const archiveFilters = document.querySelector('[data-archive-filters]');
  const archiveCount = document.querySelector('[data-archive-count]');
  const closeArchiveBtn = document.querySelector('[data-close-archive]');

  if (!gridEl || !filtersEl) return () => {};

  const availableCats = PORTFOLIO_CATEGORIES.filter((cat) =>
    cat.id === 'all' ? enrichedPortfolio.length > 0 : enrichedPortfolio.some((i) => i.category === cat.id)
  );

  if (countEl) countEl.textContent = formatNum(enrichedPortfolio.length);

  let homeCategory = 'all';
  let archiveCategory = 'all';
  let lastTrigger = null;

  const filterList = (catId) =>
    catId === 'all' ? enrichedPortfolio : enrichedPortfolio.filter((i) => i.category === catId);

  const renderFilterBar = (container, activeId, onSelect, keepIcon = false) => {
    const iconWrap = keepIcon ? container.querySelector('.filter-icon') : null;
    container.innerHTML = '';
    if (iconWrap) container.append(iconWrap);

    availableCats.forEach((cat) => {
      const cnt = cat.id === 'all'
        ? enrichedPortfolio.length
        : enrichedPortfolio.filter((i) => i.category === cat.id).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-btn${cat.id === activeId ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(cat.id === activeId));
      btn.innerHTML = `${cat.label}<span class="filter-btn__count">${cnt}</span>`;
      btn.addEventListener('click', () => onSelect(cat.id));
      container.append(btn);
    });
  };

  const renderHomeGallery = () => {
    const filtered = filterList(homeCategory);
    const showing = filtered.slice(0, HOMEPAGE_LIMIT);

    gridEl.innerHTML = '';
    showing.forEach((item, idx) => gridEl.append(buildWorkCard(item, idx, filtered, lightbox)));

    if (progressEl) {
      progressEl.textContent = `Showing ${showing.length} of ${filtered.length} ${homeCategory === 'all' ? 'total' : homeCategory} entries`;
    }
    if (openArchiveBtn) {
      openArchiveBtn.querySelector('span').textContent =
        homeCategory === 'all' ? `View All Work (${enrichedPortfolio.length})` : `Open Full Archive (${enrichedPortfolio.length})`;
    }
  };

  const renderArchive = () => {
    if (!archiveGrid) return;
    const filtered = filterList(archiveCategory);
    if (archiveCount) archiveCount.textContent = formatNum(filtered.length);
    archiveGrid.innerHTML = '';
    filtered.forEach((item, idx) => archiveGrid.append(buildWorkCard(item, idx, filtered, lightbox)));
  };

  const setHomeFilter = (catId) => {
    if (catId === homeCategory) return;
    homeCategory = catId;
    renderFilterBar(filtersEl, homeCategory, setHomeFilter, true);
    renderHomeGallery();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };

  const setArchiveFilter = (catId) => {
    archiveCategory = catId;
    renderFilterBar(archiveFilters, archiveCategory, setArchiveFilter, false);
    renderArchive();
  };

  const openArchive = (initialCat = 'all') => {
    if (!overlay) return;
    lastTrigger = document.activeElement;
    archiveCategory = initialCat;
    renderFilterBar(archiveFilters, archiveCategory, setArchiveFilter, false);
    renderArchive();
    overlay.hidden = false;
    document.body.classList.add('is-lightbox-open');
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    closeArchiveBtn?.focus({ preventScroll: true });
  };

  const closeArchive = () => {
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('is-open');
    document.body.classList.remove('is-lightbox-open');
    window.setTimeout(() => {
      overlay.hidden = true;
      lastTrigger?.focus?.({ preventScroll: true });
    }, 300);
  };

  openArchiveBtn?.addEventListener('click', () => openArchive(homeCategory));
  closeArchiveBtn?.addEventListener('click', closeArchive);
  window.addEventListener('keydown', (e) => {
    const lightboxOpen = !document.querySelector('.lightbox')?.hidden;
    if (e.key === 'Escape' && overlay && !overlay.hidden && !lightboxOpen) {
      e.preventDefault();
      closeArchive();
    }
  });

  renderFilterBar(filtersEl, homeCategory, setHomeFilter, true);
  renderHomeGallery();

  return openArchive;
}

function initPlayground(lightbox) {
  const headerEl = document.querySelector('[data-playground-header]');
  const rootEl = document.querySelector('[data-spread-root]');
  const toggleBtn = document.querySelector('[data-spread-toggle]');
  const hintEl = document.querySelector('[data-playground-hint]');
  if (!headerEl || !rootEl) return;

  headerEl.innerHTML = `
    <span class="playground-eyebrow">${CARD_SPREAD_META.eyebrow}</span>
    <h2 class="playground-title" id="playground-heading">
      ${CARD_SPREAD_META.headingTop}<br>
      <span class="playground-title__accent">${CARD_SPREAD_META.headingBottom}</span>
    </h2>
    <p class="playground-desc">${CARD_SPREAD_META.summary}</p>
  `;

  if (hintEl) {
    const isTouch = window.matchMedia('(max-width: 900px)').matches;
    hintEl.textContent = isTouch ? CARD_SPREAD_META.hintMobile : CARD_SPREAD_META.hintDesktop;
  }

  initCardSpread({
    container: rootEl,
    items: cardSpreadItems.filter((item) => !item.hidden),
    lightbox,
    toggleBtn,
  });
}

function renderAboutAndContact() {
  const container = document.querySelector('[data-closing-container]');
  if (!container) return;

  const { about, portraitSrc, portraitAlt, contact } = DESIGNER_PROFILE;
  const links = [
    contact.email && {
      label: 'Email',
      value: contact.email,
      href: `mailto:${contact.email}`,
      ico: 'mail',
      tag: contact.emailIsPlaceholder ? 'Editable' : '',
      external: false,
    },
    contact.instagram && {
      label: 'Instagram',
      value: contact.instagram.replace(/^https?:\/\/(www\.)?/, ''),
      href: contact.instagram,
      ico: 'arrow-up-right',
      external: true,
    },
    contact.behance && {
      label: 'Behance',
      value: contact.behance.replace(/^https?:\/\/(www\.)?/, ''),
      href: contact.behance,
      ico: 'arrow-up-right',
      external: true,
    },
    contact.whatsapp && {
      label: 'WhatsApp',
      value: 'Message Directly',
      href: contact.whatsapp,
      ico: 'arrow-up-right',
      external: true,
    },
  ].filter(Boolean);

  container.innerHTML = `
    <div class="closing-about">
      <span class="eyebrow">05 / About &amp; Practice</span>
      <div class="closing-profile-row">
        <div class="closing-portrait">
          <img src="${portraitSrc}" alt="${portraitAlt}" loading="lazy" decoding="async">
        </div>
        <div class="closing-bio">
          <p>${about.paragraphs[0]}</p>
          <p>${about.paragraphs[1]}</p>
        </div>
      </div>
      <div class="closing-specialties">
        ${about.specialties.map((s) => `
          <div class="closing-spec">
            <span class="closing-spec__idx">${s.index}</span>
            <span class="closing-spec__label">${s.label}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="closing-contact">
      <span class="eyebrow">Inquiries &amp; Commissions</span>
      <h2 class="contact-headline" id="closing-heading">
        ${contact.headlineTop}<br>
        <span class="contact-headline__accent">${contact.headlineBottom}</span>
      </h2>
      <div class="contact-links">
        ${links.length
          ? links.map((l) => `
            <a class="contact-link" href="${l.href}"${l.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>
              <span class="contact-link__left">
                <span class="contact-link__label">${l.label}${l.tag ? `<span class="contact-link__tag">${l.tag}</span>` : ''}</span>
                <span class="contact-link__val">${l.value}</span>
              </span>
              ${icon(l.ico)}
            </a>`).join('')
          : `<p class="contact-empty">Add valid contact links in <code>js/data/designer-profile.js</code>.</p>`}
      </div>
    </div>
  `;

  document.querySelector('[data-back-to-top]')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

document.addEventListener('DOMContentLoaded', () => {
  // Sync body class if head script flagged preloading (first visit per tab session)
  const isPreloading = document.documentElement.classList.contains('is-preloading');
  if (isPreloading) {
    document.body.classList.add('is-preloading');
  } else {
    document.querySelector('[data-ascii-loader]')?.remove();
  }

  // Launch ASCII Eyes preloader immediately while hero particles initialize concurrently
  let heroResumePending = false;
  let resumeHero = null;
  const wakeHero = () => {
    if (resumeHero) resumeHero();
    else heroResumePending = true;
  };

  runAsciiEyesLoader({
    onHeroReady: wakeHero,
    onRevealStart: () => {
      wakeHero();
      document.body.classList.remove('is-preloading');
    },
  });

  const categoryLabels = Object.fromEntries(PORTFOLIO_CATEGORIES.map((c) => [c.id, c.label]));
  const visiblePortfolio = PORTFOLIO_ITEMS
    .filter((item) => !item.hidden)
    .map((item) => ({ ...item, categoryLabel: categoryLabels[item.category] || item.category }));

  const lightbox = createLightbox();

  injectStaticIcons();
  initMobileMenu();
  initHeroParticles(isPreloading, isPreloading, (ctrl) => {
    resumeHero = () => ctrl?.resume?.();
    if (heroResumePending) resumeHero();
  });
  const openArchive = initGalleryAndArchive(visiblePortfolio, lightbox);
  initShowcase(visiblePortfolio, lightbox, openArchive);
  initPlayground(lightbox);
  renderAboutAndContact();
  initMotion();
});
