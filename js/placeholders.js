/**
 * Shared Placeholder Artwork Renderer
 * Renders the user-provided sketch image in every non-hero placeholder slot
 * (Parallax Cards, Selected Works Gallery, Archive Overlay, Card Spread, Lightbox).
 *
 * When real artwork is uploaded for any entry, set `isPlaceholder: false`
 * in `js/data/portfolio.js` or `js/data/card-spread.js` to display that entry's file.
 */
export const SHARED_PLACEHOLDER_IMG = './portfolio/placeholder-artwork.webp';

function escapeAttr(str = '') {
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderArtworkPlaceholder(item, { large = false } = {}) {
  const alt = escapeAttr(item.alt || item.title || 'Portfolio artwork preview');
  const loading = large ? 'eager' : 'lazy';
  return `<img class="artwork-placeholder__img" src="${SHARED_PLACEHOLDER_IMG}" alt="${alt}" loading="${loading}" decoding="async">`;
}

export function renderSpreadPlaceholder(item) {
  const alt = escapeAttr(item.alt || item.title || 'Creative playground print preview');
  return `<img class="artwork-placeholder__img" src="${SHARED_PLACEHOLDER_IMG}" alt="${alt}" loading="lazy" decoding="async">`;
}
