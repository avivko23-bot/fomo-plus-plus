// Renders the terminal's avatar set: node render-avatars.js <outdir> <count> <size>
// Writes av-<i>.png (transparent) and manifest.json ([{ f, bg }]). Convert to webp afterwards (see README).
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [out, count, size] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.setContent('<html><body style="margin:0;background:transparent"></body></html>');
  await p.addScriptTag({ path: __dirname + '/avatars.bundle.js' });
  const man = [];
  for (let i = 0; i < +count; i++) {
    const res = await p.evaluate((o) => window.AVATAR(o), { seed: i + 1, size: +size });
    fs.writeFileSync(out + '/av-' + i + '.png', Buffer.from(res.url.split(',')[1], 'base64'));
    man.push({ f: 'av-' + i, bg: res.bg, eyes: res.eyes, hat: res.hat });
    process.stdout.write(i + ' ');
  }
  fs.writeFileSync(out + '/manifest.json', JSON.stringify(man));
  await b.close();
})();
