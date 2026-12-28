#!/usr/bin/env node
/* global console, fetch, URL, AbortSignal */
/**
 * pilot100-round — harness chạy một vòng pilot demo 100 vòng
 * web-base-hosp (dot-3034, theo mẫu scripts/x21-sweep.mjs và thiết
 * kế slice10). Bốn chế độ:
 *
 * 1. Mặc định DRY-RUN: không đăng nhập, không mạng, không ghi — quét
 *    kiểm kê thật từ mã (69 trang, 41 tuyến BFF, 271 action) đối
 *    chiếu mẫu số và in kế hoạch vòng.
 * 2. --inventory: xuất toàn bộ kiểm kê trang/tuyến/action/controller
 *    dạng JSON máy đọc (không mạng).
 * 3. --run-guest: vòng thật persona P6 khách chưa đăng nhập, chỉ
 *    GET: mọi trang trong phải đá về đăng nhập, tuyến BFF bảo vệ
 *    phải chặn khách, trang/tuyến công khai phải sạch. Không POST.
 * 4. --run --storage-state <f>: vòng thật có phiên bằng Playwright
 *    Firefox, tái dùng phiên web-checker xuất sau đúng một lần đăng
 *    nhập; harness không chứa mật khẩu, chặn fail-closed mọi ghi
 *    không mang dấu ZZFAKE, chụp desktop+mobile, thu console.
 *
 * Exit: 0 = PASS/khớp kiểm kê; 1 = FAIL vòng hoặc lệch kiểm kê;
 * 2 = tham số/môi trường sai (portal chưa chạy, thiếu Playwright,
 * thiếu storageState). Vòng FAIL/BLOCKED không đếm vào 100.
 *
 * Dùng (từ nextjs/apps/web-base-hosp):
 *   node scripts/pilot100-round.mjs [--round N] [--json]
 *   node scripts/pilot100-round.mjs --inventory
 *   node scripts/pilot100-round.mjs --round 9 --run-guest --out <json>
 *   node scripts/pilot100-round.mjs --round N --run \
 *     --storage-state <f> --evidence-dir <thư mục> --build-id <id>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  SURFACE,
  VIEWPORTS,
  bandForRound,
  buildPilotMatrix,
  coverageReport,
  classifyGuestBff,
  classifyGuestPage,
  concretizeRoute,
  inventoryDiff,
  isAllowedWrite,
  parseArgs,
  planRound,
  routesForBand,
  scenarioForRound,
  scanInventory,
  summarizeChecks,
  validateArgs,
} from './pilot100-lib.mjs';

const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HELP = `pilot100-round — một vòng pilot demo 100 vòng web-base-hosp
  --round N           vòng 1..100 (mặc định 1)
  --json              xuất JSON máy đọc
  --inventory         xuất kiểm kê 69 trang/41 tuyến BFF/271 action (không mạng)
  --matrix            xuất ma trận phân bổ 100 vòng + báo cáo phủ (không mạng)
  --run-guest         vòng thật P6 không đăng nhập, chỉ GET, không POST
  --run               vòng thật có phiên (bắt buộc --storage-state)
  --storage-state <f> phiên web-checker xuất sau 1 lần đăng nhập
  --evidence-dir <d>  thư mục ảnh/JSON bằng chứng vòng có phiên
  --out <f>           ghi JSON kết quả ra tệp
  --build-id <id>     BUILD_ID bản đang kiểm, ghi vào bằng chứng
  --base-url <url>    mặc định http://127.0.0.1:3533
Mặc định dry-run: không đăng nhập, không mạng, không ghi dữ liệu.
Exit 0 PASS / 1 FAIL / 2 tham số-môi trường`;

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log(HELP);
  process.exit(0);
}
const argError = validateArgs(args);
if (argError) {
  console.error(`Lỗi: ${argError}`);
  process.exit(2);
}

const inventory = scanInventory(APP_ROOT);
const diffs = inventoryDiff(inventory);

function emit(result, exitCode) {
  if (args.out) writeFileSync(args.out, `${JSON.stringify(result, null, 2)}\n`);
  if (args.json || args.out || args.inventory || args.matrix) console.log(JSON.stringify(result, null, 2));
  process.exit(exitCode);
}

if (args.inventory) {
  emit(
    { mode: 'inventory', login: false, network: false, writes: false, counts: inventory.counts, diffs, ...inventory },
    diffs.length === 0 ? 0 : 1,
  );
}

if (args.matrix) {
  const matrix = buildPilotMatrix(inventory);
  const coverage = coverageReport(inventory, matrix);
  emit(
    {
      mode: 'matrix', login: false, network: false, writes: false, posts: 0,
      counts: inventory.counts, diffs, coverage,
      rounds: matrix.map(({ familyControllers, ...r }) => r),
    },
    diffs.length === 0 && coverage.ok ? 0 : 1,
  );
}

/** Thân phản hồi có dấu hiệu lỗi dù HTTP 200 (bài học gstack). */
function bodyLooksError(text) {
  return /"error"\s*:\s*"(?!")|Internal Server Error|Application error/i.test(text.slice(0, 4000));
}

async function guestGet(path) {
  const resp = await fetch(`${args.baseUrl}${path}`, {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  const text = await resp.text();
  return { status: resp.status, location: resp.headers.get('location'), bodyError: bodyLooksError(text) };
}

async function runGuest() {
  const checks = [];
  let health;
  try {
    health = await guestGet('/api/health');
  } catch (err) {
    emit(
      {
        mode: 'run-guest',
        round: args.round,
        persona: 'P6',
        login: false,
        writes: false,
        conclusion: 'BLOCKED',
        reason: `portal không trả lời tại ${args.baseUrl} (${err.cause?.code ?? err.message}); vòng cần portal chạy, để web-checker/parent dựng staging rồi chạy lại`,
        buildId: args.buildId,
      },
      2,
    );
  }
  checks.push({ kind: 'bff', route: '/api/health', status: health.status, ...classifyGuestBff('/api/health', health.status, health.bodyError) });
  for (const route of inventory.pages) {
    const path = concretizeRoute(route);
    try {
      const r = await guestGet(path);
      checks.push({ kind: 'page', route, path, status: r.status, location: r.location, ...classifyGuestPage(route, r.status, r.location, r.bodyError) });
    } catch (err) {
      checks.push({ kind: 'page', route, path, pass: false, reason: `lỗi mạng: ${err.message}` });
    }
  }
  for (const route of inventory.bffRoutes) {
    if (route === '/api/health') continue;
    const path = concretizeRoute(route);
    try {
      const r = await guestGet(path);
      checks.push({ kind: 'bff', route, path, status: r.status, location: r.location, ...classifyGuestBff(route, r.status, r.bodyError) });
    } catch (err) {
      checks.push({ kind: 'bff', route, path, pass: false, reason: `lỗi mạng: ${err.message}` });
    }
  }
  const summary = summarizeChecks(checks);
  emit(
    {
      mode: 'run-guest',
      round: args.round,
      persona: 'P6',
      login: false,
      writes: false,
      posts: 0,
      baseUrl: args.baseUrl,
      buildId: args.buildId,
      inventoryCounts: inventory.counts,
      inventoryDiffs: diffs,
      ...summary,
      failures: checks.filter((c) => !c.pass),
      checks,
    },
    summary.conclusion === 'PASS' && diffs.length === 0 ? 0 : 1,
  );
}

async function runWithSession() {
  let firefox;
  try {
    ({ firefox } = await import('@playwright/test'));
  } catch {
    console.error('Lỗi: không nạp được @playwright/test — chạy từ nextjs/apps/web-base-hosp (có node_modules)');
    process.exit(2);
  }
  const band = bandForRound(args.round);
  const scenario = scenarioForRound(args.round);
  const routes = scenario?.routes?.length ? scenario.routes : routesForBand(band, inventory.pages);
  const evidenceDir = args.evidenceDir ?? `/tmp/pilot100-round-${String(args.round).padStart(3, '0')}`;
  mkdirSync(evidenceDir, { recursive: true });
  const blockedWrites = [];
  const checks = [];
  const browser = await firefox.launch({ headless: true });
  try {
    for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
      const context = await browser.newContext({ viewport, storageState: args.storageState });
      await context.route('**/*', async (route) => {
        const req = route.request();
        if (isAllowedWrite(req.method(), req.url(), req.postData() ?? '', inventory.readActions)) return route.continue();
        blockedWrites.push({ method: req.method(), url: req.url() });
        return route.abort('blockedbyclient');
      });
      const page = await context.newPage();
      for (const route of routes) {
        const consoleErrors = [];
        const onConsole = (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        };
        const onPageError = (err) => consoleErrors.push(String(err));
        page.on('console', onConsole);
        page.on('pageerror', onPageError);
        let status = null;
        let error = null;
        try {
          const resp = await page.goto(`${args.baseUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
          status = resp ? resp.status() : null;
          await page.waitForTimeout(1500);
        } catch (err) {
          error = err.message;
        }
        page.off('console', onConsole);
        page.off('pageerror', onPageError);
        const finalPath = new URL(page.url()).pathname;
        const sessionLost = finalPath === '/login' && route !== '/login';
        // Đo giao diện thật: tràn ngang, control tương tác dưới 44px,
        // tiêu đề/nội dung (không chỉ mã trạng thái).
        const metrics = error ? null : await page.evaluate(() => {
          const els = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')];
          const under44 = els.filter((el) => {
            const r = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && (r.height < 44 || r.width < 24);
          }).map((el) => `${el.tagName}:${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}`);
          return {
            title: document.title,
            h1: document.querySelector('h1')?.textContent?.trim() ?? null,
            overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
            under44Count: under44.length,
            under44Sample: under44.slice(0, 8),
            textHead: (document.body?.innerText ?? '').slice(0, 300),
          };
        }).catch(() => null);
        const bodyError = metrics ? /Application error|Internal Server Error/i.test(metrics.textHead) : false;
        const pass = !error && status !== null && status < 500 && !sessionLost
          && consoleErrors.length === 0 && !bodyError
          && (metrics?.overflowPx ?? 0) === 0 && (metrics?.under44Count ?? 0) === 0;
        checks.push({
          kind: 'page',
          viewport: viewportName,
          route,
          status,
          finalPath,
          consoleErrors,
          metrics,
          pass,
          reason: error ?? (sessionLost ? 'đá về /login — phiên hết hạn'
            : bodyError ? 'thân trang báo lỗi ứng dụng'
            : consoleErrors.length ? 'console có lỗi'
            : (metrics?.overflowPx ?? 0) > 0 ? `tràn ngang ${metrics.overflowPx}px`
            : (metrics?.under44Count ?? 0) > 0 ? `${metrics.under44Count} control dưới 44px`
            : 'trang tải sạch'),
        });
        await page.screenshot({ path: join(evidenceDir, `${viewportName}-${route.replace(/\//g, '_') || 'home'}.png`) }).catch(() => {});
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  const summary = summarizeChecks(checks);
  const conclusion = summary.conclusion === 'PASS' && blockedWrites.length === 0 ? 'PASS' : 'FAIL';
  const result = {
    mode: 'run',
    round: args.round,
    family: band.family,
    scenario,
    personas: band.personas,
    login: false,
    harnessLogins: 0,
    writesOnlyZzfake: true,
    blockedWrites,
    baseUrl: args.baseUrl,
    buildId: args.buildId,
    evidenceDir,
    inventoryCounts: inventory.counts,
    inventoryDiffs: diffs,
    ...summary,
    conclusion,
    failures: checks.filter((c) => !c.pass),
    checks,
  };
  writeFileSync(join(evidenceDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`);
  emit(result, conclusion === 'PASS' && diffs.length === 0 ? 0 : 1);
}

if (args.runGuest) await runGuest();
else if (args.run) await runWithSession();
else {
  const plan = {
    mode: 'dry-run',
    login: false,
    network: false,
    writes: false,
    surface: SURFACE,
    inventoryCounts: inventory.counts,
    inventoryDiffs: diffs,
    bandRoutes: routesForBand(bandForRound(args.round), inventory.pages),
    allocation: buildPilotMatrix(inventory).find((r) => r.round === args.round),
    ...planRound(args.round),
  };
  if (args.json || args.out) emit(plan, diffs.length === 0 ? 0 : 1);
  console.log(`Pilot 100 vòng — dry-run vòng ${plan.round}/100: ${plan.familyLabel}`);
  console.log(`Persona: ${plan.personas.map((p) => `${p.id} ${p.label}`).join('; ')}`);
  console.log(
    `Kiểm kê mã thật: ${inventory.counts.pages} trang, ${inventory.counts.bffRoutes} tuyến BFF, ${inventory.counts.allowlistTotal} action (${inventory.counts.allowlistRead} đọc + ${inventory.counts.allowlistWrite} ghi, ${inventory.counts.controllers} controller), ${inventory.counts.knownMenuHrefs} href menu.`,
  );
  console.log(diffs.length === 0 ? 'Kiểm kê khớp mẫu số đã duyệt.' : `LỆCH KIỂM KÊ: ${diffs.join('; ')}`);
  console.log(`Trang thuộc họ vòng này: ${plan.bandRoutes.length}`);
  plan.steps.forEach((s, i) => console.log(`  Bước ${i + 1}: ${s}`));
  console.log('An toàn: tối đa 1 lần đăng nhập/vòng, POST chỉ ZZFAKE, harness không giữ mật khẩu, chụp desktop+mobile.');
  console.log(`Quy tắc đếm: ${plan.failRule}`);
  console.log('Dry-run kết thúc: không đăng nhập, không mạng, không ghi dữ liệu.');
  process.exit(diffs.length === 0 ? 0 : 1);
}
