# Portfolio Asset Management Guide

This portfolio uses a **data-driven placeholder system** inside `scroll-section-animation/`.  
You can add, reorder, hide, or replace every single image and video without editing any HTML or layout code.

---

## 1. Folder Structure

Place your final files in these folders:

```text
scroll-section-animation/
├── faces/                 # Interactive hero 3D-particle portraits (black background)
├── portfolio/
│   ├── posts/             # Social media creatives & Instagram posts
│   ├── posters/           # Promotional posters & print layouts
│   ├── banners/           # Advertising & widescreen campaign banners
│   ├── motion/            # Short-form videos & cinematic edits (.mp4 / .webm)
│   ├── thumbnails/        # Lightweight preview posters for gallery & videos
│   └── featured/          # Heroic artwork for Featured Work 01–03
└── js/data/
    ├── designer-profile.js   # Name, bio, specialties, About portrait, contact links
    ├── featured-work.js      # Top 3 layered featured project panels
    └── portfolio.js          # All gallery items (currently 24 placeholder entries)
```

---

## 2. How to Replace a Placeholder

1. Save your real artwork file into the matching folder (for example `portfolio/posts/post-01.webp`).
2. Open [`js/data/portfolio.js`](js/data/portfolio.js).
3. Find the entry you want to replace (`id: "post-01"`).
4. Update the file path(s) and set `isPlaceholder: false`:

```js
{
  id: 'post-01',
  title: 'Autumn Campaign Launch',
  subtitle: 'Instagram Carousel Cover',
  category: 'social',
  type: 'image',
  src: './portfolio/posts/post-01.webp',
  thumbnail: './portfolio/thumbnails/post-01.webp',
  alt: 'Autumn campaign typographic launch creative',
  aspectRatio: '4/5',
  featured: true,
  span: 1,
  format: 'Instagram Post',
  isPlaceholder: false,
}
```

> **Note:** While `isPlaceholder: true`, the site renders an original abstract SVG graphic composition instead of fetching missing files — so you will never see broken image icons or console 404 errors.

---

## 3. How to Replace a Motion Video

1. Export a lightweight MP4 (`H.264`, muted preview friendly, ideally under `8–12 MB`) into `portfolio/motion/`.
2. Export a sharp poster frame (`.webp` or `.jpg`) into `portfolio/thumbnails/`.
3. Update the entry in `js/data/portfolio.js`:

```js
{
  id: 'motion-01',
  title: 'Kinetic Reel 01',
  subtitle: 'Brand Launch Teaser',
  category: 'motion',
  type: 'video',
  src: './portfolio/motion/motion-01.mp4',
  poster: './portfolio/thumbnails/motion-01.webp',
  aspectRatio: '9/16',
  duration: '00:15',
  format: 'Instagram Reel',
  isPlaceholder: false,
}
```

Videos use `preload="none"` in the filmstrip so nothing downloads until hovered/opened, and only **one** hover preview plays at a time.

---

## 4. Adding New Portfolio Items

Copy any existing object in `PORTFOLIO_ITEMS` inside `js/data/portfolio.js`, give it a unique `id`, update its `src` / `category` / `aspectRatio`, and save.

- The **Selected Works count** updates automatically.
- Category filter buttons only appear when at least one visible item exists in that category.
- The **Load More** button automatically paginates large archives (100+ items).
- Set `span: 2` on wide banners or hero creatives so they span 2 columns on desktop.

---

## 5. Updating Featured Work (Sections 01–03)

Open [`js/data/featured-work.js`](js/data/featured-work.js):
- Place images/video in `portfolio/featured/`.
- Update `title`, `summary`, `meta`, `src` (and `poster` for video), and set `isPlaceholder: false`.
- Keep `portfolioRef` pointing to a matching `id` in `portfolio.js` so clicking opens that project inside the fullscreen viewer.

---

## 6. Reordering & Hiding Entries

- **Reorder:** Move objects up or down inside `PORTFOLIO_ITEMS` in `js/data/portfolio.js`. Top items appear first.
- **Hide without deleting:** Add `hidden: true` to any item object. It will disappear from the gallery, filters, item counter, and motion filmstrip.

---

## 7. Updating Designer Info & Contact Links

Open [`js/data/designer-profile.js`](js/data/designer-profile.js):
- Update `email`, `instagram`, `behance`, or `whatsapp`.
- Any field left as `""` (empty string) is **automatically hidden** from the Contact section.
- Set `emailIsPlaceholder: false` once you enter your real email address.
- Swap `portraitSrc` to change the About section photo.

---

## 8. Recommended Dimensions & Formats

| Asset Type | Aspect Ratio | Recommended Size | Format |
|---|---|---|---|
| Square Social Post | `1:1` | `1080 × 1080` px | `.webp` (q82–88) |
| Vertical Feed Post | `4:5` | `1080 × 1350` px | `.webp` |
| Story / Reel | `9:16` | `1080 × 1920` px | `.webp` / `.mp4` |
| Poster | `2:3` | `1200 × 1800` px | `.webp` |
| Landscape Banner | `16:9` | `1920 × 1080` px | `.webp` |
| Panoramic Banner | `21:9` | `2100 × 900` px | `.webp` |
| Video Thumbnail | Matches video | `720–1080` px wide | `.webp` |
| Motion Video | `9:16` or `16:9` | `1080p`, 24–30fps, H.264 | `.mp4` (under 12 MB) |
| Hero Particle Portrait | `1:1` | `800 × 800` px, pure `#000` bg | `.jpg` / `.webp` |

---

## 9. Creative Playground — Card Spread (`spread-01` .. `spread-07`)

The 7 fanned cards in Section 04 (`CREATIVE PLAYGROUND.`) are managed separately in [`js/data/card-spread.js`](js/data/card-spread.js):

1. Save portrait artworks (`3:4`, recommended `900 × 1200` px `.webp`) into:
   ```text
   portfolio/card-spread/
     spread-01.webp
     spread-02.webp
     spread-03.webp
     spread-04.webp
     spread-05.webp
     spread-06.webp
     spread-07.webp
   ```
2. Open `js/data/card-spread.js`, verify `src`, update `title`/`subtitle`, and set `isPlaceholder: false`.
3. Reorder objects in `cardSpreadItems` to change their left-to-right fan order.
4. Set `hidden: true` on any card to temporarily remove it from the deck.

---

## 10. Icon Attribution

UI micro-interaction icons in `js/icons.js` are lightweight vanilla SVG adaptations inspired by **lucide-animated** (`https://github.com/pqoqubbw/icons`, MIT License).
