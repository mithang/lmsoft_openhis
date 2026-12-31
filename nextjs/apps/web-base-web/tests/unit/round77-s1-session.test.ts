import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ackMustChangeEnforced,
  operatorMustChangeFlag,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, getSession } from '@/lib/session';
import { clearSsoMustChangePassword, normalizeOperator } from '@/lib/sso-adopt';

/**
 * Vòng 77 S1 web-base-web, nền 30a2c33b1 — residual vòng
 * 73/75/76: fold khóa ở biên store session, đầu nhận/xóa cờ
 * SSO và lớp guard MustChangePassword mới gom NFKC/hoa-thường/
 * ký tự vô hình/dấu phân cách _- khoảng trắng ., chưa gấp ký
 * tự đồng dạng Cyrillic/Hy Lạp, dấu tổ hợp và chữ số/@/$ thay
 * chữ (leet) như chuẩn hóa đầy đủ vòng 74/76 S4 ở
 * envelope-strip/baseapi (foldSecretKey(normalizeScanKey)):
 * đầu đọc phía sau (foldedFieldValues baseapi cho
 * userid/roleidlist/isroot/isadministrator/
 * mustchangepassword) đã coi mustChangePassw0rd, user1d,
 * isR00t, tоken (о Cyrillic) là cùng trường, nhưng ba chốt
 * phiên chưa.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib session/sso-adopt/must-change-password + test
 * này + docs/round77-s1-session.md, không merge/push) →
 * Review (đọc fold vòng 73/75/76 và chuẩn hóa đầy đủ S4 vòng
 * 74/76) → Development (test đỏ trước, sửa tối thiểu) →
 * Testing (targeted vitest + hồi quy vòng 73/75/76, tsc nếu
 * RAM đủ) → Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 *
 * Khuyết thật: {mustChangePassword:false,
 * 'mustChаngePassword':true} (а Cyrillic) qua guard và biên
 * store như phiên không hạn chế (fail-open) dù đầu đọc S4
 * thấy cờ hạn chế; {userId:'u1', user1d:'u2'} danh tính mơ
 * hồ vào store nguyên khối; isR00t=true đứng một mình không
 * gom canonical nên đầu đọc canonical coi không quyền trong
 * khi đầu đọc S4 thấy quyền root; tоken non-null là bí mật
 * phiên SSO lưu nguyên trong store và getSession trả ra.
 * Nay cả ba fold dùng cùng chuẩn hóa đầy đủ S4: nhất quán
 * thì gom canonical, lệch nhau/sai kiểu/bí mật non-null thì
 * fail-closed; []/false/null/0 thật giữ nguyên, không khóa
 * oan.
 */

const operator = {
  userId: 'u1',
  userCode: 'NV01',
  userName: null,
  roleIdList: [] as string[],
  topOrganizeId: 'org1',
};

const FLAG_VARIANTS = [
  'mustCh\u0430ngePassword', // а Cyrillic
  'mustChangePassw\u03bfrd', // ο Hy Lạp
  'mustChangePassw0rd', // leet 0 -> o
  'mustCh@ngePassword', // @ -> a
  'mustChangeP\u00e1ssword', // á dấu tổ hợp -> a
  'mustChange/password', // dấu phân cách còn lại
];

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

describe('vòng 77 S1 — fold phiên gấp đồng dạng/leet/dấu tổ hợp như S4', () => {
  it('guard: biến thể đồng dạng/leet true là cờ bật, canonical false không gỡ được', () => {
    for (const variant of FLAG_VARIANTS) {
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
    // Biến thể false/null/0 thật không khóa oan.
    expect(
      operatorMustChangeFlag({
        ...operator,
        'mustChangePassw0rd': false,
      } as never),
    ).toBe(false);
    expect(
      operatorMustChangeFlag({
        ...operator,
        'mustCh\u0430ngePassword': null,
      } as never),
    ).toBeUndefined();
    expect(operatorMustChangePassword(operator as never)).toBe(false);
  });

  it('biên store: cờ biến thể gom canonical true duy nhất, phiên hạn chế thật', () => {
    for (const variant of FLAG_VARIANTS) {
      const { id } = createSession({
        ...operator,
        mustChangePassword: false,
        [variant]: true,
      } as never);
      const stored = getSession(id) as Record<string, unknown>;
      expect(stored.mustChangePassword, variant).toBe(true);
      expect(variant in stored, variant).toBe(false);
      expect(operatorMustChangePassword(stored as never)).toBe(true);
    }
  });

  it('biên store: danh tính/quyền/bí mật biến thể lệch hoặc non-null bị từ chối', () => {
    // Danh tính người khác qua biến thể leet/đồng dạng.
    expect(() =>
      createSession({ ...operator, user1d: 'u2' } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, 'userC\u03bfde': 'NV02' } as never),
    ).toThrow();
    // Cờ quyền lệch canonical.
    expect(() =>
      createSession({
        ...operator,
        isRoot: false,
        isR00t: true,
      } as never),
    ).toThrow();
    // Bí mật phiên SSO qua biến thể đồng dạng/leet không vào store.
    expect(() =>
      createSession({ ...operator, 't\u043eken': 'bi-mat' } as never),
    ).toThrow();
    expect(() =>
      createSession({ ...operator, 'access_t0ken': 'bi-mat' } as never),
    ).toThrow();
  });

  it('biên store: biến thể đứng một mình gom canonical, []/false/null thật giữ', () => {
    const { id } = createSession({
      user1d: 'u1',
      userCode: 'NV01',
      userName: null,
      role1dList: [],
      isR00t: false,
      't\u043eken': null,
      topOrganizeId: 'org1',
    } as never);
    const stored = getSession(id) as Record<string, unknown>;
    expect(stored.userId).toBe('u1');
    expect('user1d' in stored).toBe(false);
    expect(stored.roleIdList).toEqual([]);
    expect(stored.isRoot).toBe(false);
    expect(stored.userName).toBeNull();
    expect(stored.token).toBeNull();
    expect('t\u043eken' in stored).toBe(false);
  });

  it('sso-adopt: cờ/danh tính/quyền biến thể lệch bị từ chối, đứng một mình gom canonical', () => {
    const base = {
      UserId: 'u1',
      UserCode: 'NV01',
      RoleIdList: [] as string[],
      TopOrganizeId: 'org1',
    };
    expect(
      normalizeOperator({
        ...base,
        MustChangePassword: false,
        'mustChangePassw0rd': true,
      }),
    ).toBeNull();
    expect(normalizeOperator({ ...base, user1d: 'u2' })).toBeNull();
    expect(
      normalizeOperator({ ...base, IsRoot: false, isR00t: true }),
    ).toBeNull();

    const variantOnly = normalizeOperator({
      user1d: 'u1',
      UserCode: 'NV01',
      role1dList: [],
      TopOrganizeId: 'org1',
      isR00t: false,
      mustChangePassw0rd: true,
    });
    expect(variantOnly).not.toBeNull();
    expect(variantOnly?.userId).toBe('u1');
    expect(variantOnly?.roleIdList).toEqual([]);
    expect(variantOnly?.isRoot).toBe(false);
    expect(operatorMustChangePassword(variantOnly)).toBe(true);
  });

  it('xóa cờ: withMustChangePassword và clearSso xóa hết biến thể đồng dạng/leet', async () => {
    const cleared = withMustChangePassword(
      {
        ...operator,
        mustChangePassword: true,
        'mustChangePassw0rd': true,
        'mustCh\u0430ngePassword': true,
      } as never,
      false,
    ) as Record<string, unknown>;
    expect(cleared.mustChangePassword).toBe(false);
    expect('mustChangePassw0rd' in cleared).toBe(false);
    expect('mustCh\u0430ngePassword' in cleared).toBe(false);
    expect(operatorMustChangePassword(cleared as never)).toBe(false);

    const raw = JSON.stringify({
      UserId: 'u1',
      UserCode: 'NV01',
      MustChangePassword: true,
      'mustChangePassw0rd': true,
    });
    const evalFn = vi.fn().mockResolvedValue(1);
    const ok = await clearSsoMustChangePassword(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      { get: vi.fn().mockResolvedValue(raw), eval: evalFn },
      { userId: 'u1', userCode: 'NV01' },
    );
    expect(ok).toBe(true);
    const written = JSON.parse(String(evalFn.mock.calls[0][4])) as Record<
      string,
      unknown
    >;
    expect(written.MustChangePassword).toBe(false);
    expect(written.mustChangePassw0rd).toBeUndefined();

    // Danh tính mơ hồ qua biến thể leet: không xóa cờ người khác.
    const ambiguousEval = vi.fn().mockResolvedValue(1);
    const ambiguous = await clearSsoMustChangePassword(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      {
        get: vi.fn().mockResolvedValue(
          JSON.stringify({
            UserId: 'u1',
            UserCode: 'NV01',
            user1d: 'u2',
            MustChangePassword: true,
          }),
        ),
        eval: ambiguousEval,
      },
      { userId: 'u1', userCode: 'NV01' },
    );
    expect(ambiguous).toBe(false);
    expect(ambiguousEval).not.toHaveBeenCalled();
  });

  it('ack mustChangeEnforced nhận biến thể leet/đồng dạng, 0/null/[] thật giữ false', () => {
    expect(ackMustChangeEnforced({ result: { mustChangeEnf0rced: true } })).toBe(
      true,
    );
    expect(
      ackMustChangeEnforced({ 'r\u0435sult': { mustChangeEnforced: true } }),
    ).toBe(true);
    expect(
      ackMustChangeEnforced({ result: { mustChangeEnf0rced: 0 } }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({ result: { mustChangeEnf0rced: null } }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: [] })).toBe(false);
    expect(ackMustChangeEnforced(null)).toBe(false);
  });
});
