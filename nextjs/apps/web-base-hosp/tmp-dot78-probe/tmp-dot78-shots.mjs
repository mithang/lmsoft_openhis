#!/usr/bin/env node
/**
 * Chụp ảnh §10.5 dot-78 — sơ đồ giường /thanh-toan/giuong-benh (Base HOSP, staging 3527).
 * Tái dùng session E2E /tmp/dot78-storage.json (KHÔNG login lại).
 * Đo tràn ngang: documentElement.scrollWidth - clientWidth (0px mới đạt).
 * Ảnh + manifest vào apps/web-base-hosp/shots/dot-78/.
 */
import { firefox } from '@playwright/test'; // gói 'playwright' không có sẵn, dùng @playwright/test
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.DOT78_BASE ?? 'http://127.0.0.1:3527';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots', 'dot-78');
mkdirSync(OUT, { recursive: true });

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

async function shot(browser, name, viewport, setup) {
  const ctx = await browser.newContext({ viewport, storageState: '/tmp/dot78-storage.json' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/thanh-toan/giuong-benh`, { waitUntil: 'load' });
  await page.getByTestId('ward-bed-loading').waitFor({ state: 'hidden', timeout: 20000 });
  if (setup) await setup(page);
  await page.waitForTimeout(400);
  const ov = await overflow(page);
  const file = `${name}.png`;
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  await ctx.close();
  console.log(`${file} viewport=${viewport.width}x${viewport.height} overflow=${ov.overflow}px`);
  return { file, viewport: `${viewport.width}x${viewport.height}`, ...ov };
}

const browser = await firefox.launch();
const results = [];
try {
  results.push(await shot(browser, '01-desktop-mac-dinh', VIEWPORTS.desktop, null));
  results.push(await shot(browser, '02-desktop-chon-giuong-01', VIEWPORTS.desktop, async (p) => {
    await p.getByTestId('bed-cell-01').click();
    await p.getByTestId('patient-summary').waitFor({ state: 'visible', timeout: 10000 });
  }));
  results.push(await shot(browser, '03-desktop-cho-xep-giuong', VIEWPORTS.desktop, async (p) => {
    await p.getByTestId('tab-cho-xep').click();
    await p.getByTestId('waiting-empty').waitFor({ state: 'visible', timeout: 10000 });
  }));
  results.push(await shot(browser, '04-mobile-mac-dinh', VIEWPORTS.mobile, null));
  results.push(await shot(browser, '05-mobile-chon-giuong-01', VIEWPORTS.mobile, async (p) => {
    await p.getByTestId('bed-cell-01').click();
    await p.getByTestId('patient-summary').waitFor({ state: 'visible', timeout: 10000 });
  }));
  results.push(await shot(browser, '06-mobile-cho-xep-giuong', VIEWPORTS.mobile, async (p) => {
    await p.getByTestId('tab-cho-xep').click();
    await p.getByTestId('waiting-empty').waitFor({ state: 'visible', timeout: 10000 });
  }));
} finally {
  await browser.close();
}
const manifest = { dot: 'dot-78', page: '/thanh-toan/giuong-benh', base: BASE, shots: results };
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('MANIFEST', JSON.stringify(results.map((r) => `${r.file}:${r.overflow}px`)));
