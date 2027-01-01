import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 16 S1 (session/auth) — đóng residual vòng 15: chốt mint
 * phiên (session.ts) đã fail-closed với userId/userCode chứa ký
 * tự vô hình/điều khiển GIỮA chuỗi, nhưng login route chỉ kiểm
 * isBlankIdentityText (trắng toàn bộ, vòng 8) trước mint. CheckPwd
 * trả id/account bẩn giữa chuỗi ('acc<ZWSP>1', bidi override,
 * ký tự điều khiển, variation selector) lọt qua kiểm trắng rồi
 * createSession throw, catch map thành 502 như lỗi upstream —
 * vẫn fail-closed nhưng sai mã và lộ là lỗi phía máy chủ. Danh
 * tính bẩn giữa chuỗi phải trả 401 cùng thông điệp sai mật khẩu,
 * không mint phiên, không Set-Cookie, không lộ chi tiết.
 * Đường tương tự: sso-adopt qua validateSsoToken dùng chung
 * hasOperatorIdentity nên đã từ chối (null, không refresh TTL
 * Redis) trước mint — ghim hành vi đó ở đây để không hồi quy.
 * Lành tính giữ nguyên: danh tính sạch và dấu tiếng Việt dạng
 * kết hợp (Mn) vẫn đăng nhập 200.
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';
import { POST as loginPOST } from '@/app/api/auth/login/route';

function loginReq() {
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: '000000', password: 'mat-khau' }),
  });
}

describe('mrqc-r16-s1 login danh tính bẩn giữa chuỗi -> 401 thay vì 502', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('CheckPwd trả id bẩn giữa chuỗi (ZWSP/bidi/điều khiển/variation selector) -> 401, không Set-Cookie', async () => {
    for (const id of ['uid\u200br16', 'uid\u202er16', 'uid\u0007r16', 'uid\ufe0fr16']) {
      vi.mocked(checkPwd).mockResolvedValue({
        id,
        account: '000000',
        topOrganizeId: 'org-1',
      } as never);
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok).toBe(false);
      expect(body.error).toBe('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  });

  it('CheckPwd trả account bẩn giữa chuỗi dù id sạch -> 401, không Set-Cookie', async () => {
    for (const account of ['acc\u200br16', 'acc\u2066r16', 'acc\u001br16', 'acc\u{E0100}r16']) {
      vi.mocked(checkPwd).mockResolvedValue({
        id: 'u-r16s1',
        account,
        topOrganizeId: 'org-1',
      } as never);
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok).toBe(false);
      expect(body.error).toBe('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  });

  it('CheckPwd trả cả id lẫn account bẩn giữa chuỗi -> 401 thay vì 502', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'uid\ufeffr16',
      account: 'acc\u200br16',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('danh tính sạch và dấu kết hợp vẫn đăng nhập 200, phiên đọc được', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r16s1-ok',
      // Dấu tiếng Việt dạng kết hợp (e + mũ + nặng) là nội dung thật.
      account: 'Nguye\u0302\u0323n-r16',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(200);
    const cookie = res.headers.get('set-cookie') ?? '';
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    const value = cookie.split(';')[0].split('=').slice(1).join('=');
    expect(getSession(value)?.userId).toBe('u-r16s1-ok');
    expect(getSession(value)?.userCode).toBe('Nguye\u0302\u0323n-r16');
  });

  it('sso-adopt: operator Redis bẩn giữa chuỗi bị từ chối trước mint, không refresh TTL', async () => {
    const expire = vi.fn(async () => 1);
    const dirty = {
      get: vi.fn(async () =>
        JSON.stringify({ UserId: 'uid\u200br16', UserCode: '000000' }),
      ),
      expire,
    };
    await expect(
      validateSsoToken('33333333-4444-4555-8666-777777777777', dirty as never),
    ).resolves.toBeNull();
    expect(expire).not.toHaveBeenCalled();

    const dirtyCode = {
      get: vi.fn(async () =>
        JSON.stringify({ UserId: 'u-r16s1', UserCode: 'acc\u202er16' }),
      ),
      expire,
    };
    await expect(
      validateSsoToken('33333333-4444-4555-8666-777777777777', dirtyCode as never),
    ).resolves.toBeNull();
    expect(expire).not.toHaveBeenCalled();
  });
});
