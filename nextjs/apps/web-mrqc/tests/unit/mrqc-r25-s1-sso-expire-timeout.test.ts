import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 25 S1 (session/auth/token): refresh TTL Redis trong
 * validateSsoToken ghi là "best-effort" nhưng được await
 * KHÔNG timeout, trong khi lệnh GET ngay trước có timeout
 * 5 giây. Redis treo ở lệnh EXPIRE (kết nối nửa sống, máy
 * chủ ngừng trả lời sau khi GET đã xong) thì validateSsoToken
 * không bao giờ trả về — route sso-adopt treo vô hạn và
 * người dùng kẹt ở bước nhận phiên thay vì vào được cổng
 * bằng phiên SSO còn sống (hoặc về form login). Nay EXPIRE
 * chịu cùng timeout 5 giây như GET: quá hạn thì bỏ qua
 * refresh, vẫn trả operator đã xác thực.
 */
const REDIS_OPERATOR = JSON.stringify({
  UserId: 'user-r25',
  UserCode: 'acc-r25',
  UserName: 'Người dùng vòng 25',
  OrganizeId: 'org-r25',
  TopOrganizeId: 'org-r25',
});

afterEach(() => {
  vi.useRealTimers();
});

describe('mrqc-r25-s1 validateSsoToken không treo ở refresh TTL', () => {
  it('EXPIRE treo quá 5 giây -> vẫn trả operator đã xác thực', async () => {
    vi.useFakeTimers();
    const expire = vi.fn(() => new Promise<number>(() => {}));
    const pending = validateSsoToken('55555555-6666-4777-8888-999999999999', {
      get: vi.fn(async () => REDIS_OPERATOR),
      expire,
    });
    let settled = false;
    void pending.then(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(5_001);
    expect(expire).toHaveBeenCalledWith('OHIS:55555555-6666-4777-8888-999999999999', 1800);
    expect(settled).toBe(true);
    await expect(pending).resolves.toMatchObject({ userCode: 'acc-r25' });
  });

  it('EXPIRE lỗi -> vẫn trả operator (best-effort giữ nguyên)', async () => {
    const operator = await validateSsoToken('55555555-6666-4777-8888-999999999999', {
      get: vi.fn(async () => REDIS_OPERATOR),
      expire: vi.fn(async () => {
        throw new Error('Redis lỗi');
      }),
    });
    expect(operator).toMatchObject({ userCode: 'acc-r25' });
  });

  it('EXPIRE xong bình thường -> trả operator, refresh đúng key/TTL', async () => {
    const expire = vi.fn(async () => 1);
    const operator = await validateSsoToken('55555555-6666-4777-8888-999999999999', {
      get: vi.fn(async () => REDIS_OPERATOR),
      expire,
    });
    expect(expire).toHaveBeenCalledWith('OHIS:55555555-6666-4777-8888-999999999999', 1800);
    expect(operator).toMatchObject({ userCode: 'acc-r25' });
  });
});
