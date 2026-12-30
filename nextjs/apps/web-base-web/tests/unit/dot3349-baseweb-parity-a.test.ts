import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { GET } from '@/app/api/auth/return-sso-home/route';
import { createSession, getSession, SESSION_COOKIE } from '@/lib/session';
import { isSafeCookieToken, resolveSsoHomeUrl } from '@/lib/sso-home';

/**
 * dot-3349 parity vòng 2 slice 1/6: đóng Login/ReturnSSOHome (mục #7
 * PARTIAL ma trận review100) — nút về trang chủ SSO sau đăng nhập như
 * gốc, hủy phiên cổng này + xóa LoginFlag, KHÔNG chạm phiên SSO.
 */
describe('dot-3349 resolveSsoHomeUrl', () => {
  it('SSO_URL hợp lệ -> trang chủ SSO, cắt slash/query/hash thừa', () => {
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208/');
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208/')).toBe('http://127.0.0.1:5208/');
    expect(resolveSsoHomeUrl(' https://sso.example.vn/prefix/?x=1#y ')).toBe(
      'https://sso.example.vn/prefix/',
    );
  });

  it('thiếu/sai/độc -> null (route về /login như gốc thiếu SSOHomeHost)', () => {
    for (const bad of [
      undefined,
      null,
      '',
      '   ',
      'khong-phai-url',
      'javascript:alert(1)',
      'ftp://127.0.0.1:5208',
      'http://user:pass@127.0.0.1:5208',
      'http://127.0.0.1:5208\\@evil.example',
      'http://127.0.0.1:5208//evil.example',
      'http://127.0.0.1:5208///',
    ]) {
      expect(resolveSsoHomeUrl(bad)).toBeNull();
    }
  });

  it('isSafeCookieToken chặn chèn header qua tên cookie', () => {
    expect(isSafeCookieToken('BASE.BASE')).toBe(true);
    expect(isSafeCookieToken('000000')).toBe(true);
    for (const bad of [undefined, null, '', 'a;b', 'a b', 'a\r\nSet-Cookie: x', 'a=b']) {
      expect(isSafeCookieToken(bad)).toBe(false);
    }
  });
});

describe('dot-3349 GET /api/auth/return-sso-home', () => {
  const prevSsoUrl = process.env.SSO_URL;
  afterEach(() => {
    if (prevSsoUrl === undefined) delete process.env.SSO_URL;
    else process.env.SSO_URL = prevSsoUrl;
  });

  function reqWithSession(sessionId: string): NextRequest {
    return new NextRequest('http://127.0.0.1:3538/api/auth/return-sso-home', {
      headers: { cookie: `${SESSION_COOKIE}=${sessionId}` },
    });
  }

  it('hủy phiên cổng này, xóa LoginFlag, 302 về trang chủ SSO, không chạm cookie SSO', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    const { id } = createSession({ userCode: '000000' } as never);
    const res = await GET(reqWithSession(id));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://127.0.0.1:5208/');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).toContain('BASE.BASE_LoginFromFlag=;');
    expect(setCookie).toContain('BASE.BASE_000000_LoginFlag=;');
    // Giữ SSO: không xóa cookie phiên SSO .NET.
    expect(setCookie).not.toContain('newtouch_loginuserkey');
    expect(getSession(id)).toBeNull();
  });

  it('thiếu SSO_URL -> về /login như gốc, vẫn hủy phiên', async () => {
    delete process.env.SSO_URL;
    const { id } = createSession({ userCode: '000000' } as never);
    const res = await GET(reqWithSession(id));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login');
    expect(getSession(id)).toBeNull();
  });

  it('chưa đăng nhập vẫn 302 về SSO, không lỗi', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    const res = await GET(new NextRequest('http://127.0.0.1:3538/api/auth/return-sso-home'));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('http://127.0.0.1:5208/');
  });
});

describe('dot-3349 wiring Shell', () => {
  it('Shell có nút Về trang chủ SSO qua LogoutButton trên thanh trên mẫu 3', () => {
    // Mẫu 3 (vòng 35/36): một LogoutButton duy nhất trên thanh trên
    // #003087, menu ngang trắng, không sidebar.
    const shell = readFileSync(new URL('../../src/components/Shell.tsx', import.meta.url), 'utf8');
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(1);
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('teal');
  });
});
