# Background renders

- `moon.py` → `art/moon.webp`: procedural moon (3D-noise terrain, maria, ~5,000 craters, cast shadows at the terminator).
  `python3 moon.py ../../art/moon.webp` (needs numpy, Pillow).
- `astro.js` + `render.js` → astronaut: three.js scene rendered in headless Chromium (software WebGL).
      npm i three esbuild
      npx esbuild astro.js --bundle --format=iife --outfile=astro.bundle.js
      node render.js astro-2x.png 2000 2300 1.0   # needs Playwright's Chromium
  Then crop to the figure and save 820 px wide as `art/astronaut.webp` (WebP with alpha).
- `avatars.js` + `render-avatars.js` → `terminal/av/0..47.webp`: the terminal's trader avatars. Vinyl-toy busts
  (4 head shapes, 6 eye styles, 5 mouths, 8 hats, 16 palettes), seeded so every index is stable.
      npx esbuild avatars.js --bundle --format=iife --outfile=avatars.bundle.js
      node render-avatars.js out 48 720           # writes out/av-N.png + out/manifest.json
  Then resize to 384 px, save as WebP (q≈84) into `terminal/av/N.webp`, and write each avatar's
  backdrop pair to `terminal/av/bg.json` (copied into `U.AVBG` in `terminal/js/util.js`).
  Named traders get a rendered avatar; bare wallet addresses keep the eyes mark.
