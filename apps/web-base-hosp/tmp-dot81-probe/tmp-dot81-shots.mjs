#!/usr/bin/env node
/**
 * Chụp ảnh §10.5 dot-81 — danh mục thuốc / thu phí / vật tư (Base HOSP, staging 3527).
 * Tái dùng session E2E /tmp/dot81-storage.json (KHÔNG login lại).
 * Đo tràn ngang: documentElement.scrollWidth - clientWidth (0px mới đạt).
 * Ảnh + manifest.json + _raw.jsonl vào apps/web-base-hosp/shots/dot-81/.
 */
import { firefox } from '@playwright/test'; // gói 'playwright' không có sẵn, dùng @playwright/test
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.DOT81_BASE ?? 'http://127.0.0.1:3527';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots', 'dot-81');
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, '_raw.jsonl'), '');

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

async function overflow(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, overflow: de.scrollWidth - de.clientWidth };
  });
}

async function shot(browser, name, viewport, url, waitTestId) {
  const ctx = await browser.newContext({ viewport, storageState: '/tmp/dot81-storage.json' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
  if (waitTestId) await page.getByTestId(waitTestId).first().waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForTimeout(400);
  const ov = await overflow(page);
  const file = `${name}.png`;
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  await ctx.close();
  const rec = { file, page: url, viewport: `${viewport.width}x${viewport.height}`, ...ov, at: new Date().toISOString() };
  appendFileSync(join(OUT, '_raw.jsonl'), JSON.stringify(rec) + '\n');
  console.log(`${file} viewport=${viewport.width}x${viewport.height} overflow=${ov.overflow}px`);
  return rec;
}

const browser = await firefox.launch();
const results = [];
try {
  results.push(await shot(browser, '01-desktop-danh-muc-thuoc', VIEWPORTS.desktop, '/du-lieu-co-ban/danh-muc-thuoc', 'medicine-search-row'));
  results.push(await shot(browser, '02-desktop-danh-muc-thu-phi', VIEWPORTS.desktop, '/du-lieu-co-ban/danh-muc-thu-phi', 'charge-item-search-row'));
  results.push(await shot(browser, '03-desktop-vat-tu', VIEWPORTS.desktop, '/du-lieu-co-ban/vat-tu', 'material-search-empty'));
  results.push(await shot(browser, '04-desktop-chi-tiet-thuoc', VIEWPORTS.desktop, '/du-lieu-co-ban/danh-muc-thuoc/01002022', 'medicine-detail-name'));
  results.push(await shot(browser, '05-mobile-danh-muc-thuoc', VIEWPORTS.mobile, '/du-lieu-co-ban/danh-muc-thuoc', 'medicine-search-row'));
  results.push(await shot(browser, '06-mobile-danh-muc-thu-phi', VIEWPORTS.mobile, '/du-lieu-co-ban/danh-muc-thu-phi', 'charge-item-search-row'));
  results.push(await shot(browser, '07-mobile-vat-tu', VIEWPORTS.mobile, '/du-lieu-co-ban/vat-tu', 'material-search-empty'));
  results.push(await shot(browser, '08-mobile-chi-tiet-thuoc', VIEWPORTS.mobile, '/du-lieu-co-ban/danh-muc-thuoc/01002022', 'medicine-detail-name'));
} finally {
  await browser.close();
}
const manifest = {
  dot: 'dot-81',
  pages: [
    '/du-lieu-co-ban/danh-muc-thuoc',
    '/du-lieu-co-ban/danh-muc-thu-phi',
    '/du-lieu-co-ban/vat-tu',
    '/du-lieu-co-ban/danh-muc-thuoc/01002022',
  ],
  base: BASE,
  shots: results,
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('MANIFEST', JSON.stringify(results.map((r) => `${r.file}:${r.overflow}px`)));
