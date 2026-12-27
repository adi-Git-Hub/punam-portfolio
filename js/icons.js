/**
 * Lightweight animated SVG icons inspired by lucide-animated (pqoqubbw/icons, MIT).
 * Adapted for vanilla HTML/CSS/JS — animations trigger from parent interactive elements
 * (button/link :hover, :focus-visible, .is-active) via CSS rules in layout.css & gallery.css.
 *
 * MIT License — Original icon geometry concepts from Lucide / pqoqubbw/icons.
 */

const ICONS = {
  'arrow-right': `
    <svg class="anim-icon anim-icon--arrow-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-stem" d="M5 12h14"/>
      <path class="ai-head" d="m12 5 7 7-7 7"/>
    </svg>`,
  'arrow-up-right': `
    <svg class="anim-icon anim-icon--arrow-up-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-diag" d="M7 17 17 7M7 7h10v10"/>
    </svg>`,
  'arrow-up': `
    <svg class="anim-icon anim-icon--arrow-up" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-shaft" d="M12 19V5"/>
      <path class="ai-tip" d="m5 12 7-7 7 7"/>
    </svg>`,
  'arrow-down': `
    <svg class="anim-icon anim-icon--arrow-down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-shaft" d="M12 5v14"/>
      <path class="ai-tip" d="m19 12-7 7-7-7"/>
    </svg>`,
  'chevron-left': `
    <svg class="anim-icon anim-icon--chevron-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-chev" d="m15 18-6-6 6-6"/>
    </svg>`,
  'chevron-right': `
    <svg class="anim-icon anim-icon--chevron-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-chev" d="m9 18 6-6-6-6"/>
    </svg>`,
  'maximize-2': `
    <svg class="anim-icon anim-icon--expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path class="ai-tr" d="M15 3h6v6M21 3l-7 7"/>
      <path class="ai-bl" d="M9 21H3v-6M3 21l7-7"/>
    </svg>`,
  'sliders-horizontal': `
    <svg class="anim-icon anim-icon--sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7"/>
      <line x1="4" y1="17" x2="20" y2="17"/>
      <circle class="ai-knob-1" cx="9" cy="7" r="2" fill="currentColor" stroke="none"/>
      <circle class="ai-knob-2" cx="15" cy="17" r="2" fill="currentColor" stroke="none"/>
    </svg>`,
  'play': `
    <svg class="anim-icon anim-icon--play" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
      <path class="ai-tri" d="M7 5.2v13.6a.8.8 0 0 0 1.2.69l11.2-6.8a.8.8 0 0 0 0-1.38L8.2 4.51A.8.8 0 0 0 7 5.2Z"/>
    </svg>`,
  'pause': `
    <svg class="anim-icon anim-icon--pause" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1"/>
      <rect x="14" y="5" width="4" height="14" rx="1"/>
    </svg>`,
  'volume-2': `
    <svg class="anim-icon anim-icon--volume" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
      <path class="ai-wave-1" d="M15.5 8.5a5 5 0 0 1 0 7"/>
      <path class="ai-wave-2" d="M19 5a9.5 9.5 0 0 1 0 14"/>
    </svg>`,
  'volume-x': `
    <svg class="anim-icon anim-icon--volume-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
      <path d="m22 9-6 6M16 9l6 6"/>
    </svg>`,
  'mail': `
    <svg class="anim-icon anim-icon--mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path class="ai-flap" d="m2 7 10 6 10-6"/>
    </svg>`,
  'x': `
    <svg class="anim-icon anim-icon--close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12"/>
    </svg>`,
  'zoom-in': `
    <svg class="anim-icon anim-icon--zoom" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"/>
      <path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>
    </svg>`,
  'zoom-out': `
    <svg class="anim-icon anim-icon--zoom" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"/>
      <path d="m21 21-4.3-4.3M8 11h6"/>
    </svg>`,
  'plus': `
    <svg class="anim-icon anim-icon--plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14"/>
    </svg>`,
  'menu': `
    <svg class="anim-icon anim-icon--menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 8h16M4 16h16"/>
    </svg>`,
};

export function icon(name) {
  return ICONS[name] || '';
}
