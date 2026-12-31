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
 * Vòng 70 S1 web-base-web, nền f38561ccd — rà soát session
 * (chỉ sửa src/lib/session.ts + test này + docs/round70-s1.md,
 * không merge/push, không đăng nhập thật, không ghi DB).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/must-change-password/
 * cookies, đường adopt/logout/rotate/update và test S1 vòng
 * 67/69 để không trùng: vòng 67 từ chối biến thể fold LỆCH
 * nhau tại biên store, vòng 69 giữ hạn chế MustChangePassword
 * khi cập nhật/xoay thiếu cờ) → Development (test đỏ trước,
 * sửa tối thiểu fail-closed) → Testing (targeted vitest + hồi
 * quy vòng 62/67/69, tsc) → Review (đọc lại diff, tiếng Việt
 * đầy đủ dấu) → Publishing (chỉ commit branch slice, parent
 * tích hợp).
 *
 * Khuyết thật còn sót: biến thể fold của danh tính đứng MỘT
 * MÌNH (chỉ `UserId`/`UserCode`, không có khóa canonical)
 * qua được chốt nhất quán vòng 67 (một giá trị duy nhất
 * không tự lệch) nhưng chốt chứng minh cùng người vòng 62
 * và hasOperatorIdentity chỉ đọc khóa canonical. Cập nhật/
 * xoay trình một trường canonical khớp của người cũ kèm
 * biến thể của NGƯỜI KHÁC ({userCode:'NV01', UserId:'u2'}
 * trên phiên u1/NV01) được chấp nhận, rồi
 * preserveKnownIdentity ghi canonical userId của người cũ
 * cạnh biến thể UserId của người kia — bản lưu mơ hồ hai
 * danh tính đúng dạng vòng 67 đã từ chối, đầu đọc canonical
 * hiểu một người, đầu đọc fold/.NET bind không phân biệt
 * hoa-thường hiểu người kia. Đường adopt normalizeOperator
 * vòng 56 đã gom biến thể về canonical trước khi mint,
 * biên store chưa gom nên chốt cùng người bị mù trước biến
 * thể. Ngược lại biến thể cùng người đứng một mình bị coi
 * trắng danh tính dù fold reader thấy rõ danh tính.
 *
 * Nay snapshotOperator gom biến thể fold của hai trường
 * danh tính về khóa canonical duy nhất trong bản sao sẽ
 * lưu (nhất quán đã chốt vòng 67 nên không tự đoán khi
 * lệch): chốt cùng người đối chiếu được cả biến thể, biến
 * thể người khác bị từ chối như mâu thuẫn canonical, bản
 * lưu không còn khóa biến thể danh tính mơ hồ. Null/trắng
 * thật của biến thể duy nhất giữ nguyên giá trị, []/false/
 * 0 thật và passthrough lạ không đổi, hạn chế
 * MustChangePassword vòng 69 giữ nguyên.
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

describe('vòng 70 S1 — biến thể danh tính không lách chốt cùng người', () => {
  it('cập nhật kèm UserId người khác bị từ chối, phiên hạn chế nguyên vẹn', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    try {
      expect(
        updateSessionOperator(id, {
          userCode: 'NV01',
          UserId: 'u2',
          userName: 'Người B',
        } as never),
      ).toBe(false);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect(stored.userName).toBe('Người A');
      expect('UserId' in stored).toBe(false);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
      expect(stored.roleIdList).toEqual([]);
    } finally {
      destroySession(id);
    }
  });

  it('xoay kèm UserCode người khác bị từ chối, id cũ còn sống', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(
        rotateSessionId(id, { userId: 'u1', UserCode: 'NV02' } as never),
      ).toBeNull();
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect('UserCode' in stored).toBe(false);
    } finally {
      destroySession(id);
    }
  });

  it('biến thể cùng người được gom về canonical khi cập nhật', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(
        updateSessionOperator(id, {
          UserId: 'u1',
          UserCode: 'NV01',
          userName: 'Người A2',
          roleIdList: [],
          isAdministrator: false,
          organizeId: null,
          truongSo: 0,
        } as never),
      ).toBe(true);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect(stored.userName).toBe('Người A2');
      expect('UserId' in stored).toBe(false);
      expect('UserCode' in stored).toBe(false);
      expect(stored.roleIdList).toEqual([]);
      expect(stored.isAdministrator).toBe(false);
      expect(stored.organizeId).toBeNull();
      expect(stored.truongSo).toBe(0);
    } finally {
      destroySession(id);
    }
  });

  it('mint chỉ có biến thể danh tính lưu canonical duy nhất, giữ hạn chế', () => {
    const { id } = createSession({
      UserId: 'u1',
      UserCode: 'NV01',
      userName: 'Người A',
      roleIdList: [],
      mustChangePassword: true,
    } as never);
    try {
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect('UserId' in stored).toBe(false);
      expect('UserCode' in stored).toBe(false);
      expect(stored.roleIdList).toEqual([]);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    } finally {
      destroySession(id);
    }
  });

  it('biến thể trắng không sống cạnh canonical được giữ lại khi cập nhật', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(
        updateSessionOperator(id, {
          userId: 'u1',
          UserCode: ' ',
          userName: 'Người A2',
        } as never),
      ).toBe(true);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userId).toBe('u1');
      expect(stored.userCode).toBe('NV01');
      expect('UserCode' in stored).toBe(false);
    } finally {
      destroySession(id);
    }
  });
});
