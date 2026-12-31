import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 100 S1 web-base-web, nền f344af86e — residual vòng
 * 55/99 S1 ở enrich cờ MustChangePassword authoritative
 * (lib/baseapi resolveMustChangePasswordFlagWith): chốt
 * hiện tại chỉ đối chiếu userId của payload
 * BuildLoginStatusOpr với phiên rồi tin cờ, bỏ qua userCode
 * xung đột dù caller đăng nhập/nhận phiên SSO đều trình mã
 * người dùng kỳ vọng. Payload mang userId khớp nhưng
 * userCode của người khác là payload mơ hồ hai danh tính,
 * đúng dạng vòng 99 S1 đã fail-closed ở đường xóa cờ Redis
 * và vòng 60/62 ở biên store session: cờ false từ payload
 * đó trước đây thành authoritative false thắng cả cờ hạn
 * chế trong snapshot Redis ở sso-adopt, gỡ hạn chế buộc đổi
 * mật khẩu tạm dù chưa chứng minh được payload thuộc đúng
 * người. Nay xung đột userCode (kể cả biến thể fold, hai
 * biến thể lệch nhau, giá trị sai kiểu) trả undefined để
 * caller giữ cờ snapshot/CheckPwd như hợp đồng vòng 55;
 * khớp cả hai trường, payload thiếu/trắng userCode, caller
 * không trình userCode và cờ true/false/1/0 thật giữ
 * nguyên. Khóa đệm 60 giây cũng gồm userCode kỳ vọng, nếu
 * không lần enrich thiếu mã đã đệm cờ false sẽ áp cho lần
 * enrich có mã xung đột của cùng userId/cơ sở mà không xét
 * lại payload.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/baseapi.ts phần enrich cờ + test này, không
 * merge/push, không HO71, không login, không build) →
 * Review (đối chiếu vòng 55/99 S1 và caller login/sso-adopt)
 * → Development (test đỏ trước, sửa tối thiểu fail-closed)
 * → Testing (targeted vitest + hồi quy vòng 28/55 S1, tsc
 * nếu RAM cho phép) → Review (đọc lại diff, tiếng Việt đầy
 * đủ dấu) → Publishing (chỉ commit branch slice, parent
 * tích hợp).
 */

const mockPost = vi.hoisted(() => vi.fn());

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = mockPost;
  },
}));

vi.mock('../../src/lib/user-token', () => ({
  getServiceToken: vi.fn(async () => 'token-dich-vu-gia'),
}));

import {
  invalidateMustChangePasswordCache,
  resolveMustChangePasswordFlag,
  resolveMustChangePasswordFlagWith,
} from '@/lib/baseapi';

const operator = {
  userId: 'u-100',
  userCode: 'NV100',
  topOrganizeId: 'org100',
};

function fetcher(payload: Record<string, unknown>) {
  return vi.fn(async () => payload);
}

describe('vòng 100 S1 — enrich cờ không bỏ qua userCode xung đột', () => {
  it('userId khớp nhưng userCode của người khác: undefined, không gỡ hạn chế', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u-100',
          userCode: 'NVNGUOIKIA',
          mustChangePassword: false,
        }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          UserId: 'u-100',
          'user-code': 'NVNGUOIKIA',
          MustChangePassword: false,
        }),
      ),
    ).resolves.toBeUndefined();
  });

  it('hai biến thể userCode lệch nhau hoặc sai kiểu là payload mơ hồ', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u-100',
          userCode: 'NV100',
          UserCode: 'NVNGUOIKIA',
          mustChangePassword: false,
        }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u-100',
          userCode: 100,
          mustChangePassword: false,
        }),
      ),
    ).resolves.toBeUndefined();
  });

  it('khớp cả hai trường, payload vắng/trắng userCode, caller thiếu mã giữ nguyên', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: ' u-100 ',
          userCode: ' NV100 ',
          mustChangePassword: false,
        }),
      ),
    ).resolves.toBe(false);
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ userId: 'u-100', userCode: '  ', mustChangePassword: true }),
      ),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlagWith(
        { userId: 'u-100', topOrganizeId: 'org100' },
        fetcher({
          userId: 'u-100',
          userCode: 'NV100',
          mustChangePassword: 0,
        }),
      ),
    ).resolves.toBe(false);
  });
});

describe('vòng 100 S1 — đệm enrich không áp cờ qua userCode kỳ vọng khác', () => {
  beforeEach(() => {
    mockPost.mockReset();
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    invalidateMustChangePasswordCache({ userId: 'u-100' });
  });

  it('cờ đệm từ lần thiếu mã không thắng lần trình mã xung đột', async () => {
    const payload = {
      userId: 'u-100',
      userCode: 'NVNGUOIKIA',
      mustChangePassword: false,
    };
    mockPost.mockResolvedValue(payload);
    await expect(
      resolveMustChangePasswordFlag({
        userId: 'u-100',
        topOrganizeId: 'org100',
      }),
    ).resolves.toBe(false);
    await expect(resolveMustChangePasswordFlag(operator)).resolves.toBeUndefined();
    expect(mockPost).toHaveBeenCalledTimes(2);
    // Cùng userId/cơ sở/mã kỳ vọng vẫn dùng đệm như cũ.
    await expect(
      resolveMustChangePasswordFlag({
        userId: 'u-100',
        topOrganizeId: 'org100',
      }),
    ).resolves.toBe(false);
    expect(mockPost).toHaveBeenCalledTimes(2);
  });
});
