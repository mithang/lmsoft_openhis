#!/usr/bin/env node
/* global console, process, URL */
/**
 * dot-3031: khung chụp ảnh demo Base HOSP — mười sáu màn trong
 * docs/demo-ready-2026-12-30.md, máy tính 1440x900 + điện thoại
 * 390x844, sau đăng nhập.
 *
 * An toàn đăng nhập (bắt buộc):
 * - Mặc định CHẠY KHÔ: chỉ in kế hoạch, không mạng, không trình
 *   duyệt, không đọc mật khẩu. Slice này không chạy đăng nhập.
 * - Chạy thật (--execute) chọn đúng một cách xác thực:
 *   (a) --storage-state <file>: tái dùng phiên người kiểm tra web
 *       đã xuất, script KHÔNG đăng nhập (ưu tiên khi người kiểm
 *       tra web đang chạy); hoặc
 *   (b) --single-login --confirm-single-login + mật khẩu qua biến
 *       môi trường BASEHOSP_E2E_PASSWORD: gửi ĐÚNG MỘT yêu cầu
 *       đăng nhập, sai là dừng, không thử lại (tránh khóa tài
 *       khoản demo), không in mật khẩu hay cookie.
 * - Chỉ đọc: chặn mọi yêu cầu ghi ngoài yêu cầu đăng nhập duy
 *   nhất ở trên; màn bị đá về /login tính là chưa đạt.
 * - Mặc định chỉ cho phép địa chỉ vòng lặp cục bộ để mật khẩu
 *   không rời máy; địa chỉ khác cần --allow-remote tường minh.
 *
 * Chạy khô:  node scripts/demo-screenshots.mjs
 * Chạy thật: node scripts/demo-screenshots.mjs --execute \
 *   --storage-state /path/storage-state.json --out-dir /path/shots
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCREENS = [
  { route: '/login', name: 'Đăng nhập', slug: '01-dang-nhap' },
  { route: '/', name: 'Trang tổng quan', slug: '02-tong-quan' },
  { route: '/gioi-thieu', name: 'Giới thiệu nền tảng', slug: '03-gioi-thieu' },
  { route: '/to-chuc', name: 'Quản lý tổ chức', slug: '04-to-chuc' },
  { route: '/to-chuc/khoa-phong', name: 'Khoa / Phòng', slug: '05-khoa-phong' },
  { route: '/to-chuc/nhan-vien', name: 'Nhân viên', slug: '06-nhan-vien' },
  { route: '/to-chuc/nguoi-dung', name: 'Người dùng', slug: '07-nguoi-dung' },
  { route: '/to-chuc/vai-tro', name: 'Vai trò', slug: '08-vai-tro' },
  { route: '/to-chuc/phan-quyen', name: 'Phân quyền', slug: '09-phan-quyen' },
  { route: '/to-chuc/menu', name: 'Menu chức năng', slug: '10-menu' },
  { route: '/du-lieu-co-ban/thuoc', name: 'Thuốc (danh mục)', slug: '11-thuoc' },
  { route: '/du-lieu-co-ban/chan-doan', name: 'Chẩn đoán', slug: '12-chan-doan' },
  { route: '/thanh-toan/hang-muc-phi', name: 'Hạng mục phí', slug: '13-hang-muc-phi' },
  { route: '/thanh-toan/giuong-benh', name: 'Giường bệnh', slug: '14-giuong-benh' },
  { route: '/thong-bao', name: 'Thông báo', slug: '15-thong-bao' },
  { route: '/he-thong/tu-van', name: 'Hội chẩn', slug: '16-hoi-chan' },
];

export const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

export const DEFAULT_BASE_URL = 'http://127.0.0.1:3533';

export function parseArgs(argv) {
  const opts = {
    execute: false,
    baseUrl: DEFAULT_BASE_URL,
    outDir: null,
    storageState: null,
    singleLogin: false,
    confirmSingleLogin: false,
    allowRemote: false,
    settleMs: 2500,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      if (i >= argv.length) throw new Error(`thiếu giá trị cho ${arg}`);
      return argv[i];
    };
    if (arg === '--execute') opts.execute = true;
    else if (arg === '--dry-run') opts.execute = false;
    else if (arg === '--base-url') opts.baseUrl = next();
    else if (arg === '--out-dir') opts.outDir = next();
    else if (arg === '--storage-state') opts.storageState = next();
    else if (arg === '--single-login') opts.singleLogin = true;
    else if (arg === '--confirm-single-login') opts.confirmSingleLogin = true;
    else if (arg === '--allow-remote') opts.allowRemote = true;
    else if (arg === '--settle-ms') opts.settleMs = Number(next());
    else throw new Error(`tham số không rõ: ${arg}`);
  }
  if (!Number.isFinite(opts.settleMs) || opts.settleMs < 0) {
    throw new Error('--settle-ms phải là số không âm');
  }
  return opts;
}

export function validateOpts(opts, env = {}) {
  const url = new URL(opts.baseUrl);
  const loopback = ['127.0.0.1', 'localhost', '::1'].includes(url.hostname);
  if (!loopback && !opts.allowRemote) {
    throw new Error(
      'địa chỉ không phải vòng lặp cục bộ — cần --allow-remote tường minh',
    );
  }
  if (!opts.execute) return { mode: 'dry-run', loginAttempts: 0 };
  if (!opts.outDir) throw new Error('chạy thật cần --out-dir');
  if (opts.storageState && opts.singleLogin) {
    throw new Error('chỉ chọn một cách xác thực: phiên sẵn hoặc đăng nhập một lần');
  }
  if (opts.storageState) return { mode: 'storage-state', loginAttempts: 0 };
  if (opts.singleLogin) {
    if (!opts.confirmSingleLogin) {
      throw new Error('đăng nhập một lần cần --confirm-single-login');
    }
    if (!env.BASEHOSP_E2E_PASSWORD) {
      throw new Error(
        'thiếu BASEHOSP_E2E_PASSWORD — không đoán mật khẩu, không đăng nhập',
      );
    }
    return { mode: 'single-login', loginAttempts: 1 };
  }
  throw new Error(
    'chạy thật cần --storage-state hoặc --single-login --confirm-single-login',
  );
}

export function buildPlan(opts) {
  return {
    baseUrl: opts.baseUrl,
    screens: SCREENS.length,
    viewports: VIEWPORTS.map((v) => `${v.name} ${v.width}x${v.height}`),
    totalShots: SCREENS.length * VIEWPORTS.length,
    routes: SCREENS.map((s) => s.route),
  };
}

async function runExecute(opts, auth) {
  let playwright;
  try {
    playwright = await import('@playwright/test');
  } catch {
    throw new Error(
      'không nạp được @playwright/test — chạy từ nextjs/apps/web-base-hosp',
    );
  }
  mkdirSync(opts.outDir, { recursive: true });
  const browser = await playwright.firefox.launch();
  const manifest = {
    baseUrl: opts.baseUrl,
    authMode: auth.mode,
    loginAttempts: 0,
    blockedWrites: [],
    shots: [],
  };
  try {
    const context = await browser.newContext(
      opts.storageState ? { storageState: opts.storageState } : {},
    );
    // Chỉ đọc: chặn mọi yêu cầu ghi; đăng nhập duy nhất đi qua
    // context.request (không qua trang) nên không bị chặn ở đây.
    await context.route('**/*', async (route) => {
      const method = route.request().method();
      if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
        manifest.blockedWrites.push(`${method} ${route.request().url()}`);
        await route.abort();
        return;
      }
      await route.continue();
    });

    if (auth.mode === 'single-login') {
      manifest.loginAttempts = 1;
      const res = await context.request.post(`${opts.baseUrl}/api/auth/login`, {
        // Khai Origin như trình duyệt thật (chống giả mạo yêu cầu).
        headers: { Origin: new URL(opts.baseUrl).origin },
        data: {
          username: process.env.BASEHOSP_DEMO_USER ?? '000000',
          password: process.env.BASEHOSP_E2E_PASSWORD,
        },
      });
      if (!res.ok()) {
        throw new Error(
          `đăng nhập duy nhất thất bại (HTTP ${res.status()}) — dừng, không thử lại`,
        );
      }
    }

    const page = await context.newPage();
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const screen of SCREENS) {
        const row = {
          route: screen.route,
          name: screen.name,
          viewport: viewport.name,
          file: `${viewport.name}/${screen.slug}.png`,
        };
        try {
          const resp = await page.goto(opts.baseUrl + screen.route, {
            waitUntil: 'domcontentloaded',
            timeout: 60_000,
          });
          await page.waitForTimeout(opts.settleMs);
          row.http = resp ? resp.status() : null;
          row.url = page.url();
          row.title = await page.title();
          row.overflowPx = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          );
          const landedLogin = new URL(row.url).pathname === '/login';
          if (landedLogin && screen.route !== '/login') {
            row.error = 'bị đá về /login — phiên hết hạn hoặc chưa đăng nhập';
          } else {
            mkdirSync(join(opts.outDir, viewport.name), { recursive: true });
            await page.screenshot({ path: join(opts.outDir, row.file) });
            row.ok = row.http !== null && row.http < 400 && row.overflowPx <= 0;
          }
        } catch (err) {
          row.error = String(err?.message ?? err).slice(0, 300);
        }
        manifest.shots.push(row);
      }
    }
    await context.close();
  } finally {
    await browser.close();
    writeFileSync(
      join(opts.outDir, 'manifest.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
  }
  const failed = manifest.shots.filter((s) => !s.ok);
  console.log(
    `đã chụp ${manifest.shots.length - failed.length}/${manifest.shots.length} ảnh, ` +
      `đăng nhập ${manifest.loginAttempts} lần, chặn ghi ${manifest.blockedWrites.length}`,
  );
  return failed.length === 0 && manifest.blockedWrites.length === 0 ? 0 : 1;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const auth = validateOpts(opts, process.env);
  if (!opts.execute) {
    console.log(JSON.stringify({ mode: 'dry-run', ...buildPlan(opts) }, null, 2));
    console.log(
      'Chạy khô: không mạng, không đăng nhập. Chạy thật cần --execute kèm ' +
        '--storage-state hoặc --single-login --confirm-single-login.',
    );
    return 0;
  }
  return runExecute(opts, auth);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      console.error(String(err?.message ?? err));
      process.exitCode = 2;
    });
}
