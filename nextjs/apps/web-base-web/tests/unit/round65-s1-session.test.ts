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
 * Vòng 65 S1 web-base-web, nền V2.2 284ec8c28 — rà soát
 * session/auth trong src/lib (chỉ sửa file phiên, tránh
 * baseapi.ts/catalog.ts của S4, không merge/push).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi
 * src/lib/must-change-password.ts + test này) → Review (đọc
 * session/csrf/cookies/must-change/sso-adopt/safe-next/
 * identity-sig/user-token/env và test S1 vòng 55–64 để không
 * trùng: vòng 55 gom biến thể ở enrich, vòng 56 ở
 * normalizeOperator, vòng 64 ở enrich menu) → Development
 * (test đỏ trước, sửa tối thiểu fail-closed) → Testing
 * (targeted vitest + hồi quy must-change, tsc, không build,
 * không đăng nhập thật, không gọi upstream thật) → Review
 * (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ
 * commit branch slice).
 *
 * Khuyết thật còn sót: lớp guard cờ MustChangePassword chỉ
 * đọc đúng khóa camelCase `mustChangePassword`, trong khi
 * operator lưu vào phiên là bản sao passthrough giữ nguyên
 * mọi khóa lạ (copyOperator ở lib/session.ts) và phía .NET
 * bind JSON không phân biệt hoa-thường (chốt vòng 55/56/64).
 * Operator mang biến thể `MustChangePassword: true` cạnh
 * `mustChangePassword: false` (hoặc chỉ biến thể viết hoa
 * toàn bộ) qua được requireOperator/mustChangeForbidden/
 * dispatch /api/base như phiên không hạn chế, dù cùng
 * payload đó ở enrich/Redis/menu đều bị coi là cờ bật hoặc
 * mơ hồ. Ngược lại withMustChangePassword chỉ ghi đè khóa
 * camelCase nên biến thể cũ sống sót: xóa cờ sau tự đổi mật
 * khẩu vẫn còn `MustChangePassword: true` stale trong phiên
 * đã xoay id, bật cờ vẫn còn biến thể false cạnh đó cho
 * đầu đọc fold phía sau hiểu lệch. Ack mustChangeEnforced
 * cũng chỉ đọc camelCase nên ack PascalCase của HOSP.API
 * bị báo thành chưa ép. Nay gom mọi khóa fold trùng ở lớp
 * guard: một biến thể boolean true là cờ bật (fail-closed),
 * ghi cờ thì xóa hết biến thể chỉ còn khóa canonical, ack
 * nhận mọi biến thể true tường minh; false/0/null/[] thật
 * và cờ rác/thiếu giữ nguyên hành vi cũ.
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

describe('vòng 65 S1 — guard MustChangePassword gom biến thể hoa-thường', () => {
  it('biến thể PascalCase/viết hoa toàn bộ true là cờ bật, camel false không gỡ được', () => {
    expect(
      operatorMustChangePassword({
        ...operator,
        MustChangePassword: true,
      } as never),
    ).toBe(true);
    expect(
      operatorMustChangePassword({
        ...operator,
        mustChangePassword: false,
        MUSTCHANGEPASSWORD: true,
      } as never),
    ).toBe(true);
    expect(
      operatorMustChangeFlag({
        ...operator,
        mustChangePassword: false,
        MustChangePassword: true,
      } as never),
    ).toBe(true);
  });

  it('phiên lưu operator biến thể true bị chặn 403, không lọt như phiên thường', () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: false,
      MustChangePassword: true,
    } as never);
    const stored = getSession(id);
    expect(operatorMustChangePassword(stored)).toBe(true);
    const req = { cookies: { get: () => ({ value: id }) } };
    const res = mustChangeForbidden(req, stored);
    expect(res?.status).toBe(403);
  });

  it('ghi cờ xóa hết biến thể cũ, chỉ còn khóa canonical, không sửa bản gốc', () => {
    const restricted = {
      ...operator,
      mustChangePassword: true,
      MustChangePassword: true,
      MUSTCHANGEPASSWORD: false,
    } as never;
    const cleared = withMustChangePassword(restricted, false) as Record<
      string,
      unknown
    >;
    expect(cleared.mustChangePassword).toBe(false);
    expect('MustChangePassword' in cleared).toBe(false);
    expect('MUSTCHANGEPASSWORD' in cleared).toBe(false);
    expect(operatorMustChangePassword(cleared as never)).toBe(false);
    expect(
      (restricted as Record<string, unknown>).MustChangePassword,
    ).toBe(true);

    const raised = withMustChangePassword(
      { ...operator, MustChangePassword: false } as never,
      true,
    ) as Record<string, unknown>;
    expect(raised.mustChangePassword).toBe(true);
    expect('MustChangePassword' in raised).toBe(false);
    // [] thật và null thật của trường khác giữ nguyên.
    expect(raised.roleIdList).toEqual([]);
    expect(raised.userName).toBeNull();
  });

  it('tự đổi mật khẩu xoay phiên không còn biến thể true stale', async () => {
    const { id } = createSession({
      ...operator,
      mustChangePassword: true,
      MustChangePassword: true,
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
    expect('MustChangePassword' in renewed).toBe(false);
  });

  it('ack mustChangeEnforced nhận biến thể true tường minh, false/0 thật giữ false', () => {
    expect(ackMustChangeEnforced({ MustChangeEnforced: true })).toBe(true);
    expect(
      ackMustChangeEnforced({ result: { MUSTCHANGEENFORCED: true } }),
    ).toBe(true);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: false, MustChangeEnforced: false },
      }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: { mustChangeEnforced: 0 } })).toBe(
      false,
    );
    expect(ackMustChangeEnforced(null)).toBe(false);
  });

  it('khóa hành vi đúng: cờ thiếu/rác không khóa oan, false mọi biến thể là false', () => {
    expect(operatorMustChangePassword(operator as never)).toBe(false);
    expect(operatorMustChangeFlag(operator as never)).toBeUndefined();
    expect(
      operatorMustChangePassword({
        ...operator,
        MustChangePassword: 'true',
      } as never),
    ).toBe(false);
    expect(
      operatorMustChangeFlag({
        ...operator,
        MustChangePassword: 'true',
      } as never),
    ).toBeUndefined();
    expect(
      operatorMustChangeFlag({
        ...operator,
        mustChangePassword: false,
        MustChangePassword: false,
      } as never),
    ).toBe(false);
    expect(operatorMustChangePassword(null)).toBe(false);
    expect(operatorMustChangeFlag(undefined)).toBeUndefined();
  });
});
