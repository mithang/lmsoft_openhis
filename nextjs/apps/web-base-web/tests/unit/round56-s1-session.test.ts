import { describe, expect, it } from 'vitest';
import { normalizeOperator, validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 56 S1 web-base-web, nền V2.2 94a7418b1 — rà soát
 * session/auth/middleware, phạm vi lib xác thực (không
 * Shell.tsx, không merge/push, parent tích hợp).
 *
 * Quy trình: (1) Planning — đọc lib/session, lib/csrf,
 * lib/safe-next, lib/require-operator, lib/sso-adopt và các
 * route auth; (2) Review — senior tự duyệt theo mẫu 3 (trắng
 * sạch, xanh nước biển, trang trọng; vòng này không đổi giao
 * diện): session/CSRF/safe-next đã kín các vòng trước, khuyết
 * thật còn ở normalizeOperator; (3) Development — test đỏ
 * trước, sửa tối thiểu fail-closed; (4) Testing — targeted +
 * hồi quy sso-adopt/session/CSRF + tsc, không build, không
 * đăng nhập thật, không chạm Redis thật; (5) Review — đọc lại
 * diff, tiếng Việt có dấu; (6) Publishing — chỉ commit branch
 * slice, không merge/push.
 *
 * Khuyết thật: normalizeOperator chỉ gom biến thể hoa-thường
 * cho cờ MustChangePassword (vòng 28 S2), mọi trường còn lại
 * chỉ đọc đúng một khóa PascalCase. Nhưng phía .NET gốc
 * (OperatorProvider.GetCurrent) deserialize OperatorModel
 * bằng Newtonsoft bind không phân biệt hoa-thường, nên cùng
 * một bản Redis hai phía hiểu khác nhau:
 * - {UserId:'u1', userid:'u2'} hoặc {IsAdministrator:false,
 *   isadministrator:true} hay {OrganizeId:'org1',
 *   organizeid:'org2'}: .NET lấy biến thể ghi sau, BFF lấy
 *   khóa PascalCase — phiên BFF mang danh tính/quyền/phạm vi
 *   tổ chức khác phiên SSO gốc mà không ai báo lỗi.
 * - Payload chỉ có biến thể thường {userid, usercode,
 *   isadministrator}: .NET nhận đủ danh tính/quyền, BFF coi
 *   trắng danh tính và từ chối nhận phiên.
 * Nay gom mọi khóa fold trùng cho từng trường đã map như cờ
 * MustChangePassword và danh tính vòng 50/55: biến thể nhất
 * quán (kể cả danh sách) mới tin, lệch nhau là payload mơ hồ
 * -> null fail-closed, không tự đoán phía nào đúng. Payload
 * PascalCase chuẩn do SSO ghi không đổi hành vi.
 */

const BASE = {
  UserId: 'u1',
  UserCode: '000000',
  UserName: 'Quản trị viên',
  OrganizeId: 'org1',
  TopOrganizeId: 'org1',
};

describe('vòng 56 S1 — normalizeOperator gom biến thể hoa-thường mọi trường', () => {
  it('payload PascalCase chuẩn giữ nguyên hành vi cũ', () => {
    const operator = normalizeOperator({ ...BASE, IsAdministrator: true });
    expect(operator?.userId).toBe('u1');
    expect(operator?.userCode).toBe('000000');
    expect(operator?.organizeId).toBe('org1');
    expect(operator?.isAdministrator).toBe(true);
  });

  it('biến thể thường nhất quán được nhận như phía .NET', () => {
    const operator = normalizeOperator({
      userid: 'u1',
      usercode: '000000',
      username: 'Quản trị viên',
      organizeid: 'org1',
      isadministrator: true,
      rolecodelist: ['admin'],
    });
    expect(operator?.userId).toBe('u1');
    expect(operator?.userCode).toBe('000000');
    expect(operator?.organizeId).toBe('org1');
    expect(operator?.isAdministrator).toBe(true);
    expect(operator?.roleCodeList).toEqual(['admin']);
  });

  it('hai biến thể cùng giá trị vẫn nhận, kể cả danh sách và null', () => {
    const operator = normalizeOperator({
      ...BASE,
      userid: 'u1',
      RoleCodeList: ['admin'],
      rolecodelist: ['admin'],
      StaffId: null,
      staffid: null,
    });
    expect(operator?.userId).toBe('u1');
    expect(operator?.roleCodeList).toEqual(['admin']);
    expect(operator?.staffId).toBeNull();
  });

  it('biến thể lệch danh tính/quyền/tổ chức -> null fail-closed', () => {
    for (const payload of [
      { ...BASE, userid: 'u2' },
      { ...BASE, usercode: 'khac' },
      { ...BASE, IsAdministrator: false, isadministrator: true },
      { ...BASE, IsRoot: false, ISROOT: true },
      { ...BASE, organizeid: 'org2' },
      { ...BASE, toporganizeid: 'org2' },
      { ...BASE, RoleCodeList: [], rolecodelist: ['admin'] },
      { ...BASE, NeedChooseOrgFlag: false, needchooseorgflag: true },
    ]) {
      expect(normalizeOperator(payload)).toBeNull();
    }
  });

  it('biến thể sai kiểu hoặc null cạnh giá trị thật -> null', () => {
    for (const payload of [
      { ...BASE, userid: 123 },
      { ...BASE, UserId: null, userid: 'u1' },
      { ...BASE, isadministrator: 'true' },
      { ...BASE, roleidlist: [1] },
    ]) {
      expect(normalizeOperator(payload)).toBeNull();
    }
  });

  it('validateSsoToken không mint phiên từ payload mơ hồ, không gia hạn TTL', async () => {
    const token = '123e4567-e89b-12d3-a456-426614174000';
    const raw = JSON.stringify({ ...BASE, userid: 'u2' });
    let expireCalls = 0;
    const client = {
      get: async () => raw,
      expire: async () => {
        expireCalls += 1;
        return 1;
      },
    };
    await expect(validateSsoToken(token, client)).resolves.toBeNull();
    expect(expireCalls).toBe(0);
  });
});
