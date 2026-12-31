import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 55 S1 web-base-web, nền V2.2 44bcaa9dc — rà soát
 * session/CSRF/MustChangePassword, phạm vi src/lib xác thực
 * (không Shell.tsx, không globals.css).
 *
 * Quy trình: (1) Planning — đọc lib/session, lib/csrf,
 * lib/must-change-password, lib/sso-adopt, lib/baseapi (enrich
 * cờ authoritative) và test khóa các vòng 28/50/54; (2) Review
 * — senior tự duyệt: session/CSRF đã kín ở các vòng trước,
 * khuyết thật còn ở enrich MustChangePassword của baseapi;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed;
 * (4) Testing — targeted + hồi quy must-change/session/CSRF,
 * không build, không đăng nhập thật, không gọi upstream thật;
 * (5) Review — đọc lại diff, tiếng Việt có dấu; (6) Publishing
 * — chỉ commit branch slice, không merge/push (parent tích hợp).
 *
 * Khuyết thật: resolveMustChangePasswordFlagWith chỉ đọc đúng
 * hai khóa `userId` và `mustChangePassword ?? MustChangePassword`
 * trong payload BuildLoginStatusOpr (OperatorModelSchema
 * passthrough giữ nguyên mọi khóa lạ), trong khi các đường
 * khác của cùng họ cờ đã gom mọi biến thể hoa-thường vì .NET
 * bind không phân biệt hoa-thường (normalizeOperator vòng 28
 * S2, UserIdentitySchema vòng 52 S4, clearSsoMustChangePassword
 * vòng 50 S1). Hệ quả: payload Pascal toàn bộ
 * {UserId, MustChangePassword:true} — dạng khóa mà chính hàm
 * này đã nhận ở cờ từ vòng 28 — bị coi lệch danh tính nên
 * enrich trả undefined, snapshot Redis thiếu cờ thì phiên
 * nhận qua sso-adopt không bị hạn chế dù DB đang bật cờ; và
 * payload hai biến thể lệch nhau
 * {mustChangePassword:false, MustChangePassword:true} cho
 * authoritative false thắng cả snapshot true ở sso-adopt,
 * gỡ hạn chế oan. Nay gom mọi khóa fold trùng của userId và
 * cờ: biến thể nhất quán (kể cả vendor 1/0) mới tin, lệch
 * nhau/sai kiểu là payload mơ hồ -> undefined để caller giữ
 * cờ snapshot/CheckPwd như hợp đồng cũ, không tự đoán.
 *
 * Kèm theo cùng khối cache enrich: khóa đệm ghép chuỗi
 * `userId@tổChức` nhập nhằng ranh giới `@` (userId `a@b` tổ
 * chức `c` trùng khóa userId `a` tổ chức `b@c`, cờ của người
 * này áp cho người kia trong 60 giây) — họ lỗi khóa đệm đã
 * đóng ở lib/user-token vòng 20 S5 bằng bộ JSON. Nay khóa là
 * JSON [userId, tổChức], invalidate xóa theo phần tử đầu đã
 * phân tích, và mục hết hạn được dọn mỗi lần truy cập thay vì
 * nằm lại Map vô hạn như lib/user-token vòng 24 S5.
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

const operator = { userId: 'u1', topOrganizeId: 'org1' };

function fetcher(payload: Record<string, unknown>) {
  return vi.fn(async () => payload);
}

describe('vòng 55 S1 — enrich MustChangePassword gom biến thể hoa-thường', () => {
  it('payload Pascal toàn bộ {UserId, MustChangePassword} vẫn enrich được', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ UserId: 'u1', MustChangePassword: true }),
      ),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ USERID: 'u1', MUSTCHANGEPASSWORD: 0 }),
      ),
    ).resolves.toBe(false);
  });

  it('hai biến thể cờ lệch nhau là mơ hồ -> undefined, không gỡ hạn chế oan', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u1',
          mustChangePassword: false,
          MustChangePassword: true,
        }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u1',
          mustChangePassword: true,
          MUSTCHANGEPASSWORD: false,
        }),
      ),
    ).resolves.toBeUndefined();
  });

  it('biến thể userId lệch nhau hoặc sai kiểu -> undefined như lệch danh tính', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ userId: 'u1', UserId: 'nguoi-khac', mustChangePassword: false }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ userId: 'u1', UserId: 123, mustChangePassword: false }),
      ),
    ).resolves.toBeUndefined();
  });

  it('biến thể nhất quán kể cả vendor 1/0 và null coi như vắng vẫn tin', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: ' u1 ',
          UserId: 'u1',
          mustChangePassword: 1,
          MustChangePassword: true,
        }),
      ),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u1',
          mustChangePassword: null,
          MustChangePassword: false,
        }),
      ),
    ).resolves.toBe(false);
  });

  it('cờ rác ở bất kỳ biến thể nào -> undefined, không đoán từ biến thể còn lại', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({
          userId: 'u1',
          mustChangePassword: true,
          MustChangePassword: 'false',
        }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(
        operator,
        fetcher({ userId: 'u1', mustChangePassword: 'true' }),
      ),
    ).resolves.toBeUndefined();
  });
});

describe('vòng 55 S1 — khóa đệm cờ enrich không nhập nhằng ranh giới @', () => {
  beforeEach(() => {
    mockPost.mockReset();
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    invalidateMustChangePasswordCache({ userId: 'a@b' });
    invalidateMustChangePasswordCache({ userId: 'a' });
  });

  it('cờ của userId a@b tổ chức c không áp cho userId a tổ chức b@c', async () => {
    mockPost
      .mockResolvedValueOnce({ userId: 'a@b', mustChangePassword: true })
      .mockResolvedValueOnce({ userId: 'a', mustChangePassword: false });
    await expect(
      resolveMustChangePasswordFlag({ userId: 'a@b', topOrganizeId: 'c' }),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlag({ userId: 'a', topOrganizeId: 'b@c' }),
    ).resolves.toBe(false);
    expect(mockPost).toHaveBeenCalledTimes(2);
    // Cùng một người/cùng tổ chức vẫn dùng đệm như cũ, và
    // invalidate đúng người đó buộc enrich lại.
    await expect(
      resolveMustChangePasswordFlag({ userId: 'a@b', topOrganizeId: 'c' }),
    ).resolves.toBe(true);
    expect(mockPost).toHaveBeenCalledTimes(2);
    invalidateMustChangePasswordCache({ userId: 'a@b' });
    mockPost.mockResolvedValueOnce({ userId: 'a@b', mustChangePassword: false });
    await expect(
      resolveMustChangePasswordFlag({ userId: 'a@b', topOrganizeId: 'c' }),
    ).resolves.toBe(false);
    expect(mockPost).toHaveBeenCalledTimes(3);
  });
});
