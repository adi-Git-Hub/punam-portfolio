/**
 * Central Designer Profile & Contact Configuration
 * Edit values here — UI updates automatically with no component changes.
 * Leave any contact link empty ("") to hide it until ready.
 */
export const DESIGNER_PROFILE = {
  brand: 'MISS PANDE.',
  wordmark: 'MISS PANDE',
  role: 'Graphic Designer & Motion Artist',
  tagline: 'Creating visual identities, digital campaigns and moving experiences.',
  eyebrow: 'Selected Archive · Visual & Motion',
  location: 'Independent Practice',
  availability: 'Available for select commissions',
  portraitSrc: './faces/face-1.webp',
  portraitAlt: 'Monochrome portrait of Miss Pande',
  about: {
    heading: 'Design crafted for attention and rhythm.',
    paragraphs: [
      'Miss Pande is an independent graphic designer and motion artist focused on digital-first visual systems — social media campaigns, promotional posters, advertising banners and short-form cinematic edits.',
      'Each piece pairs disciplined typography with deliberate motion so ideas hold their clarity across every screen, feed and aspect ratio.',
    ],
    specialties: [
      { index: '01', label: 'Social Media Creatives', note: 'Carousels, launch kits & Instagram posts' },
      { index: '02', label: 'Posters & Print Direction', note: 'Promotional visuals & typographic compositions' },
      { index: '03', label: 'Advertising Banners', note: 'Campaign key visuals & multi-format sets' },
      { index: '04', label: 'Motion & Short-Form Video', note: 'Reels, kinetic posters & cinematic edits' },
    ],
  },
  heroFaces: [
    { img: 'face-1.webp', name: 'Miss Pande', role: 'Graphic Designer' },
    { img: 'face-2.webp', name: 'Miss Pande', role: 'Motion Artist' },
    { img: 'face-3.webp', name: 'Miss Pande', role: 'Visual Director' },
  ],
  contact: {
    headlineTop: "LET'S MAKE",
    headlineBottom: 'SOMETHING MOVE.',
    note: 'Open for freelance campaigns, social art direction, posters and motion edits. Update valid links in js/data/designer-profile.js.',
    // Leave any field empty ("") to automatically hide that button.
    email: 'hello@misspande.design',
    emailIsPlaceholder: true,
    instagram: '', // e.g. "https://instagram.com/yourhandle"
    behance: '',   // e.g. "https://behance.net/yourhandle"
    whatsapp: '',  // e.g. "https://wa.me/91XXXXXXXXXX"
  },
};
