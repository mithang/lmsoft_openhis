import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * dot-3352 slice 4/6 vòng 2 web-base-web — auth/menu/session/permission:
 * - Mục #7 `Login/ReturnSSOHome` (PARTIAL): route
 *   GET /api/auth/return-sso-home hủy phiên BFF, xóa cookie
 *   LoginFlag/LoginFromFlag, về trang chủ SSO (SSO_URL fail-closed
 *   -> /login), KHÔNG chạm cookie/phiên SSO; nút "Về trang chủ SSO"
 *   ở LogoutButton (thẻ <a> thường, không sửa Shell.tsx).
 * - Mục #6 `Login/GetUALoginAddres` (MISSING): đóng bằng quyết định
 *   fail-closed trong src/lib/sso-home.ts — không route auth nào trả
 *   access_token/khóa phiên SSO cho trình duyệt.
 * - Session endpoint không cache danh tính (no-store).
 */

vi.mock('@/lib/sso-adopt', () => ({
  validateSsoToken: vi.fn(async () => null),
}));

import { GET } from '@/app/api/auth/return-sso-home/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';
import {
  clearFlagCookieHeader,
  isSafeCookieToken,
  resolveSsoHomeUrl,
} from '@/lib/sso-home';

const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

afterEach(() => {
  delete process.env.SSO_URL;
  vi.unstubAllEnvs();
});

describe('dot-3352 resolveSsoHomeUrl — fail-closed như gốc thiếu SSOHomeHost', () => {
  it('cấu hình đúng -> trang chủ SSO, giữ prefix, cắt slash thừa', () => {
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208/');
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208/')).toBe('http://127.0.0.1:5208/');
    expect(resolveSsoHomeUrl('https://sso.example.vn/cong/')).toBe(
      'https://sso.example.vn/cong/',
    );
  });
  it('thiếu/sai/bẩn -> null để route về /login, không đoán host', () => {
    for (const bad of [
      undefined,
      null,
      '',
      '   ',
      'khong-phai-url',
      'ftp://127.0.0.1:5208',
      'http://user:pass@127.0.0.1:5208',
      'http://127.0.0.1:5208\\@evil.example',
      'http://127.0.0.1:5208//evil.example',
    ]) {
      expect(resolveSsoHomeUrl(bad)).toBeNull();
    }
  });
  it('query/hash trong cấu hình bị cắt, không giấu đích chuyển hướng', () => {
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208/?next=https://evil.example')).toBe(
      'http://127.0.0.1:5208/',
    );
  });
});

describe('dot-3352 isSafeCookieToken / clearFlagCookieHeader', () => {
  it('mã thường qua, mã chứa ký tự header bị chặn', () => {
    expect(isSafeCookieToken('BASE.BASE')).toBe(true);
    expect(isSafeCookieToken('000000')).toBe(true);
    for (const bad of [undefined, null, '', 'a;b', 'a b', 'a\r\nSet-Cookie: x', 'a=b']) {
      expect(isSafeCookieToken(bad)).toBe(false);
    }
  });
  it('header xóa flag đúng dạng, Secure chỉ ở production', () => {
    expect(clearFlagCookieHeader('BASE.BASE_LoginFromFlag')).toBe(
      'BASE.BASE_LoginFromFlag=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    );
    vi.stubEnv('NODE_ENV', 'production');
    expect(clearFlagCookieHeader('X_LoginFlag')).toContain('; Secure');
  });
});

describe('dot-3352 GET /api/auth/return-sso-home — mục #7 ReturnSSOHome', () => {
  function reqWithSession(id: string) {
    return new NextRequest('http://127.0.0.1:3538/api/auth/return-sso-home', {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
  }

  it('có SSO_URL: 302 về trang chủ SSO, hủy phiên BFF, xóa 2 cookie flag, không chạm cookie SSO', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    const { id } = createSession({ userId: 'u1', userCode: '000000', userName: 'Quản trị' });
    const res = await GET(reqWithSession(id));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://127.0.0.1:5208/');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toContain(`${SESSION_COOKIE}=;`);
    expect(cookies).toContain('BASE.BASE_LoginFromFlag=;');
    expect(cookies).toContain('BASE.BASE_000000_LoginFlag=;');
    expect(cookies).not.toContain('His.SSO_');
    expect(getSession(id)).toBeNull();
  });

  it('thiếu SSO_URL: về /login như gốc thiếu SSOHomeHost, vẫn hủy phiên', async () => {
    const { id } = createSession({ userId: 'u2', userCode: '000001', userName: 'Người dùng' });
    const res = await GET(reqWithSession(id));
    expect(res.headers.get('location')).toBe('/login');
    expect(getSession(id)).toBeNull();
  });

  it('không phiên: vẫn 302 + xóa LoginFromFlag, không 500', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    const res = await GET(
      new NextRequest('http://127.0.0.1:3538/api/auth/return-sso-home'),
    );
    expect(res.status).toBe(302);
    expect(res.headers.getSetCookie().join('\n')).toContain('BASE.BASE_LoginFromFlag=;');
  });
});

describe('dot-3352 khóa nguồn — nút UI, mục #6 fail-closed, session no-store', () => {
  it('LogoutButton có nút Về trang chủ SSO bằng thẻ a thường, trắng/#003087 mẫu 3', () => {
    const src = read('src/components/LogoutButton.tsx');
    expect(src).toContain('href="/api/auth/return-sso-home"');
    expect(src).toContain('Về trang chủ SSO');
    expect(src).toContain('text-[#003087]');
    expect(src).not.toContain('--his-ocean-');
    expect(src).not.toContain("from 'next/link'");
  });

  it('không route auth nào trả access_token/khóa phiên SSO (mục #6)', () => {
    const authDir = join(root, 'src/app/api/auth');
    for (const entry of readdirSync(authDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const src = readFileSync(join(authDir, entry.name, 'route.ts'), 'utf8');
      expect(src, entry.name).not.toMatch(/access_token\s*[:=]/);
      expect(src, entry.name).not.toContain('GetUALoginAddres');
    }
    expect(read('src/lib/sso-home.ts')).toContain('GetUALoginAddres');
  });

  it('session endpoint no-store, không lộ token', () => {
    const src = read('src/app/api/auth/session/route.ts');
    expect(src).toContain("'Cache-Control': 'no-store'");
    expect(src).not.toMatch(/user:\s*\{[^}]*token/i);
  });
});
