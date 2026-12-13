/**
 * Chup anh §10.5 dot-77 (KHONG commit file nay vao anh — chi la script chay 1 lan;
 * anh + manifest nam trong apps/web-base-hosp/shots/dot77/).
 * Dung lai storageState /tmp/dot77-storage.json (login dung 1 lan o globalSetup E2E,
 * KHONG login lai). Firefox 1555. Do tran ngang (scrollWidth - clientWidth) moi trang
 * x viewport, luu vao manifest.json.
 */
const { firefox } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const BASE = 'http://127.0.0.1:3526';
const OUT = path.join(__dirname, '..', 'shots', 'dot77');
const PAGES = [
  { name: 'nha-cung-cap-thuoc', url: '/du-lieu-co-ban/nha-cung-cap-thuoc', wait: '[data-testid="supplier-search-row"]' },
  { name: 'chi-tiet-00000032', url: '/du-lieu-co-ban/nha-cung-cap-thuoc/00000032', wait: '[data-testid="supplier-detail-name"]' },
];
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

(async () => {
  const browser = await firefox.launch();
  const manifest = { round: 'dot-77', pages: {} };
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      storageState: '/tmp/dot77-storage.json',
    });
    const page = await ctx.newPage();
    for (const p of PAGES) {
      await page.goto(BASE + p.url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector(p.wait, { timeout: 30000 });
      await page.waitForTimeout(800);
      // Mobile: Shell hien nav doc doc tren cung, noi dung trang nam duoi fold —
      // cuon toi tieu de trang roi moi chup de anh thay duoc noi dung (desktop
      // giu nguyen anh viewport vi noi dung da hien). Do tran truoc khi cuon.
      const overflow = await page.evaluate(() => {
        const de = document.documentElement;
        return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, overflowX: de.scrollWidth - de.clientWidth };
      });
      if (vp.name === 'mobile') {
        await page.evaluate(() => document.querySelector('h1')?.scrollIntoView());
        await page.waitForTimeout(400);
      }
      const dir = path.join(OUT, vp.name);
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${p.name}.png`);
      await page.screenshot({ path: file, fullPage: false });
      const key = `${vp.name}/${p.name}`;
      manifest.pages[key] = { url: p.url, viewport: `${vp.width}x${vp.height}`, ...overflow, file: `shots/dot77/${vp.name}/${p.name}.png` };
      console.log(key, JSON.stringify(overflow));
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
  console.log('Wrote', path.join(OUT, 'manifest.json'));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
