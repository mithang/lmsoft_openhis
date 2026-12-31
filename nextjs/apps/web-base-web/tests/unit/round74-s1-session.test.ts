import { describe, expect, it, vi } from 'vitest';
import { normalizeOperator, validateSsoToken } from '@/lib/sso-adopt';
import { operatorMustChangePassword } from '@/lib/must-change-password';

/**
 * Vòng 74 S1 web-base-web, nền f4aed0f63 — residual vòng 73:
 * normalizeOperator (src/lib/sso-adopt.ts) chưa map LoginTime
 * của OperatorModel Redis sang loginTime canonical.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất sso-adopt.ts + test này, không merge/push) → Review
 * (đọc sso-adopt vòng 28/56, session vòng 73, mẫu
 * web-base-hosp dot-2515 đã map LoginTime fail-closed) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy sso-adopt/must-change/vòng 73,
 * tsc) → Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 *
 * Khuyết thật: payload Redis có LoginTime (DateTime? trong
 * OperatorModel.cs, Newtonsoft serialize chuỗi ISO) bị bỏ
 * lặng — phiên adopt mất mốc đăng nhập mà đường đăng nhập
 * trực tiếp (baseapi BuildLoginStatusOpr) và biên store
 * session (vòng 68/73) đều giữ/chuẩn hóa; LoginTime sai kiểu
 * (số/object/mảng/bool) hoặc biến thể fold lệch nhau cũng
 * lọt lặng thay vì fail-closed như mọi trường đã map vòng
 * 56. Nay gom mọi biến thể fold của LoginTime/loginTime —
 * hoa-thường như vòng 56, mở rộng dấu phân cách/ký tự vô
 * hình/toàn chiều như chuẩn hóa khóa vòng 73 ở biên store
 * (login-time, login_time, login\u200bTime, ｌｏｇｉｎＴｉｍｅ)
 * — về canonical loginTime duy nhất: nhất quán thì giữ,
 * lệch nhau (kể cả null cạnh giá trị thật) hoặc sai kiểu thì
 * từ chối cả phiên. Null/thiếu thật thành loginTime null
 * như trường chuỗi khác; [] vai trò thật, false thật và cờ
 * MustChangePassword giữ nguyên, không bị map mới nuốt.
 */

const base = {
  UserId: 'u1',
  UserCode: 'NV01',
  UserName: 'Người A',
  RoleIdList: [] as string[],
  TopOrganizeId: 'org1',
};

function record(op: unknown): Record<string, unknown> {
  return op as Record<string, unknown>;
}

describe('vòng 74 S1 — sso-adopt map LoginTime về loginTime canonical', () => {
  it('LoginTime PascalCase và loginTime camelCase đều map về canonical', () => {
    const pascal = normalizeOperator({
      ...base,
      LoginTime: '2026-12-31T16:29:34',
    });
    expect(pascal).not.toBeNull();
    expect(record(pascal).loginTime).toBe('2026-12-31T16:29:34');
    expect(record(pascal).LoginTime).toBeUndefined();

    const camel = normalizeOperator({
      ...base,
      loginTime: '2026-12-31T16:29:34',
    });
    expect(record(camel).loginTime).toBe('2026-12-31T16:29:34');
  });

  it('biến thể fold hoa-thường/dấu phân cách/vô hình/toàn chiều nhất quán gom canonical', () => {
    const op = normalizeOperator({
      ...base,
      LOGINTIME: '2026-12-31T16:29:34',
      'login-time': '2026-12-31T16:29:34',
      'login\u200bTime': '2026-12-31T16:29:34',
      'ｌｏｇｉｎＴｉｍｅ': '2026-12-31T16:29:34',
    });
    expect(op).not.toBeNull();
    expect(record(op).loginTime).toBe('2026-12-31T16:29:34');
    expect(record(op).LOGINTIME).toBeUndefined();
    expect(record(op)['login-time']).toBeUndefined();
    expect(record(op)['login\u200bTime']).toBeUndefined();
    expect(record(op)['ｌｏｇｉｎＴｉｍｅ']).toBeUndefined();
  });

  it('biến thể lệch giá trị hoặc null cạnh giá trị thật bị từ chối', () => {
    expect(
      normalizeOperator({
        ...base,
        LoginTime: '2026-12-31T16:29:34',
        loginTime: '2026-12-31T17:29:34',
      }),
    ).toBeNull();
    expect(
      normalizeOperator({
        ...base,
        LoginTime: '2026-12-31T16:29:34',
        login_time: '2026-12-31T17:29:34',
      }),
    ).toBeNull();
    expect(
      normalizeOperator({
        ...base,
        LoginTime: '2026-12-31T16:29:34',
        'login.time': null,
      }),
    ).toBeNull();
  });

  it('LoginTime sai kiểu bị từ chối, không nuốt thành null', () => {
    for (const bad of [1767154412, 0, true, [], ['2026-12-31'], {}]) {
      expect(normalizeOperator({ ...base, LoginTime: bad })).toBeNull();
      expect(normalizeOperator({ ...base, 'login-time': bad })).toBeNull();
    }
  });

  it('null/thiếu thật giữ loginTime null, []/false thật và cờ MustChangePassword không mất', () => {
    const nulled = normalizeOperator({
      ...base,
      LoginTime: null,
      IsRoot: false,
      MustChangePassword: true,
    });
    expect(nulled).not.toBeNull();
    expect(record(nulled).loginTime).toBeNull();
    expect(nulled?.roleIdList).toEqual([]);
    expect(nulled?.isRoot).toBe(false);
    expect(operatorMustChangePassword(nulled)).toBe(true);

    const missing = normalizeOperator({
      ...base,
      mustchangepassword: false,
    });
    expect(missing).not.toBeNull();
    expect(record(missing).loginTime).toBeNull();
    expect(record(missing).mustChangePassword).toBe(false);
    expect(operatorMustChangePassword(missing)).toBe(false);
  });

  it('validateSsoToken giữ loginTime và cờ hạn chế, lệch LoginTime không gia hạn TTL', async () => {
    const raw = JSON.stringify({
      ...base,
      LoginTime: '2026-12-31T16:29:34',
      MustChangePassword: true,
    });
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      { get: vi.fn().mockResolvedValue(raw), expire },
    );
    expect(op).not.toBeNull();
    expect(record(op).loginTime).toBe('2026-12-31T16:29:34');
    expect(operatorMustChangePassword(op)).toBe(true);
    expect(expire).toHaveBeenCalledTimes(1);

    const badExpire = vi.fn().mockResolvedValue(1);
    const bad = await validateSsoToken(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      {
        get: vi
          .fn()
          .mockResolvedValue(
            JSON.stringify({ ...base, LoginTime: 1767154412 }),
          ),
        expire: badExpire,
      },
    );
    expect(bad).toBeNull();
    expect(badExpire).not.toHaveBeenCalled();
  });
});
