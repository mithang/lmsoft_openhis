import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearMustChangeSession,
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
 * Vòng 69 S1 web-base-web, nền b069a0668 — rà soát session
 * (chỉ sửa src/lib/session.ts + test này + docs/round69-s1.md,
 * không merge/push, không đăng nhập thật, không ghi DB).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi tệp
 * phiên được phép) → Review (đọc session/must-change-password/
 * csrf/cookies và test S1 vòng 65/67/68 để không trùng: vòng
 * 65 gom biến thể cờ ở lớp guard, vòng 67/68 chốt bản sao
 * operator mơ hồ/sai kiểu tại biên store) → Development
 * (test đỏ trước, sửa tối thiểu fail-closed) → Testing
 * (targeted vitest + hồi quy vòng 65/67/68, tsc) → Review
 * (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ
 * commit branch slice, parent tích hợp).
 *
 * Khuyết thật còn sót: preserveKnownIdentity (vòng 62) giữ
 * trường danh tính đã biết khi operator mới chỉ trình một
 * trường, nhưng cờ hạn chế MustChangePassword không được
 * giữ tương tự. Phiên đang hạn chế (mật khẩu tạm) mà
 * updateSessionOperator/rotateSessionId nhận operator cùng
 * người nhưng THIẾU cờ (snapshot enrich/menu không mang cờ,
 * đúng dạng operator thiếu cờ mà vòng 28 phải enrich
 * authoritative vì absent không phải bằng chứng không ép)
 * hoặc cờ rác/null thì hạn chế bị xóa tại chỗ như thể đã tự
 * đổi mật khẩu — fail-open, dù updateSessionOperator được
 * giữ cho cập nhật operator KHÔNG kèm sự kiện bảo mật và
 * đường xóa hạn chế hợp lệ duy nhất là tự đổi mật khẩu
 * (clearMustChangeSession ghi cờ false tường minh rồi xoay
 * id) hoặc cờ false authoritative tường minh.
 *
 * Nay cập nhật/xoay giữ hạn chế đang sống khi operator mới
 * không trình cờ boolean tường minh nào (thiếu/null/rác):
 * ghi canonical true, xóa biến thể rác để bản lưu không mơ
 * hồ. Cờ false tường minh mọi biến thể vẫn xóa hạn chế
 * (tự đổi mật khẩu/enrich authoritative), cờ true tường
 * minh vẫn hạn chế, phiên thường cập nhật thiếu cờ vẫn
 * thường, []/false/null thật của trường khác giữ nguyên.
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

describe('vòng 69 S1 — cập nhật/xoay thiếu cờ không xóa hạn chế đổi mật khẩu', () => {
  it('updateSessionOperator thiếu cờ giữ phiên hạn chế', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    try {
      expect(operatorMustChangePassword(getSession(id))).toBe(true);
      expect(
        updateSessionOperator(id, { ...operator, userName: 'Người A2' } as never),
      ).toBe(true);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.userName).toBe('Người A2');
      expect(stored.mustChangePassword).toBe(true);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
      expect(stored.roleIdList).toEqual([]);
    } finally {
      destroySession(id);
    }
  });

  it('cờ null/rác ở operator mới không xóa hạn chế đang sống', () => {
    for (const flag of [null, 'true', 1, 0, {}]) {
      const { id } = createSession({
        ...operator,
        MustChangePassword: true,
      } as never);
      try {
        expect(
          updateSessionOperator(
            id,
            { ...operator, mustChangePassword: flag } as never,
          ),
          JSON.stringify(flag),
        ).toBe(true);
        const stored = getSession(id) as Record<string, unknown>;
        expect(stored.mustChangePassword).toBe(true);
        expect('MustChangePassword' in stored).toBe(false);
        expect(operatorMustChangePassword(stored as never)).toBe(true);
      } finally {
        destroySession(id);
      }
    }
  });

  it('rotateSessionId thiếu cờ giữ hạn chế, id cũ chết', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    const rotated = rotateSessionId(id, { ...operator } as never);
    try {
      expect(rotated).not.toBeNull();
      expect(getSession(id)).toBeNull();
      const stored = getSession(rotated?.id) as Record<string, unknown>;
      expect(stored.mustChangePassword).toBe(true);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    } finally {
      destroySession(id);
      if (rotated) destroySession(rotated.id);
    }
  });

  it('cờ false tường minh vẫn xóa hạn chế (tự đổi mật khẩu/enrich authoritative)', async () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    try {
      expect(
        updateSessionOperator(
          id,
          { ...operator, mustChangePassword: false } as never,
        ),
      ).toBe(true);
      expect(operatorMustChangePassword(getSession(id))).toBe(false);
    } finally {
      destroySession(id);
    }

    const restricted = createSession({
      ...operator,
      mustChangePassword: true,
    } as never);
    const req = {
      cookies: {
        get: (name: string) =>
          name === 'ohis_next_session_base_web'
            ? { value: restricted.id }
            : undefined,
      },
    };
    const rotated = await clearMustChangeSession(
      req,
      getSession(restricted.id) as never,
    );
    try {
      expect(rotated).not.toBeNull();
      const renewed = getSession(rotated?.id) as Record<string, unknown>;
      expect(renewed.mustChangePassword).toBe(false);
      expect(operatorMustChangePassword(renewed as never)).toBe(false);
    } finally {
      destroySession(restricted.id);
      if (rotated) destroySession(rotated.id);
    }
  });

  it('phiên thường thiếu cờ vẫn thường, cờ true tường minh vẫn hạn chế', () => {
    const { id } = createSession({ ...operator } as never);
    try {
      expect(updateSessionOperator(id, { ...operator } as never)).toBe(true);
      expect(operatorMustChangePassword(getSession(id))).toBe(false);
      expect(
        updateSessionOperator(
          id,
          { ...operator, MustChangePassword: true } as never,
        ),
      ).toBe(true);
      expect(operatorMustChangePassword(getSession(id))).toBe(true);
    } finally {
      destroySession(id);
    }
  });
});
