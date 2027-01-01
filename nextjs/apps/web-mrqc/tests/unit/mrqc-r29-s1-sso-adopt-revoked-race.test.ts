import { describe, expect, it, vi } from 'vitest';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 29 S1 (session/SSO-adopt): validateSsoToken đọc operator
 * ở khóa Redis `OHIS:<token>` rồi EXPIRE refresh TTL, nhưng
 * không kiểm kết quả EXPIRE và không đọc lại khóa. Giữa GET và
 * EXPIRE, phiên SSO có thể bị thu hồi song song:
 * - khóa bị xóa (đăng xuất phía SSO): EXPIRE trả 0, nhưng mã cũ
 *   vẫn trả operator vừa đọc -> route mint phiên BFF 30 phút
 *   trượt (trần 12 giờ) từ một phiên SSO đã chết;
 * - khóa bị ghi đè `SIDELINED` (đá phiên do đăng nhập nơi khác,
 *   đúng cơ chế GetCurrent phía .NET) hoặc operator khác:
 *   EXPIRE vẫn trả 1 trên giá trị mới, mã cũ vẫn mint từ danh
 *   tính đã bị đá/bị thay, đồng thời gia hạn TTL cho chính bản
 *   ghi SIDELINED đó.
 * Mẫu web-base-web vòng 47 S1 (web-base-hosp dot-2701/2707,
 * web-cis dot-1662) đã đóng họ race này; web-mrqc còn sót.
 *
 * Nay: EXPIRE trả 0 -> null; sau EXPIRE đọc lại khóa, raw phải
 * nguyên vẹn mới tin, đổi/mất/lỗi đọc lại đều null fail-closed
 * (route về form login, không mint). EXPIRE ném lỗi/quá hạn
 * vẫn best-effort như vòng 25 nếu lần đọc lại xác nhận raw còn
 * nguyên — không biết khóa còn hay mất thì chốt bằng đọc lại,
 * không chặn adopt chỉ vì refresh TTL lỗi.
 */
const GUID = '99999999-8888-4777-8666-555555555555';
const KEY = `OHIS:${GUID}`;

function operatorJson(userCode: string): string {
  return JSON.stringify({
    UserId: `user-${userCode}`,
    UserCode: userCode,
    UserName: 'Người dùng vòng 29',
    OrganizeId: 'org-r29',
    TopOrganizeId: 'org-r29',
  });
}

const RAW = operatorJson('acc-r29');

describe('mrqc-r29-s1 validateSsoToken — phiên SSO bị thu hồi giữa GET và EXPIRE', () => {
  it('EXPIRE trả 0 (khóa đã bị xóa) -> null, không mint từ danh tính vừa đọc', async () => {
    const get = vi.fn(async () => RAW);
    const expire = vi.fn(async () => 0);
    await expect(validateSsoToken(GUID, { get, expire })).resolves.toBeNull();
    expect(expire).toHaveBeenCalledWith(KEY, 1800);
  });

  it('khóa bị ghi đè SIDELINED giữa GET và EXPIRE -> null dù EXPIRE trả 1', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(RAW)
      .mockResolvedValueOnce('SIDELINED');
    const expire = vi.fn(async () => 1);
    await expect(validateSsoToken(GUID, { get, expire })).resolves.toBeNull();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('khóa bị ghi đè operator khác giữa GET và EXPIRE -> null', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(RAW)
      .mockResolvedValueOnce(operatorJson('acc-khac'));
    const expire = vi.fn(async () => 1);
    await expect(validateSsoToken(GUID, { get, expire })).resolves.toBeNull();
  });

  it('khóa biến mất ở lần đọc lại (null) -> null', async () => {
    const get = vi.fn().mockResolvedValueOnce(RAW).mockResolvedValueOnce(null);
    const expire = vi.fn(async () => 1);
    await expect(validateSsoToken(GUID, { get, expire })).resolves.toBeNull();
  });

  it('lỗi ở lần đọc lại -> null fail-closed, không tin danh tính chưa xác nhận', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(RAW)
      .mockRejectedValueOnce(new Error('Redis lỗi khi đọc lại'));
    const expire = vi.fn(async () => 1);
    await expect(validateSsoToken(GUID, { get, expire })).resolves.toBeNull();
  });

  it('raw nguyên vẹn ở lần đọc lại -> operator, refresh đúng khóa/TTL', async () => {
    const get = vi.fn(async () => RAW);
    const expire = vi.fn(async () => 1);
    const operator = await validateSsoToken(GUID, { get, expire });
    expect(operator).toMatchObject({ userCode: 'acc-r29' });
    expect(expire).toHaveBeenCalledWith(KEY, 1800);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenNthCalledWith(2, KEY);
  });

  it('EXPIRE ném lỗi nhưng raw còn nguyên -> vẫn operator (best-effort vòng 25)', async () => {
    const get = vi.fn(async () => RAW);
    const expire = vi.fn(async () => {
      throw new Error('Redis lỗi');
    });
    const operator = await validateSsoToken(GUID, { get, expire });
    expect(operator).toMatchObject({ userCode: 'acc-r29' });
  });
});
