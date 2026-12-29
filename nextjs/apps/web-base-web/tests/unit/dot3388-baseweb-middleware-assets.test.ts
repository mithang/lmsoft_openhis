import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/app/manifest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { config, middleware } from '@/middleware';

/**
 * dot-3388 slice 1/6 vòng 8 web-base-web, base V2.2 5dc9c9148.
 * Phạm vi: src/middleware.ts + test này; không đụng route/API/
 * nghiệp vụ, HO71 không đụng, không merge/push.
 *
 * Planning: asset dot-3377 (/icon.svg, /apple-icon.png,
 * /manifest.webmanifest + 3 PNG public manifest tham chiếu) chưa
 * vào exempt của middleware (chỉ có /favicon.ico) nên khách chưa
 * đăng nhập bị rewrite về thân /login 200 text/html, sai
 * content-type, trình duyệt/PWA không nạp được icon/manifest.
 * Review (senior tự approve): theo tiền lệ web-base-hosp
 * dot-3050/3115 — exempt exact-match từng asset trong middleware,
 * cố ý không thêm matcher prefix để biến thể slash/case/prefix lạ
 * vẫn fail-closed; matcher giữ nguyên loại trừ _next/static,
 * _next/image, favicon.ico. Content-type do Next phục vụ theo
 * quy ước file (icon.svg -> image/svg+xml, apple-icon.png ->
 * image/png, manifest.ts -> application/manifest+json) nên
 * middleware chỉ cần qua thẳng (next), không tự đặt header.
 * Development: thêm 6 exact-match vào nhánh exempt đầu middleware
 * (trước kiểm cookie session/SSO nên khách có cookie SSO cũng
 * không bị sso-adopt vì asset).
 * Testing: test này gọi middleware thật bằng NextRequest ở 3
 * trạng thái cookie (khách / chỉ SSO / có session), khóa matcher
 * + exclusion, biến thể lạ fail-closed, trang/API trong giữ
 * nguyên hành vi cũ, và file asset/manifest tham chiếu có thật.
 * Review: quét nguồn middleware không mở prefix /icon, /apple,
 * /manifest; manifest() mọi icon src đều nằm trong exempt.
 * Publishing: commit local cho parent; không merge/push/build.
 */

const ORIGIN = 'http://127.0.0.1:3538';
const appRoot = join(__dirname, '..', '..');

/** Asset được exempt exact-match kèm content-type Next sẽ phục vụ. */
const ASSETS: ReadonlyArray<{ path: string; contentType: string; file: string }> = [
  { path: '/icon.svg', contentType: 'image/svg+xml', file: 'src/app/icon.svg' },
  { path: '/apple-icon.png', contentType: 'image/png', file: 'src/app/apple-icon.png' },
  {
    path: '/manifest.webmanifest',
    contentType: 'application/manifest+json',
    file: 'src/app/manifest.ts',
  },
  { path: '/icon-192.png', contentType: 'image/png', file: 'public/icon-192.png' },
  { path: '/icon-512.png', contentType: 'image/png', file: 'public/icon-512.png' },
  {
    path: '/icon-maskable-512.png',
    contentType: 'image/png',
    file: 'public/icon-maskable-512.png',
  },
  { path: '/favicon.ico', contentType: 'image/x-icon', file: 'src/app/favicon.ico' },
];

function req(path: string, cookie?: string) {
  return new NextRequest(`${ORIGIN}${path}`, {
    headers: { host: '127.0.0.1:3538', ...(cookie ? { cookie } : {}) },
  });
}

const session = `${SESSION_COOKIE}=sess-1`;
const sso = `${SSO_COOKIE}=sso-1`;

function expectPassThrough(res: ReturnType<typeof middleware>) {
  expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  expect(res.headers.get('location')).toBeNull();
  expect(res.status).toBe(200);
}

describe('dot-3388 asset nhận diện/manifest qua thẳng middleware', () => {
  it.each(ASSETS.map((a) => a.path))(
    'khách chưa đăng nhập GET %s: next, không rewrite /login, không redirect',
    (path) => {
      expectPassThrough(middleware(req(path)));
    },
  );

  it.each(ASSETS.map((a) => a.path))(
    'chỉ có cookie SSO GET %s: next, không sso-adopt',
    (path) => {
      expectPassThrough(middleware(req(path, sso)));
    },
  );

  it.each(ASSETS.map((a) => a.path))('đã đăng nhập GET %s: next như khách', (path) => {
    expectPassThrough(middleware(req(path, session)));
  });

  it('file asset có thật và đúng định dạng để Next trả đúng content-type', () => {
    for (const asset of ASSETS) {
      const abs = join(appRoot, asset.file);
      expect(existsSync(abs), asset.file).toBe(true);
      const buf = readFileSync(abs);
      expect(buf.length, asset.file).toBeGreaterThan(0);
      if (asset.contentType === 'image/png') {
        // Magic PNG: 89 50 4E 47 0D 0A 1A 0A.
        expect([...buf.subarray(0, 8)], asset.file).toEqual([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        ]);
      }
      if (asset.contentType === 'image/svg+xml') {
        expect(buf.toString('utf8')).toContain('<svg');
      }
      if (asset.contentType === 'image/x-icon') {
        expect(buf.readUInt16LE(0)).toBe(0);
        expect(buf.readUInt16LE(2)).toBe(1);
      }
    }
    // Mọi icon manifest khai báo đều nằm trong danh sách exempt,
    // nếu không PWA khách sẽ nhận thân /login thay cho icon.
    const exempt = new Set(ASSETS.map((a) => a.path));
    for (const icon of manifest().icons ?? []) {
      expect(exempt.has(icon.src), icon.src).toBe(true);
    }
  });
});

describe('dot-3388 matcher/exclusion khóa cứng', () => {
  it('matcher giữ nguyên: chỉ loại trừ _next/static, _next/image, favicon.ico', () => {
    expect(config.matcher).toEqual(['/((?!_next/static|_next/image|favicon.ico).*)']);
    const re = new RegExp(`^${config.matcher[0]}$`);
    // Không chạy middleware: asset build + favicon.
    expect(re.test('/_next/static/chunks/main.js')).toBe(false);
    expect(re.test('/_next/image?url=%2Ficon.svg')).toBe(false);
    expect(re.test('/favicon.ico')).toBe(false);
    // Có chạy middleware rồi exempt exact-match trong hàm:
    // cố ý không loại trừ theo prefix ở matcher (tiền lệ dot-3050).
    for (const path of ['/icon.svg', '/apple-icon.png', '/manifest.webmanifest', '/']) {
      expect(re.test(path), path).toBe(true);
    }
  });

  it('nguồn middleware: exact-match từng asset, không mở prefix', () => {
    const src = readFileSync(join(appRoot, 'src/middleware.ts'), 'utf8');
    for (const asset of ASSETS) {
      expect(src, asset.path).toContain(`pathname === '${asset.path}'`);
    }
    for (const prefix of [
      "startsWith('/icon",
      "startsWith('/apple",
      "startsWith('/manifest",
      "startsWith('/favicon",
    ]) {
      expect(src, prefix).not.toContain(prefix);
    }
  });
});

describe('dot-3388 biến thể lạ + trang/API trong vẫn fail-closed', () => {
  it.each([
    '/icon.svg/',
    '/ICON.SVG',
    '/icon.svg.evil',
    '/apple-icon',
    '/apple-icon.png/',
    '/manifest',
    '/manifest.webmanifest/',
    '/manifest.json',
    '/icon-192.png/',
    '/',
    '/co-so',
  ])('khách GET %s: rewrite /login như cũ', (path) => {
    const res = middleware(req(path));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/login');
    expect(res.headers.get('location')).toBeNull();
  });

  it('khách có cookie SSO vào trang trong: vẫn sso-adopt, không đổi', () => {
    const res = middleware(req('/co-so', sso));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
  });

  it('khách gọi API trong: vẫn 401 JSON, không rewrite', () => {
    const res = middleware(req('/api/co-so'));
    expect(res.status).toBe(401);
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('exempt cũ giữ nguyên: /login và /api/health qua thẳng cho khách', () => {
    expectPassThrough(middleware(req('/login')));
    expectPassThrough(middleware(req('/api/health')));
  });
});
