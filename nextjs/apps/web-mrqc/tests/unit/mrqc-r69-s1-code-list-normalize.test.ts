import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 69 S1 (residual vòng 68): vòng 68 chuẩn hóa roleIdList
 * ở hai consumer (menu/sso-admin), nhưng cả ba danh sách mã
 * danh tính (roleIdList/roleCodeList/yfbmCodeList) vẫn vào
 * phiên BFF dạng thô ở hai cửa nạp operator:
 * - normalizeOperator (adopt SSO): asStrArr chỉ lọc kiểu chuỗi
 *   nên mã trắng/vô hình/bẩn giữa chuỗi, mã kẹp đệm, trùng lặp
 *   nằm nguyên trong snapshot phiên;
 * - switchOrgOperator: operator SwithOrg trả về được spread
 *   nguyên vào phiên (chỉ organizeId/topOrganizeId chuẩn hóa).
 * roleCodeList/yfbmCodeList chưa có consumer trong portal nên
 * lỗi nằm im trong snapshot — consumer đầu tiên đọc chúng sẽ
 * tin mã trắng/lookalike như mã vai trò/khoa dược thật, đúng
 * họ lỗi vòng 68 đã đóng cho roleIdList ở phía đọc. Nay chuẩn
 * hóa ngay tại cửa nạp bằng cùng luật normalizedIdentityText
 * từng mã (trắng/bẩn giữa chuỗi bị loại, không strip giữa
 * chuỗi để gộp lookalike, khử trùng giữ thứ tự); null/thiếu
 * giữ nguyên để không đổi semantics vắng mặt, mảng toàn bẩn
 * thành [] fail-closed. Mock toàn bộ AuthCenter/BaseAPI,
 * token giả ghép mảnh.
 */
const state = vi.hoisted(() => ({
  switchResult: null as unknown,
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    constructor(message: string, opts: { code: number | string }) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      constructor(private opts: { baseUrl: string }) {}
      async post(
        path: string,
        _body: unknown,
        schema?: { parse: (v: unknown) => unknown },
      ): Promise<unknown> {
        if (path.startsWith('/api/Auth/')) {
          const payload = Buffer.from(
            JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
          ).toString('base64url');
          // Token giả ghép mảnh ngắn — không phải credential thật.
          const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
          return { Token: token };
        }
        const copy =
          state.switchResult === undefined
            ? state.switchResult
            : JSON.parse(JSON.stringify(state.switchResult));
        return schema ? schema.parse(copy) : copy;
      }
    },
  };
});

import { switchOrgOperator } from '@/lib/baseapi';
import { getSession } from '@/lib/session';
import { normalizeOperator, resolveSsoAdoptSession } from '@/lib/sso-adopt';

const DIRTY_ROLE_CODES = [' QC-ADMIN ', '   ', 'QC-ADMIN', 'QC\u200bLOOKALIKE', 'QC-USER'];
const DIRTY_YFBM_CODES = [' YFBM-01 ', '\u200b', 'YFBM-01', 'YFBM\u200bBAN', 'YFBM-02'];
const DIRTY_ROLE_IDS = [' role-1 ', '', 'role-1', 'role\u200bban'];

function redisOperator(partial: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    UserId: 'u-r69',
    UserCode: 'acc-r69',
    UserName: 'Người dùng R69',
    OrganizeId: 'org-r69',
    TopOrganizeId: 'org-top-r69',
    RoleIdList: DIRTY_ROLE_IDS,
    RoleCodeList: DIRTY_ROLE_CODES,
    yfbmCodeList: DIRTY_YFBM_CODES,
    ...partial,
  };
}

beforeAll(() => {
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r69');
});
afterAll(() => {
  vi.unstubAllEnvs();
});

describe('mrqc r69 s1 — danh sách mã danh tính chuẩn hóa tại cửa nạp phiên', () => {
  it('normalizeOperator: roleId/roleCode/yfbm sạch đệm, loại trắng/bẩn, khử trùng', () => {
    const op = normalizeOperator(redisOperator());
    expect(op?.roleIdList).toEqual(['role-1']);
    expect(op?.roleCodeList).toEqual(['QC-ADMIN', 'QC-USER']);
    expect(op?.yfbmCodeList).toEqual(['YFBM-01', 'YFBM-02']);
  });

  it('normalizeOperator: null/không phải mảng giữ null, mảng toàn bẩn thành rỗng', () => {
    const op = normalizeOperator(
      redisOperator({
        RoleIdList: null,
        RoleCodeList: 'QC-ADMIN',
        yfbmCodeList: ['  ', '\u200b', 'YFBM\u200bBAN'],
      }),
    );
    expect(op?.roleIdList).toBeNull();
    expect(op?.roleCodeList).toBeNull();
    expect(op?.yfbmCodeList).toEqual([]);
  });

  it('adopt SSO: snapshot phiên lưu danh sách mã đã chuẩn hóa', async () => {
    const raw = JSON.stringify(redisOperator());
    const resolved = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: '11111111-2222-4333-8444-555555555569',
      client: {
        get: vi.fn().mockResolvedValue(raw),
        expire: vi.fn().mockResolvedValue(1),
      },
    });
    expect(resolved.kind).toBe('adopted');
    if (resolved.kind !== 'adopted') return;
    const stored = getSession(resolved.sessionId);
    expect(stored?.roleCodeList).toEqual(['QC-ADMIN', 'QC-USER']);
    expect(stored?.yfbmCodeList).toEqual(['YFBM-01', 'YFBM-02']);
    expect(stored?.roleIdList).toEqual(['role-1']);
  });

  it('switchOrgOperator: operator cơ sở đích nạp vào phiên với danh sách mã sạch, null giữ nguyên', async () => {
    state.switchResult = {
      userId: 'u-r69',
      userCode: 'acc-r69',
      organizeId: 'org-dich-r69',
      topOrganizeId: 'org-top-r69',
      roleIdList: DIRTY_ROLE_IDS,
      roleCodeList: DIRTY_ROLE_CODES,
      yfbmCodeList: null,
    };
    const next = await switchOrgOperator(
      { userId: 'u-r69', organizeId: 'org-r69', topOrganizeId: 'org-top-r69' },
      'org-dich-r69',
    );
    expect(next.roleIdList).toEqual(['role-1']);
    expect(next.roleCodeList).toEqual(['QC-ADMIN', 'QC-USER']);
    expect(next.yfbmCodeList).toBeNull();
    expect(next.organizeId).toBe('org-dich-r69');
  });
});
