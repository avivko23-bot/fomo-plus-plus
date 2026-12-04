const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [out, w, h, exposure] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.setContent('<html><body style="margin:0;background:transparent"></body></html>');
  await p.addScriptTag({ path: __dirname + '/astro.bundle.js' });
  const t0 = Date.now();
  const url = await p.evaluate(o => window.RENDER(o), { w: +w, h: +h, exposure: +(exposure || 1) });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('rendered in', ((Date.now() - t0) / 1000).toFixed(1) + 's ->', out);
  await b.close();
})();
