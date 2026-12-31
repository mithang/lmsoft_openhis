import { beforeEach, describe, expect, it, vi } from 'vitest';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 71 S1 web-base-web, nền 01b95e5d2 — rà soát session
 * (chỉ sửa src/lib/session.ts + test này + docs/round71-s1.md,
 * không merge/push, không đăng nhập thật, không ghi DB).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/must-change-password/
 * cookies/env và test S1 vòng 67–70 để không trùng: vòng 67
 * từ chối biến thể fold lệch nhau tại biên store, vòng 68 xét
 * đủ trường OperatorModel gồm bí mật token/access_token, vòng
 * 69 giữ hạn chế MustChangePassword khi cập nhật/xoay thiếu
 * cờ, vòng 70 gom biến thể hai trường danh tính về canonical)
 * → Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy vòng 67–70, tsc) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 *
 * Khuyết thật còn sót (residual vòng 70): biến thể fold của
 * trường đã biết NGOÀI danh tính (cơ sở TopOrganizeId, cờ
 * quyền IsAdministrator/IsRoot, danh sách RoleIdList,
 * NeedChooseOrgFlag, trường phụ UserName...) đứng một mình
 * vẫn vào store nguyên khóa biến thể vì một giá trị duy nhất
 * không tự lệch chốt nhất quán vòng 67/68, trong khi đầu đọc
 * canonical của BFF (operator.topOrganizeId/isAdministrator/
 * roleIdList) không thấy giá trị đó: cơ sở thật bị coi thiếu
 * nên nhiều đường lùi về cơ sở demo, quyền/vai trò thật bị
 * coi không có ở đầu canonical nhưng đầu đọc fold và phía
 * .NET bind không phân biệt hoa-thường lại thấy — bản lưu mơ
 * hồ đúng họ vòng 67/70. Biến thể trùng nhất quán cạnh
 * canonical cũng sống sót trong bản lưu: caller lấy bản sao
 * getSession, sửa trường canonical (enrich cơ sở/quyền) rồi
 * cập nhật lại thì biến thể cũ lệch giá trị mới và chốt vòng
 * 67 từ chối cập nhật hợp lệ. Cờ MustChangePassword dạng
 * biến thể false đứng một mình cũng lưu nguyên biến thể,
 * canonical vắng mặt.
 *
 * Nay snapshotOperator gom mọi biến thể fold của trường
 * OperatorModel đã biết về khóa canonical duy nhất trong bản
 * sao sẽ lưu (nhất quán đã chốt vòng 67/68 nên không tự đoán
 * khi lệch; lệch vẫn bị từ chối như cũ). Cờ hạn chế giữ ngữ
 * nghĩa hợp nhất vòng 65/69: có boolean thì một biến thể
 * true là canonical true, chỉ false tường minh là canonical
 * false, thiếu/null/rác giữ nguyên để vòng 69 còn phân biệt
 * absent với false tường minh. Null/false/[]/0 thật và
 * passthrough lạ giữ nguyên giá trị.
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

describe('vòng 71 S1 — biến thể trường đã biết gom về canonical tại biên store', () => {
  it('mint biến thể cơ sở/quyền/vai trò đứng một mình lưu canonical duy nhất', () => {
    const { id } = createSession({
      userId: 'u1',
      userCode: 'NV01',
      UserName: 'Người A',
      TopOrganizeId: 'org2',
      OrganizeId: 'org2',
      IsAdministrator: true,
      IsRoot: false,
      RoleIdList: ['r1'],
      RoleCodeList: [],
      NeedChooseOrgFlag: true,
      mustChangePassword: true,
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.topOrganizeId).toBe('org2');
      expect(stored.organizeId).toBe('org2');
      expect(stored.isAdministrator).toBe(true);
      expect(stored.isRoot).toBe(false);
      expect(stored.roleIdList).toEqual(['r1']);
      expect(stored.roleCodeList).toEqual([]);
      expect(stored.needChooseOrgFlag).toBe(true);
      expect(stored.userName).toBe('Người A');
      for (const variant of [
        'TopOrganizeId',
        'OrganizeId',
        'IsAdministrator',
        'IsRoot',
        'RoleIdList',
        'RoleCodeList',
        'NeedChooseOrgFlag',
        'UserName',
      ]) {
        expect(variant in stored, variant).toBe(false);
      }
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('bản sao trả ra sửa canonical rồi cập nhật lại không bị biến thể cũ chặn', () => {
    const { id } = createSession({
      ...operator,
      TopOrganizeId: 'org1',
      isAdministrator: false,
      IsAdministrator: false,
    } as never);
    try {
      const copy = getSession(id) as Record<string, unknown>;
      expect('TopOrganizeId' in copy).toBe(false);
      expect('IsAdministrator' in copy).toBe(false);
      copy.topOrganizeId = 'org2';
      copy.isAdministrator = true;
      expect(updateSessionOperator(id, copy as never)).toBe(true);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.topOrganizeId).toBe('org2');
      expect(stored.isAdministrator).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('cập nhật biến thể đứng một mình đổi cơ sở/quyền canonical, giữ hạn chế thiếu cờ', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    try {
      expect(
        updateSessionOperator(id, {
          userId: 'u1',
          userCode: 'NV01',
          TopOrganizeId: 'org2',
          IsRoot: true,
          RoleIdList: ['r-admin'],
        } as never),
      ).toBe(true);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.topOrganizeId).toBe('org2');
      expect(stored.isRoot).toBe(true);
      expect(stored.roleIdList).toEqual(['r-admin']);
      expect('TopOrganizeId' in stored).toBe(false);
      expect('IsRoot' in stored).toBe(false);
      expect('RoleIdList' in stored).toBe(false);
      expect(stored.mustChangePassword).toBe(true);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('xoay với cờ biến thể false tường minh lưu canonical false duy nhất', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    const rotated = rotateSessionId(id, {
      userId: 'u1',
      userCode: 'NV01',
      TopOrganizeId: 'org2',
      MustChangePassword: false,
    } as never);
    try {
      expect(rotated).not.toBeNull();
      const stored = getSession(rotated?.id) as Record<string, unknown>;
      expect(stored.topOrganizeId).toBe('org2');
      expect('TopOrganizeId' in stored).toBe(false);
      expect(stored.mustChangePassword).toBe(false);
      expect('MustChangePassword' in stored).toBe(false);
      expect(operatorMustChangePassword(stored as never)).toBe(false);
    } finally {
      destroySession(id);
      if (rotated) destroySession(rotated.id);
    }
  });

  it('cờ biến thể true thắng canonical false và chỉ còn canonical true', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: false,
      MustChangePassword: true,
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.mustChangePassword).toBe(true);
      expect('MustChangePassword' in stored).toBe(false);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('null/false/[]/0 thật và passthrough lạ giữ nguyên, biến thể lệch vẫn bị từ chối', () => {
    const { id } = createSession({
      ...operator,
      organizeId: null,
      OrganizeId: null,
      Token: null,
      isAdministrator: false,
      truongSo: 0,
      truongLa: { giuNguyen: true },
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.organizeId).toBeNull();
      expect('OrganizeId' in stored).toBe(false);
      expect(stored.token).toBeNull();
      expect('Token' in stored).toBe(false);
      expect(stored.isAdministrator).toBe(false);
      expect(stored.roleIdList).toEqual([]);
      expect(stored.truongSo).toBe(0);
      expect(stored.truongLa).toEqual({ giuNguyen: true });
      expect(
        updateSessionOperator(id, {
          ...operator,
          topOrganizeId: 'org1',
          TopOrganizeId: 'org2',
        } as never),
      ).toBe(false);
      expect(getSession(id)?.topOrganizeId).toBe('org1');
    } finally {
      destroySession(id);
    }
  });
});
