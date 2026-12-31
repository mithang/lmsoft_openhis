import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 73 S1 web-base-web, nền 8aa4e5acc — rà soát session
 * (chỉ sửa src/lib/session.ts + test này, không merge/push,
 * không đăng nhập thật, không ghi DB).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/sso-adopt
 * normalizeOperator/must-change-password/envelope-strip/
 * json-body và test S1 vòng 67–72 để không trùng: vòng 67 từ
 * chối biến thể fold lệch nhau tại biên store, vòng 68 xét đủ
 * trường OperatorModel gồm bí mật token/access_token, vòng
 * 69 giữ hạn chế MustChangePassword khi cập nhật/xoay thiếu
 * cờ, vòng 70–71 gom biến thể fold hoa-thường về canonical,
 * vòng 72 từ chối mảng thưa có lỗ) → Development (test đỏ
 * trước, sửa tối thiểu fail-closed) → Testing (targeted
 * vitest + hồi quy vòng 67–72, tsc) → Review (đọc lại diff,
 * tiếng Việt đầy đủ dấu) → Publishing (chỉ commit branch
 * slice, parent tích hợp).
 *
 * Khuyết thật còn sót: chốt fold ở biên store chỉ hạ
 * hoa-thường (toLowerCase) nên biến thể còn lại của trường
 * đã biết vẫn lọt nguyên khóa lạ — dấu phân cách
 * (login-time/login_time, user-id, must-change-password,
 * access-token), ký tự định dạng vô hình chèn giữa tên
 * (login\u200bTime, access\u200b_token) và dạng tương thích
 * Unicode toàn chiều (ｌｏｇｉｎＴｉｍｅ). Chính sách chuẩn hóa
 * khóa vòng 70–72 S4 (envelope-strip/json-body) đã coi các
 * dạng này là cùng một khóa khi cắt bí mật/trùng khóa, nhưng
 * biên store phiên chưa: loginTime dạng login-time sai kiểu
 * hoặc lệch giá trị cạnh loginTime thật vẫn vào store (đầu
 * đọc canonical thấy một mốc, đầu đọc chuẩn hóa thấy mốc
 * kia), access-token non-null là bí mật phiên SSO lưu nguyên
 * và getSession trả ra, must-change-password=true không được
 * gom về canonical nên guard operatorMustChangePassword
 * (chỉ fold hoa-thường) coi phiên hạn chế là phiên thường.
 * Riêng normalizeOperator ở sso-adopt.ts chưa map LoginTime
 * của OperatorModel Redis sang loginTime — ngoài phạm vi tệp
 * vòng này, ghi residual cho parent, không tự sửa.
 *
 * Nay biên store chuẩn hóa khóa trường đã biết theo cùng
 * chính sách vòng 72 S4 (NFKC + hạ hoa-thường + bỏ ký tự
 * định dạng/biến thể và dấu phân cách _- khoảng trắng .):
 * biến thể nhất quán gom về khóa canonical duy nhất như vòng
 * 71, lệch nhau/sai kiểu/bí mật non-null bị từ chối như vòng
 * 67/68, cờ hạn chế dạng biến thể gom theo ngữ nghĩa hợp
 * nhất vòng 65/69. access_token/accessToken/access-token
 * thống nhất về canonical access_token của OperatorModel.cs
 * (chỉ null/thiếu mới qua). Null/false/[]/0 thật và
 * passthrough lạ không trùng chuẩn hóa giữ nguyên.
 */

const operator = {
  userId: 'u1',
  userCode: 'NV01',
  userName: 'Người A',
  roleIdList: [] as string[],
  topOrganizeId: 'org1',
};

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

describe('vòng 73 S1 — biến thể fold còn lại của trường đã biết tại biên store', () => {
  it('loginTime dạng dấu phân cách/vô hình/toàn chiều gom về canonical', () => {
    const { id } = createSession({
      ...operator,
      'login-time': '2026-12-31T11:53:32',
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.loginTime).toBe('2026-12-31T11:53:32');
      expect(stored['login-time']).toBeUndefined();
    } finally {
      destroySession(id);
    }
    const second = createSession({
      ...operator,
      'login\u200bTime': '2026-12-31T11:53:32',
      'ｌｏｇｉｎＴｉｍｅ': '2026-12-31T11:53:32',
    } as never);
    try {
      const stored = getSession(second.id) as Record<string, unknown>;
      expect(stored.loginTime).toBe('2026-12-31T11:53:32');
      expect(stored['login\u200bTime']).toBeUndefined();
      expect(stored['ｌｏｇｉｎＴｉｍｅ']).toBeUndefined();
    } finally {
      destroySession(second.id);
    }
  });

  it('loginTime biến thể lệch giá trị hoặc sai kiểu bị từ chối', () => {
    expect(() =>
      createSession({
        ...operator,
        loginTime: '2026-12-31T11:53:32',
        login_time: '2026-12-31T12:53:32',
      } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, 'login-time': 1767154412 } as never),
    ).toThrow();
    expect(() =>
      createSession({
        ...operator,
        loginTime: '2026-12-31T11:53:32',
        'login.time': null,
      } as never),
    ).toThrow();
  });

  it('bí mật dạng access-token/vô hình non-null không vào store', () => {
    expect(() =>
      createSession({ ...operator, 'access-token': 'khoa-sso' } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, 'access\u200b_token': 'khoa-sso' } as never),
    ).toThrow();
    expect(() =>
      createSession({
        ...operator,
        accessToken: null,
        'access token': 'khoa-sso',
      } as never),
    ).toThrow();
    const { id } = createSession({
      ...operator,
      'access-token': null,
      token: null,
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.access_token).toBeNull();
      expect(stored['access-token']).toBeUndefined();
      expect(stored.accessToken).toBeUndefined();
    } finally {
      destroySession(id);
    }
  });

  it('cờ hạn chế dạng biến thể gom về canonical, không thành phiên thường', () => {
    const { id } = createSession({
      ...operator,
      'must-change-password': true,
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.mustChangePassword).toBe(true);
      expect(stored['must-change-password']).toBeUndefined();
      // Cập nhật thiếu cờ vẫn giữ hạn chế như vòng 69.
      expect(updateSessionOperator(id, { ...operator } as never)).toBe(true);
      expect(getSession(id)?.mustChangePassword).toBe(true);
      // Xoay với cờ false dạng biến thể là false tường minh.
      const rotated = rotateSessionId(id, {
        ...operator,
        must_change_password: false,
      } as never);
      expect(rotated).not.toBeNull();
      expect(getSession(rotated!.id)?.mustChangePassword).toBe(false);
      destroySession(rotated!.id);
    } finally {
      destroySession(id);
    }
  });

  it('danh tính/cơ sở dạng dấu phân cách chứng minh cùng người và gom canonical', () => {
    const { id } = createSession({
      'user-id': 'u1',
      'user-code': 'NV01',
      'top-organize-id': 'org1',
      'is-administrator': false,
      'role-id-list': ['r1'],
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect(stored.topOrganizeId).toBe('org1');
      expect(stored.isAdministrator).toBe(false);
      expect(stored.roleIdList).toEqual(['r1']);
      expect(stored['user-id']).toBeUndefined();
      // Cập nhật người khác dạng biến thể vẫn bị từ chối.
      expect(
        updateSessionOperator(id, {
          'user-id': 'u2',
          'user-code': 'NV01',
        } as never),
      ).toBe(false);
      expect(getSession(id)?.userId).toBe('u1');
    } finally {
      destroySession(id);
    }
  });

  it('null/false/[]/0 thật và passthrough lạ giữ nguyên', () => {
    const { id } = createSession({
      ...operator,
      loginTime: null,
      isRoot: false,
      roleCodeList: [],
      truongSo: 0,
      'truong-la': 'giữ nguyên',
      ghiChu: '',
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.loginTime).toBeNull();
      expect(stored.isRoot).toBe(false);
      expect(stored.roleCodeList).toEqual([]);
      expect(stored.truongSo).toBe(0);
      expect(stored['truong-la']).toBe('giữ nguyên');
      expect(stored.ghiChu).toBe('');
    } finally {
      destroySession(id);
    }
  });
});
