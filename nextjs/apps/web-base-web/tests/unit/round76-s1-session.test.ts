import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ackMustChangeEnforced,
  clearMustChangeSession,
  mustChangeForbidden,
  operatorMustChangeFlag,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, getSession } from '@/lib/session';

/**
 * Vòng 76 S1 web-base-web, nền 7d97421b2 — residual vòng 75:
 * sso-adopt đã gom biến thể fold mở rộng (dấu phân cách/ký tự
 * vô hình/toàn chiều/NFKC) cho mọi trường đã map và cờ
 * MustChangePassword ở đầu nhận/xóa cờ SSO, nhưng lớp guard
 * src/lib/must-change-password.ts vẫn chỉ fold hoa-thường
 * thuần (vòng 65).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất must-change-password.ts + test này, không merge/push)
 * → Review (đọc foldOperatorKey vòng 73 ở biên store session
 * và vòng 75 ở sso-adopt, guard vòng 65) → Development (test
 * đỏ trước, sửa tối thiểu) → Testing (targeted vitest + hồi
 * quy vòng 65/75, tsc nếu RAM đủ) → Review (đọc lại diff,
 * tiếng Việt đầy đủ dấu) → Publishing (chỉ commit branch
 * slice, parent tích hợp).
 *
 * Khuyết thật: operator mang biến thể mở rộng
 * {'must-change-password': true} đứng một mình, hoặc cạnh
 * canonical false, trước đây qua được operatorMustChange
 * Password/mustChangeForbidden như phiên không hạn chế
 * (fail-open) dù cùng payload ở sso-adopt vòng 75/biên store
 * vòng 73 đều bị coi là cờ hạn chế/mơ hồ. Ngược lại
 * withMustChangePassword chỉ xóa biến thể hoa-thường nên
 * biến thể mở rộng true sống sót sau tự đổi mật khẩu, phiên
 * đã xoay id vẫn hạn chế oan (hoặc biến thể false cạnh
 * canonical true cho đầu đọc phía sau hiểu lệch). Ack
 * mustChangeEnforced/result cũng chỉ fold hoa-thường nên
 * ack biến thể mở rộng bị báo thành chưa ép dù DB đã ép.
 * Nay mọi khóa ở file này so qua cùng chuẩn hóa mở rộng
 * vòng 73/75: một biến thể boolean true là cờ bật
 * (lệch giá trị fail-closed), ghi cờ xóa hết biến thể chỉ
 * còn khóa canonical; []/false/null thật và cờ rác/thiếu
 * giữ nguyên hành vi cũ, không khóa oan.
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

describe('vòng 76 S1 — guard MustChangePassword gom biến thể fold mở rộng', () => {
  it('biến thể dấu phân cách/vô hình/toàn chiều true là cờ bật, canonical false không gỡ được', () => {
    for (const variant of [
      'must-change-password',
      'must_change_password',
      'must.change.password',
      'must change password',
      'must\u200bChangePassword',
      'mustChangePassword\ufe0f',
      'ｍｕｓｔＣｈａｎｇｅＰａｓｓｗｏｒｄ',
      ' Must-Change_Password ',
    ]) {
      expect(
        operatorMustChangePassword({
          ...operator,
          mustChangePassword: false,
          [variant]: true,
        } as never),
        variant,
      ).toBe(true);
      expect(
        operatorMustChangeFlag({
          ...operator,
          mustChangePassword: false,
          [variant]: true,
        } as never),
        variant,
      ).toBe(true);
    }
    // Biến thể đứng một mình cũng là cờ bật, không coi trắng.
    expect(
      operatorMustChangePassword({
        ...operator,
        'must-change-password': true,
      } as never),
    ).toBe(true);
    expect(
      operatorMustChangeFlag({
        ...operator,
        'must_change_password': false,
      } as never),
    ).toBe(false);
  });

  it('phiên lưu operator biến thể mở rộng true bị chặn 403, không lọt như phiên thường', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: false,
      'must-change-password': true,
    } as never);
    const stored = getSession(id);
    expect(operatorMustChangePassword(stored)).toBe(true);
    const req = { cookies: { get: () => ({ value: id }) } };
    const res = mustChangeForbidden(req, stored);
    expect(res?.status).toBe(403);
  });

  it('ghi cờ xóa hết biến thể mở rộng cũ, chỉ còn khóa canonical, không sửa bản gốc', () => {
    const restricted = {
      ...operator,
      mustChangePassword: true,
      'must-change-password': true,
      'ｍｕｓｔＣｈａｎｇｅＰａｓｓｗｏｒｄ': false,
      'must\u200bChangePassword': true,
    } as never;
    const cleared = withMustChangePassword(restricted, false) as Record<
      string,
      unknown
    >;
    expect(cleared.mustChangePassword).toBe(false);
    expect('must-change-password' in cleared).toBe(false);
    expect('ｍｕｓｔＣｈａｎｇｅＰａｓｓｗｏｒｄ' in cleared).toBe(false);
    expect('must\u200bChangePassword' in cleared).toBe(false);
    expect(operatorMustChangePassword(cleared as never)).toBe(false);
    expect(
      (restricted as Record<string, unknown>)['must-change-password'],
    ).toBe(true);

    const raised = withMustChangePassword(
      { ...operator, 'must-change-password': false } as never,
      true,
    ) as Record<string, unknown>;
    expect(raised.mustChangePassword).toBe(true);
    expect('must-change-password' in raised).toBe(false);
    // [] thật và null thật của trường khác giữ nguyên.
    expect(raised.roleIdList).toEqual([]);
    expect(raised.userName).toBeNull();
  });

  it('tự đổi mật khẩu xoay phiên không còn biến thể mở rộng true stale', async () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
      'must-change-password': true,
    } as never);
    const stored = getSession(id);
    expect(stored).not.toBeNull();
    const req = {
      cookies: {
        get: (name: string) =>
          name === 'ohis_next_session_base_web' ? { value: id } : undefined,
      },
    };
    const rotated = await clearMustChangeSession(req, stored as never);
    expect(rotated).not.toBeNull();
    const renewed = getSession(rotated?.id) as Record<string, unknown>;
    expect(operatorMustChangePassword(renewed as never)).toBe(false);
    expect(renewed.mustChangePassword).toBe(false);
    expect('must-change-password' in renewed).toBe(false);
  });

  it('ack mustChangeEnforced/result nhận biến thể mở rộng true, false/0/null thật giữ false', () => {
    expect(ackMustChangeEnforced({ 'must-change-enforced': true })).toBe(true);
    expect(
      ackMustChangeEnforced({ result: { 'must_change_enforced': true } }),
    ).toBe(true);
    expect(
      ackMustChangeEnforced({
        'ｒｅｓｕｌｔ': { 'must\u200bChangeEnforced': true },
      }),
    ).toBe(true);
    // Vòng 82 S1 sửa hành vi stale này: ack lệch giá trị là
    // payload mơ hồ, không còn báo đã ép theo một biến thể
    // true (cực tính ack ngược cờ hạn chế, xem round82).
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: false, 'must-change-enforced': true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: false, 'must-change-enforced': false },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({ result: { 'must-change-enforced': 0 } }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({ result: { 'must-change-enforced': null } }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: [] })).toBe(false);
    expect(ackMustChangeEnforced(null)).toBe(false);
  });

  it('khóa hành vi đúng: cờ thiếu/rác không khóa oan, false/null mọi biến thể giữ nguyên', () => {
    expect(operatorMustChangePassword(operator as never)).toBe(false);
    expect(operatorMustChangeFlag(operator as never)).toBeUndefined();
    expect(
      operatorMustChangePassword({
        ...operator,
        'must-change-password': 'true',
      } as never),
    ).toBe(false);
    expect(
      operatorMustChangeFlag({
        ...operator,
        'must-change-password': 'true',
      } as never),
    ).toBeUndefined();
    expect(
      operatorMustChangeFlag({
        ...operator,
        mustChangePassword: false,
        'must-change-password': false,
      } as never),
    ).toBe(false);
    expect(
      operatorMustChangeFlag({
        ...operator,
        'must-change-password': null,
      } as never),
    ).toBeUndefined();
    expect(operatorMustChangePassword(null)).toBe(false);
    expect(operatorMustChangeFlag(undefined)).toBeUndefined();
  });
});
