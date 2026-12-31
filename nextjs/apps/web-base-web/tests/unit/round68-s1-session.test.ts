import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 68 S1 web-base-web, nền 53bac94a5 — rà soát session
 * (chỉ sửa src/lib/session.ts + test này, không merge/push,
 * không Shell.tsx, không đăng nhập/build thật).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/must-change-password,
 * test S1 vòng 67 và OperatorModel.cs gốc để không trùng) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy vòng 67, tsc) → Review
 * (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ
 * commit branch slice, parent tích hợp).
 *
 * Khuyết thật còn sót sau vòng 67: biên store đã chốt biến
 * thể fold/sai kiểu cho danh tính/cơ sở/cờ quyền/danh sách
 * vai trò, nhưng danh sách trường đã biết còn thiếu các
 * trường phụ của chính OperatorModel.cs (rygh, userName,
 * loginIPAddress, loginIPAddressName, loginTime,
 * departmentName) và hai trường bí mật token/access_token.
 * Biến thể lệch ({userName:'Người A', UserName:'Người B'},
 * {departmentName:'Khoa Nội', DepartmentName:'Khoa Ngoại'})
 * vẫn vào store nguyên khối: đầu đọc canonical của BFF
 * (identity sig, hiển thị, user-token gọi userName.trim())
 * hiểu một giá trị, phía .NET bind JSON không phân biệt
 * hoa-thường hiểu giá trị kia; trường phụ sai kiểu
 * (userName số/object) vào store rồi vỡ .trim() ở đầu xuôi
 * thay vì bị từ chối tại chốt phiên như vòng 67. Riêng
 * token/access_token non-null là bí mật phiên SSO: đường
 * nhận phiên SSO đã lược bỏ (vòng 20) và schema
 * BuildLoginStatusOpr chỉ nhận null/thiếu (vòng 63 S4),
 * nhưng biên store vẫn lưu nguyên và getSession trả ra cho
 * mọi caller — bề mặt rò khóa phiên nếu một route sau này
 * trả operator nguyên khối.
 *
 * Nay biên store xét đủ trường OperatorModel đã biết:
 * trường phụ chuỗi phải nhất quán mọi biến thể fold và
 * đúng kiểu như vòng 67, token/access_token chỉ null/thiếu
 * thật mới qua (non-null kể cả chuỗi rỗng/số 0 là bí mật
 * lệch spec -> không mint/cập nhật/xoay, phiên cũ không bị
 * đụng). Null/thiếu thật của một khóa duy nhất, false/[]
 * thật, biến thể nhất quán và trường passthrough lạ giữ
 * nguyên; phiên hợp lệ không đổi.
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

describe('vòng 68 S1 — biên store xét đủ trường OperatorModel', () => {
  it('biến thể fold lệch trường phụ không mint được', () => {
    for (const ambiguous of [
      { ...operator, UserName: 'Người B' },
      { ...operator, USERNAME: 'Người B' },
      { ...operator, userName: null, UserName: 'Người A' },
      { ...operator, departmentName: 'Khoa Nội', DepartmentName: 'Khoa Ngoại' },
      { ...operator, rygh: 'GH01', RYGH: 'GH02' },
      { ...operator, loginIPAddress: '10.0.0.1', LoginIPAddress: '10.0.0.2' },
      {
        ...operator,
        loginIPAddressName: 'Hà Nội',
        LoginIPAddressName: 'Đà Nẵng',
      },
      {
        ...operator,
        loginTime: '2026-12-31T11:53:32',
        LoginTime: '2026-12-31T12:53:32',
      },
    ]) {
      expect(
        () => createSession(ambiguous as never),
        JSON.stringify(ambiguous),
      ).toThrow(/thiếu mã người dùng/);
    }
  });

  it('trường phụ sai kiểu không vào store', () => {
    for (const mistyped of [
      { ...operator, userName: 123 },
      { ...operator, userName: { ten: 'Người A' } },
      { ...operator, departmentName: ['Khoa Nội'] },
      { ...operator, rygh: true },
      { ...operator, loginIPAddress: 10 },
      { ...operator, loginIPAddressName: { tinh: 'Hà Nội' } },
      { ...operator, loginTime: 1767154412 },
      { ...operator, loginTime: new Date('2026-12-31T11:53:32Z') },
    ]) {
      expect(
        () => createSession(mistyped as never),
        JSON.stringify(mistyped),
      ).toThrow(/thiếu mã người dùng/);
    }
  });

  it('token/access_token non-null không vào store, mọi biến thể fold', () => {
    for (const secret of [
      { ...operator, token: 'khoa-phien-sso' },
      { ...operator, Token: 'khoa-phien-sso' },
      { ...operator, TOKEN: 'khoa-phien-sso' },
      { ...operator, access_token: 'khoa-truy-cap-sso' },
      { ...operator, AccessToken: 'khoa-truy-cap-sso' },
      { ...operator, token: '' },
      { ...operator, token: 0 },
      { ...operator, token: false },
      { ...operator, token: null, Token: 'khoa-phien-sso' },
    ]) {
      expect(
        () => createSession(secret as never),
        JSON.stringify(secret),
      ).toThrow(/thiếu mã người dùng/);
    }
  });

  it('cập nhật/xoay bằng operator lệch trường phụ hoặc mang bí mật bị từ chối, phiên cũ nguyên vẹn', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(
        updateSessionOperator(id, {
          ...operator,
          UserName: 'Người B',
        } as never),
      ).toBe(false);
      expect(
        updateSessionOperator(id, {
          ...operator,
          token: 'khoa-phien-sso',
        } as never),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          ...operator,
          departmentName: 'Khoa Nội',
          DepartmentName: 'Khoa Ngoại',
        } as never),
      ).toBeNull();
      expect(
        rotateSessionId(id, {
          ...operator,
          AccessToken: 'khoa-truy-cap-sso',
        } as never),
      ).toBeNull();
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userName).toBe('Người A');
      expect(stored.token).toBeUndefined();
      expect(stored.access_token).toBeUndefined();
    } finally {
      destroySession(id);
    }
  });

  it('biến thể nhất quán, null/false/[] thật và passthrough lạ giữ nguyên', () => {
    const { id } = createSession({
      ...operator,
      UserName: 'Người A',
      rygh: null,
      loginIPAddress: '',
      loginIPAddressName: null,
      loginTime: '2026-12-31T11:53:32',
      LoginTime: '2026-12-31T11:53:32',
      departmentName: 'Khoa Nội',
      DepartmentName: 'Khoa Nội',
      token: null,
      access_token: null,
      isAdministrator: false,
      truongLa: { giuNguyen: true },
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userName).toBe('Người A');
      expect(stored.rygh).toBeNull();
      expect(stored.loginIPAddress).toBe('');
      expect(stored.loginTime).toBe('2026-12-31T11:53:32');
      expect(stored.departmentName).toBe('Khoa Nội');
      expect(stored.token).toBeNull();
      expect(stored.access_token).toBeNull();
      expect(stored.isAdministrator).toBe(false);
      expect(stored.roleIdList).toEqual([]);
      expect(stored.truongLa).toEqual({ giuNguyen: true });
    } finally {
      destroySession(id);
    }
  });
});
