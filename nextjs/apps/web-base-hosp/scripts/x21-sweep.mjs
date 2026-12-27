#!/usr/bin/env node
/* global console, URL, document -- document chỉ trong page.evaluate */
/**
 * dot-2938 (review165 slice5, X-21): harness re-sweep boundingBox
 * under44 chuẩn cho web-checker — 35 route × desktop/mobile,
 * đếm checkbox + dialog UserSelector, JSON phân route/control.
 *
 * KHÔNG login, KHÔNG chứa mật khẩu, KHÔNG ghi DB: web-checker
 * đăng nhập 1 lần theo giao thức đợt rồi xuất storageState,
 * harness chỉ tái dùng phiên đó. Route bị đá về /login được ghi
 * error (phiên hết hạn) chứ không tính PASS.
 *
 * Chạy (từ nextjs/apps/web-base-hosp, nơi có node_modules):
 *   node scripts/x21-sweep.mjs \
 *     --storage-state /path/storage-state.json \
 *     --build-id <BUILD_ID> --out /path/x21-sweep.json
 * Tùy chọn: --base-url (mặc định http://127.0.0.1:3533),
 * --browser firefox|chromium, --routes /a,/b (mặc định 35),
 * --viewports desktop,mobile, --settle-ms 2500, --no-dialog.
 *
 * Exit: 0 = under44=0 mọi route/viewport + dialog pass;
 *       1 = còn under44/dialog fail/route error;
 *       2 = lỗi tham số/môi trường (thiếu Playwright...).
 * Logic đo thuần ở scripts/x21-sweep-lib.mjs (khóa test dot2938).
 * dot-2949 (review166 slice3b): opener.first() đúng locator JS,
 * chờ cây dialog tải xong mới đo in-dialog, dialogUnder44 đo
 * thật từ summary dialog, lỗi ghi null chưa-đo (khóa dot2949).
 */
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import {
  CONTROL_SELECTOR,
  DIALOG_OPENER_TEXT,
  DIALOG_ROUTE,
  ROUTES_35,
  VIEWPORTS,
  classifyDialogTreeState,
  collectControlsInPage,
  dialogTreeFactsInPage,
  parseArgs,
  summarizeControls,
  summarizeSweep,
} from './x21-sweep-lib.mjs';

const HELP = `x21-sweep — re-sweep boundingBox under44 (${ROUTES_35.length} route x desktop/mobile)
  --storage-state <file>  phiên đã login do web-checker xuất (harness không login)
  --build-id <id>         BUILD_ID của build đang kiểm, ghi vào JSON
  --out <file>            ghi JSON ra file (mặc định in stdout)
  --base-url <url>        mặc định http://127.0.0.1:3533
  --browser <name>        firefox (mặc định) | chromium
  --routes </a,/b>        mặc định đúng 35 route chuẩn
  --viewports <list>      desktop,mobile (mặc định cả hai)
  --settle-ms <n>         chờ sau goto, mặc định 2500
  --no-dialog             bỏ lượt dialog UserSelector
Exit 0 PASS / 1 còn under44 hoặc error / 2 lỗi tham số-môi trường`;

async function loadBrowserType(name) {
  try {
    const pw = await import('@playwright/test');
    return pw[name];
  } catch {
    throw new Error(
      'không nạp được @playwright/test — chạy từ nextjs/apps/web-base-hosp (có node_modules)',
    );
  }
}

async function sweepRoute(page, opts, route, viewportName) {
  const row = { route, viewport: viewportName };
  try {
    const resp = await page.goto(opts.baseUrl + route, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await page.waitForTimeout(opts.settleMs);
    row.http = resp ? resp.status() : null;
    row.url = page.url();
    if (new URL(row.url).pathname === '/login' && route !== '/login') {
      row.error = 'redirect /login — phiên hết hạn hoặc chưa login';
      return row;
    }
    const collected = await page.evaluate(collectControlsInPage, {
      selector: CONTROL_SELECTOR,
      scopeSelector: null,
    });
    // dot-2949: scope không tìm thấy là lỗi đo, không phải
    // trang 0 control under44=0.
    if (!collected.found) {
      throw new Error('không tìm thấy phạm vi đo toàn trang');
    }
    Object.assign(row, summarizeControls(collected.controls));
    row.overflowPx = collected.overflowPx;
  } catch (err) {
    row.error = String(err?.message ?? err).slice(0, 300);
  }
  return row;
}

/**
 * Lượt dialog: mở UserSelector, đo riêng trong dialog, Escape.
 * dot-2949 (review166 slice3b, bằng chứng live r165): locator
 * JS là opener.first() (bản cũ thiếu () ném lỗi cả 2
 * viewport); chờ cây dialog tải xong mới đo in-dialog (đo lúc
 * loading sót checkbox cây); mọi lỗi ghi dialogUnder44=null
 * (chưa đo), không để số 0 của lượt quét trang trình như đã đo.
 */
async function sweepDialog(page, opts, viewportName) {
  const check = {
    route: DIALOG_ROUTE,
    viewport: viewportName,
    dialogUnder44: null,
  };
  try {
    const resp = await page.goto(opts.baseUrl + DIALOG_ROUTE, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    });
    await page.waitForTimeout(opts.settleMs);
    check.http = resp ? resp.status() : null;
    if (new URL(page.url()).pathname === '/login') {
      return { ...check, status: 'error', error: 'redirect /login' };
    }
    const opener = page
      .locator('button[aria-haspopup="dialog"]')
      .filter({ hasText: DIALOG_OPENER_TEXT });
    check.openerCount = await opener.count();
    if (check.openerCount === 0) {
      return { ...check, status: 'error', error: 'không thấy nút mở dialog' };
    }
    await opener.first().focus();
    await page.keyboard.press('Enter');
    await page
      .locator('[role="dialog"]')
      .first()
      .waitFor({ state: 'visible', timeout: 15_000 });
    // Chờ cây tải xong: poll dữ kiện trong trang tới khi hết
    // loading và có checkbox người dùng thật ('loaded'). Cây
    // lỗi/rỗng/mất hộp hoặc quá 30s là error chưa-đo, không đo
    // chrome hộp rồi báo under44=0.
    const deadline = Date.now() + 30_000;
    for (;;) {
      const facts = await page.evaluate(dialogTreeFactsInPage);
      check.treeState = classifyDialogTreeState(facts);
      check.treeCheckboxCount = facts.checkboxCount;
      if (check.treeState === 'loaded') break;
      if (check.treeState !== 'loading') {
        throw new Error(
          `cây dialog ở trạng thái ${check.treeState} — chưa đo được in-dialog`,
        );
      }
      if (Date.now() >= deadline) {
        throw new Error(
          'cây dialog chưa tải xong sau 30s — chưa đo được in-dialog',
        );
      }
      await page.waitForTimeout(250);
    }
    // Layout ổn định sau khi cây render trước khi đo hộp.
    await page.waitForTimeout(300);
    const collected = await page.evaluate(collectControlsInPage, {
      selector: CONTROL_SELECTOR,
      scopeSelector: '[role="dialog"]',
    });
    if (!collected.found) {
      throw new Error('không tìm thấy phạm vi dialog để đo');
    }
    check.summary = summarizeControls(collected.controls);
    if (check.summary.controlsMeasured === 0) {
      throw new Error('dialog không có control nào đo được');
    }
    check.dialogUnder44 = check.summary.under44;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    check.closedAfterEscape =
      (await page.locator('[role="dialog"]').count()) === 0;
    check.focusReturned = await page.evaluate(
      (text) =>
        (document.activeElement?.innerText ?? '').includes(text),
      DIALOG_OPENER_TEXT,
    );
    check.status =
      check.summary.under44 === 0 &&
      check.closedAfterEscape &&
      check.focusReturned
        ? 'pass'
        : 'fail';
  } catch (err) {
    check.status = 'error';
    // Lỗi là chưa đo: null, không nuốt thành 0.
    check.dialogUnder44 = null;
    check.error = String(err?.message ?? err).slice(0, 300);
  }
  return check;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`x21-sweep: ${err.message}\n${HELP}`);
    process.exit(2);
  }
  if (opts.help) {
    // eslint-disable-next-line no-console -- help ra stdout
    console.log(HELP);
    return;
  }
  let browser;
  try {
    const browserType = await loadBrowserType(opts.browser);
    browser = await browserType.launch();
  } catch (err) {
    console.error(`x21-sweep: ${err.message}`);
    process.exit(2);
  }
  const routeResults = [];
  const dialogChecks = [];
  try {
    for (const viewportName of opts.viewports) {
      const context = await browser.newContext({
        viewport: VIEWPORTS[viewportName],
        ...(opts.storageState
          ? { storageState: opts.storageState }
          : {}),
      });
      const page = await context.newPage();
      // Chỉ điều hướng + mở/Escape dialog, không bấm lưu/gửi form.
      // Không chặn POST: BFF đọc dữ liệu qua POST, chặn sẽ làm
      // trang thiếu control và sai mẫu số.
      for (const route of opts.routes) {
        routeResults.push(
          await sweepRoute(page, opts, route, viewportName),
        );
      }
      if (opts.dialog) {
        dialogChecks.push(await sweepDialog(page, opts, viewportName));
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  // Gắn dialogCheck vào hàng route dialog để verdict tổng hợp.
  for (const check of dialogChecks) {
    const row = routeResults.find(
      (r) => r.route === DIALOG_ROUTE && r.viewport === check.viewport,
    );
    if (row) row.dialogCheck = check;
  }
  // dot-2949: truyền dialogChecks riêng để check không gắn
  // được vào hàng route vẫn vào verdict/dialogUnder44 thật.
  const summary = summarizeSweep(routeResults, dialogChecks);
  const report = {
    schema: 'x21-sweep/v1',
    generatedAt: new Date().toISOString(),
    baseUrl: opts.baseUrl,
    buildId: opts.buildId,
    browser: opts.browser,
    viewports: Object.fromEntries(
      opts.viewports.map((v) => [v, VIEWPORTS[v]]),
    ),
    routesExpected: opts.routes.length,
    dialogChecks,
    summary,
    routes: routeResults,
  };
  const json = JSON.stringify(report, null, 2);
  if (opts.out) {
    writeFileSync(opts.out, `${json}\n`);
    console.error(
      `x21-sweep: verdict=${summary.verdict} ` +
        opts.viewports
          .map(
            (v) =>
              `${v} under44=${summary.byViewport[v].totalUnder44} ` +
              `dialogUnder44=${summary.byViewport[v].dialogUnder44 ?? 'chưa-đo'} ` +
              `routesClean=${summary.byViewport[v].routesClean}/${summary.byViewport[v].routes}`,
          )
          .join(' · ') +
        ` → ${opts.out}`,
    );
  } else {
    // eslint-disable-next-line no-console -- JSON ra stdout khi không --out
    console.log(json);
  }
  process.exit(summary.verdict === 'PASS' ? 0 : 1);
}

await main();
