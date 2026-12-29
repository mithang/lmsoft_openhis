import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
  sessionCookieValue,
  withSessionRefresh,
  SESSION_COOKIE_REFRESH_INTERVAL_MS,
} from '@/lib/session';
import { resolveSsoHomeUrl } from '@/lib/sso-home';
import { middleware } from '@/middleware';

/**
 * dot-3395 vòng 9 slice 2/6 web-base-web, nền V2.2 849ed8402 — họ
 * F1 (10 mục L1 LC-001..LC-010 trong docs/livecheck112-plan.md).
 * Hai defect thật sửa ở slice này: (1) cookie Max-Age cố định nên
 * phiên bị đá cứng ở phút 30 dù đang thao tác (mẫu hosp dot-2390);
 * (2) LoginForm đẩy thẳng ?next= vào router.push (open-redirect).
 * Phần còn lại của F1 đạt ở mức mã nên chỉ khóa guard: khách chưa
 * đăng nhập, return-sso-home fail-closed, nối dây refresh.
 * Không live-check, không nâng PASS live.
 */
const operator = { userId: 'u3395', userCode: 'NV3395', userName: 'Kiểm thử' };
const app = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('dot3395 phiên trượt — cookie refresh theo hoạt động', () => {
  it('hoạt động qua mốc 30 phút vẫn sống: refresh cấp lại Max-Age đầy', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T00:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);

    // Phút 29: đang thao tác, guard trượt server + refresh cookie.
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(presented)?.userCode).toBe('NV3395');
    const header = refreshSessionCookieHeader(presented);
    expect(header).toContain(`${SESSION_COOKIE}=${presented}`);
    expect(header).toContain('Max-Age=1800');
    expect(header).toContain('HttpOnly');

    // Phút 45 (quá mốc cookie gốc 30 phút): phiên vẫn sống nhờ trượt.
    vi.advanceTimersByTime(16 * 60 * 1000);
    expect(getSession(presented)?.userCode).toBe('NV3395');
    destroySession(presented);
  });

  it('throttle 60 giây: chưa tới hạn trả null, tới hạn mới cấp lại', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T01:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    vi.advanceTimersByTime(SESSION_COOKIE_REFRESH_INTERVAL_MS - 1);
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    vi.advanceTimersByTime(1);
    expect(refreshSessionCookieHeader(presented)).toContain('Max-Age=1800');
    // Ngay sau khi cấp lại thì throttle khóa tiếp.
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    destroySession(presented);
  });

  it('để yên quá 30 phút: hết hạn thật, refresh không hồi sinh', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T02:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    expect(getSession(presented)).toBeNull();
  });

  it('id lạ/rỗng/đã hủy không refresh, không mint phiên mới', () => {
    expect(refreshSessionCookieHeader(null)).toBeNull();
    expect(refreshSessionCookieHeader('')).toBeNull();
    expect(refreshSessionCookieHeader('khong-ton-tai')).toBeNull();
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    destroySession(presented);
    vi.useFakeTimers();
    vi.advanceTimersByTime(2 * 60 * 1000);
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    expect(getSession(presented)).toBeNull();
  });

  it('withSessionRefresh: gắn Set-Cookie + no-store khi tới hạn, giữ nguyên khi throttle', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T03:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    const req = {
      cookies: { get: (name: string) => (name === SESSION_COOKIE ? { value: presented } : undefined) },
    };
    const early = withSessionRefresh(req, new Response('ok'));
    expect(early.headers.get('set-cookie')).toBeNull();
    vi.advanceTimersByTime(61 * 1000);
    const due = withSessionRefresh(req, new Response('ok'));
    expect(due.headers.get('set-cookie')).toContain('Max-Age=1800');
    expect(due.headers.get('cache-control')).toBe('no-store');
    destroySession(presented);
  });

  it('sessionCookieHeader kẹp Max-Age và chặn id injection', () => {
    const now = Date.now();
    expect(sessionCookieHeader('abc-123', now + 10 * 60 * 1000)).toContain('Max-Age=600');
    expect(sessionCookieHeader('abc-123', now + 24 * 60 * 60 * 1000)).toContain('Max-Age=1800');
    expect(sessionCookieHeader('abc-123', now - 1000)).toContain('Max-Age=0');
    expect(sessionCookieHeader('abc-123', Number.NaN)).toContain('Max-Age=0');
    const injected = sessionCookieHeader('x; Domain=evil.example', now + 60 * 1000);
    expect(injected).not.toContain('evil.example');
    expect(injected).toContain('Max-Age=0');
    const crlf = sessionCookieHeader('x\r\nSet-Cookie: y=1', now + 60 * 1000);
    expect(crlf).not.toContain('\r');
    expect(crlf).toContain('Max-Age=0');
  });
});

describe('dot3395 đích next an toàn — chống open-redirect', () => {
  it('path tương đối thật được giữ, kể cả deep link có query', () => {
    expect(resolveSafeNextPath('/')).toBe('/');
    expect(resolveSafeNextPath('/co-so')).toBe('/co-so');
    expect(resolveSafeNextPath('/du-lieu-co-ban/don-vi-thuoc?kw=1')).toBe(
      '/du-lieu-co-ban/don-vi-thuoc?kw=1',
    );
    expect(resolveSafeNextPath('/gioi-thieu')).toBe('/gioi-thieu');
  });

  it('tuyệt đối/protocol-relative/backslash/rỗng -> /', () => {
    expect(resolveSafeNextPath('https://evil.example/')).toBe('/');
    expect(resolveSafeNextPath('//evil.example/')).toBe('/');
    expect(resolveSafeNextPath('/\\evil.example')).toBe('/');
    expect(resolveSafeNextPath('co-so')).toBe('/');
    expect(resolveSafeNextPath('')).toBe('/');
    expect(resolveSafeNextPath(null)).toBe('/');
    expect(resolveSafeNextPath(undefined)).toBe('/');
  });

  it('CRLF/khoảng trắng đã giải mã, /login vòng lặp, /api tự hủy phiên -> /', () => {
    expect(resolveSafeNextPath('/\r\nSet-Cookie: x=1')).toBe('/');
    expect(resolveSafeNextPath('/co-so\n')).toBe('/');
    expect(resolveSafeNextPath('/co so')).toBe('/');
    expect(resolveSafeNextPath('/login')).toBe('/');
    expect(resolveSafeNextPath('/login?next=/co-so')).toBe('/');
    expect(resolveSafeNextPath('/api/auth/return-sso-home')).toBe('/');
    expect(resolveSafeNextPath('/api/auth/logout')).toBe('/');
  });

  it('LoginForm và sso-adopt dùng chung helper, không đẩy thẳng query', () => {
    const form = app('src/components/LoginForm.tsx');
    expect(form).toContain('resolveSafeNextPath(searchParams.get(\'next\'))');
    expect(form).not.toContain("router.push(searchParams.get('next')");
    const adopt = app('src/lib/sso-adopt.ts');
    expect(adopt).toContain('export const resolveAdoptTarget = resolveSafeNextPath');
  });
});

describe('dot3395 khách chưa đăng nhập và return-sso-home fail-closed', () => {
  const ORIGIN = 'http://127.0.0.1:3538';
  const req = (path: string, cookie?: string) =>
    new NextRequest(`${ORIGIN}${path}`, {
      headers: { host: '127.0.0.1:3538', ...(cookie ? { cookie } : {}) },
    });

  it('trang trong không cookie -> rewrite thân /login, API -> 401 JSON', async () => {
    const page = middleware(req('/'));
    expect(page.headers.get('x-middleware-rewrite')).toContain('/login');
    const api = middleware(req('/api/visit-num'));
    expect(api.status).toBe(401);
    const body = (await api.json()) as { ok: boolean };
    expect(body.ok).toBe(false);
  });

  it('có cookie SSO mà chưa có phiên BFF -> rewrite sso-adopt kèm đích gốc', () => {
    const res = middleware(req('/gioi-thieu', `${SSO_COOKIE}=sso-1`));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
    expect(res.headers.get('x-adopt-next') ?? res.headers.get('x-middleware-request-x-adopt-next')).toBeTruthy();
  });

  it('SSO_URL thiếu/sai -> null để route về /login, không đoán host', () => {
    expect(resolveSsoHomeUrl(undefined)).toBeNull();
    expect(resolveSsoHomeUrl('')).toBeNull();
    expect(resolveSsoHomeUrl('javascript:alert(1)')).toBeNull();
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208@evil.example/')).toBeNull();
    expect(resolveSsoHomeUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208/');
    const route = app('src/app/api/auth/return-sso-home/route.ts');
    expect(route).toContain("resolveSsoHomeUrl(process.env.SSO_URL) ?? '/login'");
  });
});

describe('dot3395 nối dây refresh sau guard', () => {
  it('route phiên, visit-num, sso-adopt, dispatch /api/base đều refresh', () => {
    expect(app('src/app/api/auth/session/route.ts')).toContain('withSessionRefresh(');
    expect(app('src/app/api/visit-num/route.ts')).toContain('withSessionRefresh(req');
    expect(app('src/app/api/auth/sso-adopt/route.ts')).toContain('refreshSessionCookieHeader(');
    expect(app('src/lib/base-bff.ts')).toContain('withSessionRefresh(');
  });

  it('trang chủ/giới thiệu/từ điển vẫn guard lớp 2 requireOperator', () => {
    for (const page of ['src/app/page.tsx', 'src/app/gioi-thieu/page.tsx', 'src/app/tu-dien/page.tsx']) {
      expect(app(page)).toContain('requireOperator()');
    }
  });
});
