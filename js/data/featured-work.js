/**
 * Parallax Creative Showcase Data — 6 curated layered cards replacing the
 * previous 3 full-height Featured Work sections.
 * Every card links directly to a real entry in `js/data/portfolio.js`.
 */
export const PARALLAX_SHOWCASE = {
  eyebrow: '01 / Selected Creative Work',
  headingTop: 'DESIGN IN',
  headingBottom: 'MOTION.',
  summary: 'From social creatives to campaign visuals and motion graphics, a selection of my work.',
  ctaLabel: 'Explore All Work',
  cards: [
    {
      slot: 'poster-main',
      portfolioRef: 'poster-01',
      label: 'Typography Poster',
      artStyle: 'red-cream',
      depth: 1.0,
      rotate: -3.2,
      zIndex: 4,
    },
    {
      slot: 'campaign-tall',
      portfolioRef: 'post-03',
      label: 'Cobalt Campaign',
      artStyle: 'cobalt',
      depth: 0.65,
      rotate: 3.4,
      zIndex: 2,
    },
    {
      slot: 'fashion-square',
      portfolioRef: 'post-02',
      label: 'Monochrome Study',
      artStyle: 'monochrome',
      depth: 1.3,
      rotate: 2.2,
      zIndex: 5,
    },
    {
      slot: 'banner-wide',
      portfolioRef: 'banner-01',
      label: 'Lavender Promo',
      artStyle: 'lavender',
      depth: 0.5,
      rotate: -1.8,
      zIndex: 1,
    },
    {
      slot: 'ad-square',
      portfolioRef: 'post-05',
      label: 'Orange Ad Creative',
      artStyle: 'orange-black',
      depth: 1.15,
      rotate: -4.2,
      zIndex: 3,
    },
    {
      slot: 'motion-frame',
      portfolioRef: 'motion-03',
      label: 'Silver Motion Frame',
      artStyle: 'silver-motion',
      depth: 0.85,
      rotate: 2.8,
      zIndex: 6,
    },
  ],
};
