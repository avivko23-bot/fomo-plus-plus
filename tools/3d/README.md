# Background renders

- `moon.py` → `art/moon.webp`: procedural moon (3D-noise terrain, maria, ~5,000 craters, cast shadows at the terminator).
  `python3 moon.py ../../art/moon.webp` (needs numpy, Pillow).
- `astro.js` + `render.js` → astronaut: three.js scene rendered in headless Chromium (software WebGL).
      npm i three esbuild
      npx esbuild astro.js --bundle --format=iife --outfile=astro.bundle.js
      node render.js astro-2x.png 2000 2300 1.0   # needs Playwright's Chromium
  Then crop to the figure and save 820 px wide as `art/astronaut.webp` (WebP with alpha).
