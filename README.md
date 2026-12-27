# Miss Pande — Interactive Graphic & Motion Portfolio

Interactive personal portfolio featuring a WebGL2 particle portrait hero, cursor-driven Parallax Cards showcase, filterable Selected Works gallery with fullscreen archive & lightbox, interactive Card Spread playground, and a merged About & Contact section.

## Live Site

Deployed automatically via GitHub Actions to GitHub Pages:

**https://adi-git-hub.github.io/punam-portfolio/**

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Replacing Artwork & Contact Details

See [ASSET_GUIDE.md](ASSET_GUIDE.md) for where to place images/videos and how to update:

- `js/data/portfolio.js` — Gallery items & motion videos
- `js/data/card-spread.js` — Creative Playground fanned cards
- `js/data/featured-work.js` — Parallax showcase curation
- `js/data/designer-profile.js` — Bio, specialties, portrait & contact links
