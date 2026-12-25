import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { validateSsoToken } from '@/lib/sso-adopt';
import { middleware } from '@/middleware';

/**
 * dot-2707 review129 slice5 — session/BFF trust residual.
 * 1. Race SIDELINED/rewrite giữa GET và EXPIRE trong validateSsoToken:
 *    dot-2701 chỉ bắt expire=0 (key bị xóa). Nếu SSO đá phiên (ghi
 *    SIDELINED) hoặc ghi lại operator khác vào cùng key sau GET thì
 *    expire vẫn trả 1 và phiên BFF được mint/giữ grace từ danh tính
 *    đã chết/đã bị thay — lệch GetCurrent gốc (đọc lại mỗi request).
 *    Phải GET lại sau expire, raw không đổi mới tin.
 * 2. Middleware cookie-missing: cookie toàn khoảng trắng là không có
 *    cookie (IsNullOrWhiteSpace gốc; session-adopt/sso-adopt đã trim)
 *    — page có SSO sống phải rewrite sso-adopt cấp cookie thật thay vì
 *    qua middleware rồi RSC adopt mồ côi không Set-Cookie mỗi render;
 *    /api thiếu cả hai (trắng) phải 401 ngay, không qua lớp 2 oan.
 * 3. Response 401/403 của middleware (auth/CSRF) phải no-store như
 *    mọi auth route (dot-2684/2691), cache trung gian không giữ lại.
 */
const operatorJson = JSON.stringify({ UserId: 'u1', UserCode: '000000' });

describe('dot2707 validateSsoToken — race ghi đè key giữa get và expire', () => {
  it('get operator -> key bị ghi SIDELINED -> expire=1 -> null', async () => {
    const client = {
      get: vi.fn()
        .mockResolvedValueOnce(operatorJson)
        .mockResolvedValueOnce('SIDELINED'),
      expire: vi.fn().mockResolvedValue(1),
    };
    expect(await validateSsoToken('tok-1', client as never)).toBeNull();
  });

  it('get operator -> key bị ghi operator khác -> null (không mint danh tính cũ)', async () => {
    const client = {
      get: vi.fn()
        .mockResolvedValueOnce(operatorJson)
        .mockResolvedValueOnce(JSON.stringify({ UserId: 'u2', UserCode: '111111' })),
      expire: vi.fn().mockResolvedValue(1),
    };
    expect(await validateSsoToken('tok-1', client as never)).toBeNull();
  });

  it('get lại lỗi sau expire -> null fail-closed (không xác minh được)', async () => {
    const client = {
      get: vi.fn()
        .mockResolvedValueOnce(operatorJson)
        .mockRejectedValueOnce(new Error('redis down')),
      expire: vi.fn().mockResolvedValue(1),
    };
    expect(await validateSsoToken('tok-1', client as never)).toBeNull();
  });

  it('raw không đổi sau expire -> operator như cũ; expire throw vẫn best-effort khi raw còn nguyên', async () => {
    const ok = {
      get: vi.fn().mockResolvedValue(operatorJson),
      expire: vi.fn().mockResolvedValue(1),
    };
    expect((await validateSsoToken('tok-1', ok as never))?.userCode).toBe('000000');
    const flaky = {
      get: vi.fn().mockResolvedValue(operatorJson),
      expire: vi.fn().mockRejectedValue(new Error('redis down')),
    };
    expect((await validateSsoToken('tok-1', flaky as never))?.userCode).toBe('000000');
  });
});

function req(path: string, cookie?: string, init?: RequestInit) {
  return new NextRequest(`http://127.0.0.1:3533${path}`, {
    ...init,
    headers: { ...(cookie ? { cookie } : {}), ...(init?.headers ?? {}) },
  });
}

describe('dot2707 middleware — cookie trắng = thiếu + no-store', () => {
  it('page: session trắng + SSO sống -> rewrite sso-adopt (không qua thẳng)', () => {
    const res = middleware(req('/to-chuc', `${SESSION_COOKIE}=%20%20; ${SSO_COOKIE}=tok-1`));
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth/sso-adopt');
  });

  it('api: session trắng + SSO trắng -> 401 no-store ngay tại middleware', () => {
    const res = middleware(req('/api/menu', `${SESSION_COOKIE}=%20; ${SSO_COOKIE}=%20%20`));
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('api không cookie -> 401 no-store; POST cross-origin -> 403 no-store', () => {
    const noCookie = middleware(req('/api/menu'));
    expect(noCookie.status).toBe(401);
    expect(noCookie.headers.get('cache-control')).toBe('no-store');
    const csrf = middleware(req('/api/auth/logout', undefined, {
      method: 'POST',
      headers: { host: '127.0.0.1:3533', origin: 'http://evil.example' },
    }));
    expect(csrf.status).toBe(403);
    expect(csrf.headers.get('cache-control')).toBe('no-store');
  });

  it('cookie thật vẫn qua như cũ (không hồi quy)', () => {
    const page = middleware(req('/to-chuc', `${SESSION_COOKIE}=abc-123`));
    expect(page.headers.get('x-middleware-rewrite')).toBeNull();
    const api = middleware(req('/api/menu', `${SSO_COOKIE}=tok-1`));
    expect(api.status).toBe(200);
  });
});
