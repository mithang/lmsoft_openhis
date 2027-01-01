import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 44 S1 (session/token/BFF) — đăng nhập trực tiếp thành công
 * là đổi danh tính nhưng login route mint phiên mới mà không hủy
 * phiên BFF cũ trình kèm trong cookie. Trên máy trạm dùng chung,
 * người trước chưa đăng xuất (hoặc bản sao cookie cũ còn ở nơi
 * khác) vẫn giữ một phiên danh tính cũ sống song song tới hết
 * hạn trượt/trần tuyệt đối 12 giờ, dù trình duyệt đã chuyển sang
 * người mới — sso-adopt vòng 32 đã hủy phiên cũ khi đổi người,
 * login trực tiếp thì chưa (mẫu web-base-web vòng 30 S5).
 * Nay chỉ hủy phiên cũ SAU khi CheckPwd xác thực thành công và
 * danh tính hợp lệ, ngay trước mint: đăng nhập thất bại (sai mật
 * khẩu, danh tính bẩn vòng 8/16, lỗi upstream) không đá phiên
 * đang sống; đăng nhập lại cùng người cũng xoay id phiên.
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { createSession, destroySession, getSession, SESSION_COOKIE } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';

function loginReq(sessionValue?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionValue) headers.Cookie = `${SESSION_COOKIE}=${sessionValue}`;
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ username: '000000', password: 'mat-khau' }),
  });
}

function cookieValue(res: Response): string {
  const cookie = res.headers.get('set-cookie') ?? '';
  return cookie.split(';')[0].split('=').slice(1).join('=');
}

describe('mrqc-r44-s1 login thành công hủy phiên BFF cũ trình kèm', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đổi người: phiên cũ chết, phiên mới đúng người mới và khác id cũ', async () => {
    const old = createSession({ userId: 'u-r44-cu', userCode: 'nguoi-cu' });
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r44-moi',
      account: 'nguoi-moi',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq(old.id));
    expect(res.status).toBe(200);
    const value = cookieValue(res);
    expect(value).not.toBe(old.id);
    expect(getSession(old.id)).toBeNull();
    expect(getSession(value)?.userId).toBe('u-r44-moi');
    destroySession(value);
  });

  it('đăng nhập lại cùng người: vẫn xoay id, id cũ không dùng lại được', async () => {
    const old = createSession({ userId: 'u-r44-moi', userCode: 'nguoi-moi' });
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r44-moi',
      account: 'nguoi-moi',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq(old.id));
    expect(res.status).toBe(200);
    const value = cookieValue(res);
    expect(value).not.toBe(old.id);
    expect(getSession(old.id)).toBeNull();
    expect(getSession(value)?.userCode).toBe('nguoi-moi');
    destroySession(value);
  });

  it('đăng nhập thất bại không đá phiên đang sống', async () => {
    const old = createSession({ userId: 'u-r44-cu', userCode: 'nguoi-cu' });
    vi.mocked(checkPwd).mockResolvedValue(null as never);
    const res = await loginPOST(loginReq(old.id));
    expect(res.status).toBe(401);
    expect(getSession(old.id)?.userId).toBe('u-r44-cu');

    vi.mocked(checkPwd).mockRejectedValue(new Error('upstream loi'));
    const res2 = await loginPOST(loginReq(old.id));
    expect(res2.status).toBe(502);
    expect(getSession(old.id)?.userId).toBe('u-r44-cu');
    destroySession(old.id);
  });

  it('danh tính CheckPwd bẩn giữa chuỗi (401 vòng 16) không đá phiên đang sống', async () => {
    const old = createSession({ userId: 'u-r44-cu', userCode: 'nguoi-cu' });
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'uid\u200br44',
      account: 'nguoi-moi',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq(old.id));
    expect(res.status).toBe(401);
    expect(getSession(old.id)?.userId).toBe('u-r44-cu');
    destroySession(old.id);
  });

  it('không có cookie phiên cũ: đăng nhập như cũ, phiên mới đọc được', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r44-moi',
      account: 'nguoi-moi',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(200);
    const value = cookieValue(res);
    expect(getSession(value)?.userId).toBe('u-r44-moi');
    destroySession(value);
  });

  it('signed-only: cookie cũ id trần dạng UUID vẫn bị hủy khi login thành công', async () => {
    const old = createSession({ userId: 'u-r44-cu', userCode: 'nguoi-cu' });
    // Secret ghép mảnh, không ghi dạng thật trong test.
    vi.stubEnv(
      'BFF_SESSION_SECRET',
      ['r44s1', 'khoa', 'ky', 'phien', 'kiem', 'thu', '0123456789'].join('-'),
    );
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r44-moi',
      account: 'nguoi-moi',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq(old.id));
    expect(res.status).toBe(200);
    const value = cookieValue(res);
    expect(value).toContain('.');
    expect(getSession(value)?.userId).toBe('u-r44-moi');
    destroySession(value);
    // Bỏ secret để đọc id trần: null chứng tỏ record cũ đã bị hủy
    // thật, không phải chỉ bị signed-only từ chối trình kèm.
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(getSession(old.id)).toBeNull();
  });
});
