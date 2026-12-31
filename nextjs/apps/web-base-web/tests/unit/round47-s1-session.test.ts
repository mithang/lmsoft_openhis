import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 47 S1 web-base-web, nền V2.2 00ea8cbcc — review
 * session/auth/BFF: nhận phiên SSO qua Redis
 * (lib/sso-adopt validateSsoToken), đối chiếu mẫu đã đóng ở
 * web-base-hosp dot-2515/2691/2701/2707 và web-cis
 * dot-1640/1662.
 *
 * Khuyết thật tìm thấy ở base-web (cổng còn sót họ này):
 * validateSsoToken đọc operator từ Redis rồi gọi expire()
 * gia hạn TTL mà (1) không có timeout như lệnh get — Redis
 * treo ở expire là treo adopt/return-sso-home vô hạn dù
 * danh tính đã đọc xong; (2) không xét expire trả 0 — khóa
 * bị xóa giữa get và expire (đăng xuất/đá phiên SSO song
 * song) vẫn trả operator để mint phiên BFF từ phiên SSO đã
 * chết; (3) không đọc lại xác nhận — khóa bị ghi đè
 * SIDELINED/operator khác giữa get và expire thì expire
 * vẫn trả 1 và danh tính cũ đã chết/bị thay vẫn được mint.
 * Kèm theo: khởi tạo client Redis (redisUrl throw khi thiếu
 * REDIS_URL) nằm ngoài try nên validate ném lỗi thay vì
 * trả null đúng hợp đồng "null khi lỗi" ở đầu hàm.
 *
 * Sửa theo đúng mẫu hosp: expire qua withTimeout 5 giây,
 * expire=0 -> null, đọc lại sau expire và raw phải nguyên
 * vẹn mới tin (đổi/mất/lỗi đọc lại -> null fail-closed);
 * expire throw/timeout vẫn best-effort nếu raw còn nguyên
 * ở lần đọc lại. Khởi tạo client trong try -> null.
 */

const SSO_GUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const KEY = `OHIS:${SSO_GUID}`;

function redisOperator(partial: Record<string, unknown> = {}): string {
  return JSON.stringify({
    UserId: 'user-r47',
    UserCode: 'NV47',
    UserName: 'Người kiểm vòng 47',
    TopOrganizeId: 'org-r47',
    OrganizeId: 'org-r47',
    IsAdministrator: false,
    ...partial,
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('vòng 47 S1 — validateSsoToken chốt phiên SSO còn sống sau expire', () => {
  it('phiên sống nguyên vẹn: operator + expire đúng khóa/TTL + đọc lại xác nhận', async () => {
    const raw = redisOperator();
    const get = vi.fn().mockResolvedValue(raw);
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken(SSO_GUID, { get, expire });
    expect(op?.userCode).toBe('NV47');
    expect(expire).toHaveBeenCalledWith(KEY, 1800);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenLastCalledWith(KEY);
  });

  it('expire trả 0 (khóa bị xóa giữa get và expire) -> null, không mint từ phiên đã chết', async () => {
    const get = vi.fn().mockResolvedValue(redisOperator());
    const expire = vi.fn().mockResolvedValue(0);
    expect(await validateSsoToken(SSO_GUID, { get, expire })).toBeNull();
  });

  it('khóa bị ghi đè SIDELINED giữa get và expire (expire vẫn 1) -> null', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(redisOperator())
      .mockResolvedValueOnce('SIDELINED');
    const expire = vi.fn().mockResolvedValue(1);
    expect(await validateSsoToken(SSO_GUID, { get, expire })).toBeNull();
  });

  it('khóa bị ghi đè operator khác giữa get và expire -> null, không mint danh tính cũ', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(redisOperator())
      .mockResolvedValueOnce(
        redisOperator({ UserId: 'user-khac', UserCode: 'NVKHAC' }),
      );
    const expire = vi.fn().mockResolvedValue(1);
    expect(await validateSsoToken(SSO_GUID, { get, expire })).toBeNull();
  });

  it('đọc lại xác nhận mất khóa (null) hoặc lỗi đọc -> null fail-closed', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    const getNull = vi
      .fn()
      .mockResolvedValueOnce(redisOperator())
      .mockResolvedValueOnce(null);
    expect(
      await validateSsoToken(SSO_GUID, { get: getNull, expire }),
    ).toBeNull();
    const getError = vi
      .fn()
      .mockResolvedValueOnce(redisOperator())
      .mockRejectedValueOnce(new Error('ECONNRESET'));
    expect(
      await validateSsoToken(SSO_GUID, { get: getError, expire }),
    ).toBeNull();
  });

  it('expire throw nhưng raw còn nguyên ở lần đọc lại -> vẫn nhận phiên (best-effort)', async () => {
    const get = vi.fn().mockResolvedValue(redisOperator());
    const expire = vi.fn().mockRejectedValue(new Error('ECONNRESET'));
    const op = await validateSsoToken(SSO_GUID, { get, expire });
    expect(op?.userCode).toBe('NV47');
  });

  it('expire treo không treo validate: timeout 5 giây rồi đọc lại xác nhận', async () => {
    vi.useFakeTimers();
    const get = vi.fn().mockResolvedValue(redisOperator());
    const expire = vi.fn(() => new Promise<number>(() => {}));
    const pending = validateSsoToken(SSO_GUID, { get, expire });
    await vi.advanceTimersByTimeAsync(5000);
    const op = await pending;
    expect(op?.userCode).toBe('NV47');
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('thiếu REDIS_URL: khởi tạo client lỗi -> null đúng hợp đồng, không ném lỗi', async () => {
    vi.stubEnv('REDIS_URL', '');
    await expect(validateSsoToken(SSO_GUID)).resolves.toBeNull();
  });
});
