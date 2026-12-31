import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 72 S1 web-base-web, nền 7a4b2caeb — rà soát session
 * (chỉ sửa src/lib/session.ts + test này, không merge/push,
 * không đăng nhập thật, không ghi DB).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/must-change-password/
 * sso-adopt/csrf/identity-sig/user-token/env/safe-next và test
 * S1 vòng 67–71 để không trùng: vòng 67 từ chối biến thể fold
 * lệch nhau tại biên store, vòng 68 xét đủ trường
 * OperatorModel gồm bí mật token/access_token, vòng 69 giữ
 * hạn chế MustChangePassword khi cập nhật/xoay thiếu cờ,
 * vòng 70–71 gom biến thể fold về canonical) → Development
 * (test đỏ trước, sửa tối thiểu fail-closed) → Testing
 * (targeted vitest + hồi quy vòng 67–71, tsc) → Review (đọc
 * lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice, parent tích hợp).
 *
 * Khuyết thật còn sót ở biên store: copyOperator trải mọi
 * mảng cấp cao nhất bằng `[...v]` ngay trong lúc chụp bản
 * sao, trước mọi chốt nhất quán vòng 67–71. Mảng thưa có lỗ
 * trống vì thế bị biến thành mảng đặc đầy phần tử
 * `undefined`: trường danh sách đã biết
 * (roleIdList/roleCodeList/yfbmCodeList) chỉ bị từ chối sau
 * khi đã trải xong, còn mảng passthrough cấp cao nhất không
 * qua chốt kiểu nào nên vào store nguyên dạng đã densify
 * với phần tử undefined thật (JSON hóa thành null, đầu xuôi
 * gọi .trim() trên phần tử là vỡ). Mảng thưa độ dài lớn
 * (đã biết hay passthrough) còn khuếch đại bộ nhớ tại
 * mint/cập nhật/xoay dù số phần tử thật rất ít, vì việc
 * trải xảy ra trước khi bất kỳ chốt nào kịp từ chối.
 *
 * Nay bản sao chụp từ chối mọi mảng cấp cao nhất có lỗ
 * (đếm khóa chỉ số, không duyệt theo độ dài nên mảng thưa
 * dài bị từ chối ngay không khuếch đại): mint ném lỗi như
 * trắng danh tính, cập nhật trả false, xoay trả null và
 * không đụng phiên cũ. Mảng đặc []/['r1'] thật, null/false/0
 * thật và passthrough đặc giữ nguyên.
 */

const operator = {
  userId: 'u1',
  userCode: 'NV01',
  userName: 'Người A',
  roleIdList: [] as string[],
  topOrganizeId: 'org1',
};

/** Mảng thưa: phần tử đầu thật, một lỗ, phần tử cuối thật. */
function sparseList(): string[] {
  const list: string[] = ['r1'];
  list.length = 3;
  list[2] = 'r2';
  return list;
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

describe('vòng 72 S1 — mảng thưa có lỗ bị từ chối tại biên store phiên', () => {
  it('mint danh sách vai trò thưa ném lỗi, không lưu phần tử undefined', () => {
    expect(() =>
      createSession({ ...operator, roleIdList: sparseList() } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, RoleIdList: sparseList() } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, yfbmCodeList: sparseList() } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, roleCodeList: sparseList() } as never),
    ).toThrow();
  });

  it('mint mảng passthrough thưa và mảng thưa dài cũng bị từ chối', () => {
    expect(() =>
      createSession({ ...operator, truongThua: sparseList() } as never),
    ).toThrow();
    const huge: string[] = ['r1'];
    huge.length = 10_000_000;
    expect(() =>
      createSession({ ...operator, roleIdList: huge } as never),
    ).toThrow();
  });

  it('cập nhật/xoay mảng thưa bị từ chối, phiên cũ nguyên vẹn', () => {
    const { id } = createSession({
      ...operator,
      roleIdList: ['r1'],
      mustChangePassword: true,
    } as never);
    try {
      expect(
        updateSessionOperator(id, {
          ...operator,
          roleIdList: sparseList(),
        } as never),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          ...operator,
          roleIdList: sparseList(),
          mustChangePassword: false,
        } as never),
      ).toBeNull();
      expect(
        updateSessionOperator(id, {
          ...operator,
          truongThua: sparseList(),
        } as never),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          ...operator,
          truongThua: sparseList(),
          mustChangePassword: false,
        } as never),
      ).toBeNull();
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.roleIdList).toEqual(['r1']);
      expect(stored.mustChangePassword).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('mảng đặc []/mã thật, null/false/0 và passthrough đặc giữ nguyên', () => {
    const { id } = createSession({
      ...operator,
      roleIdList: ['r1', 'r2'],
      roleCodeList: [],
      yfbmCodeList: null,
      isAdministrator: false,
      truongSo: 0,
      truongDanhSach: [0, false, null, ''],
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.roleIdList).toEqual(['r1', 'r2']);
      expect(stored.roleCodeList).toEqual([]);
      expect(stored.yfbmCodeList).toBeNull();
      expect(stored.isAdministrator).toBe(false);
      expect(stored.truongSo).toBe(0);
      expect(stored.truongDanhSach).toEqual([0, false, null, '']);
      // Bản sao trả ra vẫn cách ly mảng đặc khỏi store.
      (stored.roleIdList as string[]).push('r-la');
      expect(getSession(id)?.roleIdList).toEqual(['r1', 'r2']);
      // Cập nhật mảng đặc rỗng thật vẫn xóa vai trò như cũ.
      expect(
        updateSessionOperator(id, { ...operator, roleIdList: [] } as never),
      ).toBe(true);
      expect(getSession(id)?.roleIdList).toEqual([]);
    } finally {
      destroySession(id);
    }
  });
});
