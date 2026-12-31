import { describe, expect, it, vi } from 'vitest';
import {
  clearSsoMustChangePassword,
  normalizeOperator,
  validateSsoToken,
} from '@/lib/sso-adopt';
import { operatorMustChangePassword } from '@/lib/must-change-password';

/**
 * Vòng 75 S1 web-base-web, nền 08737e568 — residual vòng 74:
 * normalizeOperator (src/lib/sso-adopt.ts) mới gom biến thể
 * fold mở rộng (dấu phân cách/ký tự vô hình/toàn chiều) cho
 * LoginTime, mọi trường đã map còn lại và cờ
 * MustChangePassword vẫn chỉ fold hoa-thường.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất sso-adopt.ts + test này, không merge/push) → Review
 * (đọc sso-adopt vòng 56/74, biên store session vòng 73 đã
 * chuẩn hóa khóa mở rộng cho mọi trường đã biết) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy sso-adopt/vòng 73/74, tsc) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 *
 * Khuyết thật: payload Redis {MustChangePassword:false,
 * 'must-change-password':true} bị nuốt lặng biến thể —
 * candidate dựng tường minh chỉ đọc khóa fold hoa-thường
 * nên cờ hạn chế thành false, phiên adopt không hạn chế
 * (fail-open, đúng dạng biên store vòng 73 đã chặn ở đầu
 * lưu nhưng đầu nhận SSO chưa chặn); {UserId:'u1',
 * 'user-id':'u2'} danh tính mơ hồ vẫn được nhận một phía,
 * {IsRoot:false,'is-root':true} và biến thể cơ sở/danh
 * sách vai trò lệch nhau cũng lọt, biến thể đứng một mình
 * ('user-id'/'must_change_password') bị coi trắng. Đường
 * xóa cờ Redis (clearSsoMustChangePassword) cũng chỉ fold
 * hoa-thường: biến thể true sống sót cạnh canonical false
 * vừa ghi, và 'user-id' của người khác cạnh UserId khớp
 * không làm chốt danh tính vòng 50 từ chối. Nay mọi khóa
 * trường đã map/cờ/danh tính ở sso-adopt so qua cùng
 * chuẩn hóa mở rộng vòng 73/74: nhất quán thì gom
 * canonical, lệch nhau/sai kiểu thì từ chối; []/0/null/
 * false thật và bí mật token/access_token null giữ nguyên.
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

describe('vòng 75 S1 — sso-adopt gom biến thể fold mở rộng cho mọi trường', () => {
  it('cờ MustChangePassword biến thể lệch canonical bị từ chối, không fail-open', () => {
    expect(
      normalizeOperator({
        ...base,
        MustChangePassword: false,
        'must-change-password': true,
      }),
    ).toBeNull();
    expect(
      normalizeOperator({
        ...base,
        mustChangePassword: false,
        'must\u200bChangePassword': true,
      }),
    ).toBeNull();
    expect(
      normalizeOperator({
        ...base,
        MustChangePassword: true,
        'ｍｕｓｔＣｈａｎｇｅＰａｓｓｗｏｒｄ': false,
      }),
    ).toBeNull();
  });

  it('cờ biến thể đứng một mình hoặc nhất quán gom canonical', () => {
    const variantOnly = normalizeOperator({
      ...base,
      must_change_password: true,
    });
    expect(variantOnly).not.toBeNull();
    expect(record(variantOnly).mustChangePassword).toBe(true);
    expect(operatorMustChangePassword(variantOnly)).toBe(true);
    expect(record(variantOnly).must_change_password).toBeUndefined();

    const consistent = normalizeOperator({
      ...base,
      MustChangePassword: false,
      'must-change-password': false,
      IsRoot: false,
      'is-root': false,
    });
    expect(consistent).not.toBeNull();
    expect(record(consistent).mustChangePassword).toBe(false);
    expect(consistent?.isRoot).toBe(false);
    expect(consistent?.roleIdList).toEqual([]);
  });

  it('danh tính/cơ sở/quyền/danh sách biến thể lệch nhau bị từ chối', () => {
    expect(normalizeOperator({ ...base, 'user-id': 'u2' })).toBeNull();
    expect(normalizeOperator({ ...base, 'user.code': 'NV02' })).toBeNull();
    expect(
      normalizeOperator({ ...base, IsRoot: false, 'is-root': true }),
    ).toBeNull();
    expect(
      normalizeOperator({ ...base, 'top.organize.id': 'org2' }),
    ).toBeNull();
    expect(
      normalizeOperator({ ...base, 'role-id-list': ['r1'] }),
    ).toBeNull();
    expect(normalizeOperator({ ...base, 'user-id': null })).toBeNull();
  });

  it('biến thể danh tính đứng một mình map canonical, sai kiểu bị từ chối', () => {
    const op = normalizeOperator({
      'user-id': 'u1',
      'ｕｓｅｒＣｏｄｅ': 'NV01',
      'role_id_list': [],
      'top-organize-id': 'org1',
      LoginTime: null,
    });
    expect(op).not.toBeNull();
    expect(op?.userId).toBe('u1');
    expect(op?.userCode).toBe('NV01');
    expect(op?.roleIdList).toEqual([]);
    expect(op?.topOrganizeId).toBe('org1');
    expect(record(op).loginTime).toBeNull();

    expect(normalizeOperator({ ...base, 'is-root': 'true' })).toBeNull();
    expect(
      normalizeOperator({ 'user-id': 123, UserCode: 'NV01' }),
    ).toBeNull();
    expect(
      normalizeOperator({ ...base, 'must-change-password': 1 }),
    ).toBeNull();
  });

  it('bí mật biến thể không vào operator, token/access_token vẫn null', () => {
    const op = normalizeOperator({
      ...base,
      'access-token': 'bi-mat-phien',
      Token: 'bi-mat-khac',
    });
    expect(op).not.toBeNull();
    expect(record(op).token).toBeNull();
    expect(record(op).access_token).toBeNull();
    expect(record(op)['access-token']).toBeUndefined();
    expect(JSON.stringify(op)).not.toContain('bi-mat');
  });

  it('validateSsoToken từ chối cờ biến thể lệch, không gia hạn TTL', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      {
        get: vi.fn().mockResolvedValue(
          JSON.stringify({
            ...base,
            MustChangePassword: false,
            'must-change-password': true,
          }),
        ),
        expire,
      },
    );
    expect(op).toBeNull();
    expect(expire).not.toHaveBeenCalled();
  });

  it('clearSsoMustChangePassword xóa hết biến thể cờ, danh tính mơ hồ không xóa', async () => {
    const raw = JSON.stringify({
      ...base,
      MustChangePassword: true,
      'must-change-password': true,
    });
    const evalFn = vi.fn().mockResolvedValue(1);
    const cleared = await clearSsoMustChangePassword(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      { get: vi.fn().mockResolvedValue(raw), eval: evalFn },
      { userId: 'u1', userCode: 'NV01' },
    );
    expect(cleared).toBe(true);
    expect(evalFn).toHaveBeenCalledTimes(1);
    const written = JSON.parse(String(evalFn.mock.calls[0][4])) as Record<
      string,
      unknown
    >;
    expect(written.MustChangePassword).toBe(false);
    expect(written['must-change-password']).toBeUndefined();

    const ambiguousEval = vi.fn().mockResolvedValue(1);
    const ambiguous = await clearSsoMustChangePassword(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      {
        get: vi.fn().mockResolvedValue(
          JSON.stringify({
            ...base,
            'user-id': 'u2',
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
});
