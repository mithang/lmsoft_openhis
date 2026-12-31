import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearMustChangeSession,
  mustChangeForbidden,
  operatorMustChangePassword,
} from '@/lib/must-change-password';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 67 S1 web-base-web, nền 8bf70d5c7 — rà soát session
 * (chỉ sửa src/lib/session.ts + test này, không merge/push,
 * không Shell.tsx, không đăng nhập/build thật).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi ba tệp
 * phiên được phép) → Review (đọc session/must-change-password/
 * require-operator và test S1 vòng 60–65 để không trùng: vòng
 * 60 chốt kiểu trường danh tính, vòng 62 chứng minh cùng
 * người, vòng 63 chụp bản sao một lần, vòng 65 gom biến thể
 * cờ MustChangePassword ở lớp guard) → Development (test đỏ
 * trước, sửa tối thiểu fail-closed) → Testing (targeted
 * vitest + hồi quy vòng 60/62/63/65, tsc nếu khả thi) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 *
 * Khuyết thật còn sót ở biên store phiên: bản sao operator
 * lưu vào store là passthrough giữ nguyên khóa lạ, nhưng
 * chốt mint/cập nhật/xoay chỉ đọc khóa canonical của danh
 * tính. Biến thể fold lệch nhau của danh tính/cơ sở/cờ
 * quyền/danh sách vai trò ({userId:'u1', UserId:'u2'},
 * {isAdministrator:false, IsAdministrator:true},
 * {topOrganizeId:'org1', TopOrganizeId:'org2'},
 * {roleIdList:[], RoleIdList:['r-admin']}) vẫn vào store
 * nguyên khối: đầu đọc canonical của BFF hiểu một người/một
 * cơ sở/không quyền, đầu đọc fold và phía .NET bind JSON
 * không phân biệt hoa-thường (chốt vòng 55/56/64/65) hiểu
 * người/cơ sở/quyền khác — đúng payload mơ hồ mà
 * normalizeOperator vòng 56 từ chối ở đường nhận phiên SSO
 * nhưng biên store chưa từ chối. Trường đã biết sai kiểu
 * ngoài danh tính (topOrganizeId số/object, isRoot chuỗi
 * 'true'/số 1, roleIdList chuỗi/phần tử số) cũng vào store
 * rồi vỡ .trim()/schema ở đầu xuôi thay vì bị từ chối tại
 * chốt phiên như trường danh tính vòng 60. Riêng cờ hạn chế
 * MustChangePassword nằm ở khóa không liệt kê được bị
 * copyOperator bỏ qua khi sao chép (chỉ chép thuộc tính
 * liệt kê được) nên phiên hạn chế thành phiên thường —
 * fail-open, ngược với danh tính/cờ quyền không liệt kê
 * được bị bỏ theo hướng fail-closed.
 *
 * Nay biên store kiểm chứng bản sao sẽ lưu: mọi biến thể
 * fold của trường đã biết phải nhất quán đúng một giá trị
 * và đúng kiểu (chuỗi/cờ boolean/danh sách chuỗi; null/
 * thiếu thật của một khóa duy nhất giữ nguyên, null cạnh
 * giá trị thật là mơ hồ như vòng 56), lệch nhau/sai kiểu
 * là operator mơ hồ -> không mint/cập nhật/xoay, phiên cũ
 * không bị đụng. Cờ MustChangePassword giữ ngữ nghĩa hợp
 * nhất vòng 65 (một biến thể true là hạn chế, phiên hạn
 * chế vẫn mint được để vào trang đổi mật khẩu) và bản sao
 * lưu canonical true kể cả khi biến thể true không liệt kê
 * được. Trường passthrough lạ, []/false/null thật và biến
 * thể nhất quán giữ nguyên.
 */

const operator = {
  userId: 'u1',
  userCode: 'NV01',
  userName: null,
  roleIdList: [] as string[],
  topOrganizeId: 'org1',
};

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

describe('vòng 67 S1 — biên store từ chối bản sao operator mơ hồ', () => {
  it('biến thể fold lệch danh tính/cơ sở/cờ quyền/vai trò không mint được', () => {
    for (const ambiguous of [
      { ...operator, UserId: 'u2' },
      { ...operator, USERCODE: 'NV02' },
      { ...operator, isAdministrator: false, IsAdministrator: true },
      { ...operator, isRoot: true, ISROOT: false },
      { ...operator, TopOrganizeId: 'org2' },
      { ...operator, topOrganizeId: null, TopOrganizeId: 'org1' },
      { ...operator, RoleIdList: ['r-admin'] },
      { ...operator, roleCodeList: ['admin'], RoleCodeList: [] },
    ]) {
      expect(
        () => createSession(ambiguous as never),
        JSON.stringify(ambiguous),
      ).toThrow(/thiếu mã người dùng/);
    }
  });

  it('trường đã biết sai kiểu ngoài danh tính không vào store', () => {
    for (const mistyped of [
      { ...operator, topOrganizeId: 123 },
      { ...operator, organizeId: { id: 'org1' } },
      { ...operator, staffId: ['s1'] },
      { ...operator, isRoot: 'true' },
      { ...operator, isAdministrator: 1 },
      { ...operator, isHospAdministrator: 'false' },
      { ...operator, roleIdList: 'r1' },
      { ...operator, roleIdList: ['r1', 2] },
      { ...operator, yfbmCodeList: [null] },
    ]) {
      expect(
        () => createSession(mistyped as never),
        JSON.stringify(mistyped),
      ).toThrow(/thiếu mã người dùng/);
    }
  });

  it('biến thể nhất quán, null/false/[] thật và passthrough lạ giữ nguyên', () => {
    const { id } = createSession({
      ...operator,
      UserId: 'u1',
      TopOrganizeId: 'org1',
      isAdministrator: false,
      IsAdministrator: false,
      RoleIdList: [],
      organizeId: null,
      truongLa: { giuNguyen: true },
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.topOrganizeId).toBe('org1');
      expect(stored.isAdministrator).toBe(false);
      expect(stored.roleIdList).toEqual([]);
      expect(stored.organizeId).toBeNull();
      expect(stored.truongLa).toEqual({ giuNguyen: true });
    } finally {
      destroySession(id);
    }
  });

  it('cập nhật/xoay bằng operator mơ hồ bị từ chối, phiên cũ nguyên vẹn', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(
        updateSessionOperator(id, {
          ...operator,
          IsAdministrator: true,
          isAdministrator: false,
        } as never),
      ).toBe(false);
      expect(
        rotateSessionId(id, { ...operator, UserId: 'u2' } as never),
      ).toBeNull();
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.isAdministrator).toBeUndefined();
    } finally {
      destroySession(id);
    }
  });

  it('cờ hạn chế ở khóa không liệt kê được vẫn giữ phiên hạn chế', async () => {
    const restricted: Record<string, unknown> = {
      ...operator,
      mustChangePassword: false,
    };
    Object.defineProperty(restricted, 'MustChangePassword', {
      value: true,
      enumerable: false,
    });
    const { id } = createSession(restricted as never);
    try {
      const stored = getSession(id);
      expect(operatorMustChangePassword(stored)).toBe(true);
      const req = { cookies: { get: () => ({ value: id }) } };
      expect(mustChangeForbidden(req, stored)?.status).toBe(403);
      // Tự đổi mật khẩu xong vẫn xóa được hạn chế và xoay id.
      const clearReq = {
        cookies: {
          get: (name: string) =>
            name === 'ohis_next_session_base_web' ? { value: id } : undefined,
        },
      };
      const rotated = await clearMustChangeSession(clearReq, stored as never);
      expect(rotated).not.toBeNull();
      const renewed = getSession(rotated?.id);
      expect(operatorMustChangePassword(renewed)).toBe(false);
      if (rotated) destroySession(rotated.id);
    } finally {
      destroySession(id);
    }
  });

  it('biến thể cờ hạn chế lệch nhau vẫn mint phiên hạn chế như vòng 65', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: false,
      MustChangePassword: true,
    } as never);
    try {
      expect(operatorMustChangePassword(getSession(id))).toBe(true);
    } finally {
      destroySession(id);
    }
  });
});
