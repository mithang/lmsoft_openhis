import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 68 S1 (residual họ enrich/menu/sso-admin): mọi mã danh
 * tính đơn (userId/userCode/tổ chức/khoa) đã chuẩn hóa bằng
 * normalizedIdentityText qua các vòng 12–67, riêng roleIdList
 * vẫn lấy thô ở cả hai consumer danh tính:
 * - getMenuList: `roleIdList.length > 0` quyết định bỏ qua
 *   enrich BuildLoginStatusOpr, nên phiên SSO mang danh sách
 *   toàn trắng/vô hình/bẩn giữa chuỗi (asStrArr ở sso-adopt chỉ
 *   lọc kiểu chuỗi) bị coi là "đã có vai trò" — không enrich
 *   vai trò thật, xin menu bằng mã vai trò trắng/lookalike;
 *   mã thật kẹp khoảng trắng hai đầu cũng gửi nguyên văn lệch
 *   mã vai trò upstream, trùng lặp giữ nguyên.
 * - ssoAdminIdentity: roleIdList thô đi thẳng vào Data mọi
 *   action ssoadmin (kể cả ghi UpdateUserRole) cùng các trường
 *   danh tính đã chuẩn hóa vòng 12/13.
 * Nay một luật chuẩn hóa danh sách vai trò dùng chung: từng mã
 * qua normalizedIdentityText (bỏ đệm hai đầu, trắng/bẩn giữa
 * chuỗi bị loại — không strip giữa chuỗi để gộp lookalike),
 * khử trùng giữ thứ tự; danh sách sau chuẩn hóa rỗng thì
 * getMenuList enrich như phiên chưa có vai trò, không userId
 * thì RoleIdList rỗng fail-closed thay vì mã trắng. Mock toàn
 * bộ AuthCenter/BaseAPI, token giả ghép mảnh.
 */
const state = vi.hoisted(() => ({
  baseCalls: [] as Array<{ path: string; body: unknown }>,
  results: new Map<string, unknown>(),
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
        body: { Data?: unknown },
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
        state.baseCalls.push({ path, body });
        const result = state.results.has(path) ? state.results.get(path) : [];
        const copy = result === undefined ? result : JSON.parse(JSON.stringify(result));
        return schema ? schema.parse(copy) : copy;
      }
    },
  };
});

import { getMenuList } from '@/lib/baseapi';
import { ssoAdminIdentity } from '@/lib/sso-admin';

function callsTo(path: string) {
  return state.baseCalls.filter((c) => c.path === path);
}

function menuRoleIdList(): unknown {
  const menu = callsTo('/api/system/GetMenuList');
  expect(menu).toHaveLength(1);
  return (menu[0].body as { Data: { RoleIdList: unknown } }).Data.RoleIdList;
}

beforeAll(() => {
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r68');
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.baseCalls.length = 0;
  state.results.clear();
});

describe('mrqc r68 s1 — roleIdList chuẩn hóa trước enrich/menu/sso-admin', () => {
  it('phiên roleIdList toàn trắng/vô hình/bẩn -> enrich vai trò thật, menu nhận mã đã chuẩn hóa khử trùng', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r68',
      organizeId: 'org-r68',
      topOrganizeId: 'org-top-r68',
      roleIdList: [' role-that-r68 ', '   ', 'role-that-r68', 'role\u200bban-r68'],
    });
    await expect(
      getMenuList({
        userId: 'u-menu-r68',
        organizeId: 'org-r68',
        topOrganizeId: 'org-top-r68',
        roleIdList: ['   ', '\u200b', 'role\u200blookalike-r68'],
      }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/login/BuildLoginStatusOpr')).toHaveLength(1);
    expect(menuRoleIdList()).toEqual(['role-that-r68']);
  });

  it('phiên có vai trò thật kẹp đệm kèm trắng/bẩn/trùng -> không enrich, menu nhận mã sạch khử trùng', async () => {
    await expect(
      getMenuList({
        userId: 'u-menu-r68b',
        organizeId: 'org-r68',
        topOrganizeId: 'org-top-r68',
        roleIdList: [' role-a-r68 ', '', 'role-b-r68', 'role-a-r68', 'role\u200bban-r68'],
      }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/login/BuildLoginStatusOpr')).toHaveLength(0);
    expect(menuRoleIdList()).toEqual(['role-a-r68', 'role-b-r68']);
  });

  it('phiên roleIdList toàn trắng và không userId -> RoleIdList rỗng fail-closed, không enrich', async () => {
    await expect(
      getMenuList({
        organizeId: 'org-r68',
        topOrganizeId: 'org-top-r68',
        roleIdList: ['  ', '\u200b'],
      }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/login/BuildLoginStatusOpr')).toHaveLength(0);
    expect(menuRoleIdList()).toEqual([]);
  });

  it('ssoAdminIdentity: roleIdList chuẩn hóa như mã danh tính, null -> rỗng', () => {
    const operator = {
      userId: 'u-sso-r68',
      userCode: 'acc-r68',
      topOrganizeId: 'org-top-r68',
      roleIdList: [' role-a-r68 ', '   ', 'role-a-r68', 'role\u200bban-r68', 'role-b-r68'],
    } as OperatorModel;
    expect(ssoAdminIdentity(operator).roleIdList).toEqual(['role-a-r68', 'role-b-r68']);
    expect(
      ssoAdminIdentity({ ...operator, roleIdList: null } as OperatorModel).roleIdList,
    ).toEqual([]);
  });
});
