#!/usr/bin/env node
/**
 * Chụp ảnh §4 dot-79 — /dashboard-van-hanh (Sett, staging 3528).
 * Tái dùng session E2E /tmp/dot79-storage.json (KHÔNG login lại).
 * Đo tràn ngang: documentElement.scrollWidth - clientWidth (0px mới đạt).
 * Ảnh + manifest vào apps/web-sett/shots/dot-79/.
 * Chạy sau khi E2E dot-79 đã login 1 lần và lưu storageState.
 */
import { firefox } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.DOT79_BASE ?? 'http://127.0.0.1:3528';
const STORAGE = process.env.DOT79_STORAGE ?? '/tmp/dot79-storage.json';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'shots', 'dot-79');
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

async function shot(browser, name, viewport) {
  const ctx = await browser.newContext({ viewport, storageState: STORAGE });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/dashboard-van-hanh`, { waitUntil: 'load' });
  await page.getByTestId('admin-ops-dashboard').waitFor({ state: 'visible', timeout: 30000 });
  // Chờ KPI góc quản trị có số (không còn "Đang tải...").
  await page.getByTestId('admin-kpi-depts').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(500);
  const ov = await overflow(page);
  const file = `${name}.png`;
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  await ctx.close();
  console.log(`${file} viewport=${viewport.width}x${viewport.height} overflow=${ov.overflow}px`);
  return { file, viewport: `${viewport.width}x${viewport.height}`, ...ov };
}

if (!existsSync(STORAGE)) {
  console.error(`Thieu storageState ${STORAGE} — chay E2E dot-79 truoc (login 1 lan).`);
  process.exit(1);
}
const browser = await firefox.launch();
const results = [];
try {
  results.push(await shot(browser, '01-desktop', VIEWPORTS.desktop));
  results.push(await shot(browser, '02-mobile', VIEWPORTS.mobile));
} finally {
  await browser.close();
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ base: BASE, results }, null, 2));
console.log('OK', JSON.stringify(results));
