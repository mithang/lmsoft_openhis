import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 67 S1 (residual vòng 66): chốt tổ chức enrich vòng 66
 * chỉ đòi tập mã {organizeId, topOrganizeId} của operator
 * enrich giao với tập mã của phiên, nên phiên SSO đã mang
 * organizeId cụ thể của cơ sở con vẫn nhận vai trò/isRoot/khoa
 * của staff ở cơ sở anh em cùng cấp trên — enrich
 * organizeId lệch hẳn cơ sở phiên nhưng topOrganizeId vẫn
 * khớp cấp trên chung. Backend BuildLoginStatusOpr không nhận
 * staffOrganizeId từ envelope nên dựng operator theo staff
 * duy nhất hiện tại của user: user đã chuyển từ cơ sở phiên
 * sang cơ sở anh em (phiên SSO chưa hết hạn) thì getMenuList
 * xin menu theo vai trò cơ sở anh em dưới envelope tổ chức
 * phiên, resolveOperatorDepartmentCode trả khoa cơ sở anh em
 * làm ApproveDept cho đường ghi của phiên cơ sở cũ.
 *
 * Trường hợp này phân biệt được ở BFF khi phiên có
 * organizeId thật: operator enrich mang organizeId thật khác
 * cơ sở phiên thì fail-closed như lệch userId (menu ném,
 * khoa null), người dùng chuyển cơ sở/đăng nhập lại để nạp
 * đúng cơ sở. Giữ nguyên các trường hợp hợp lệ vòng 66:
 * phiên chỉ có cấp trên (đăng nhập trực tiếp) nhận staff cơ
 * sở con, enrich organizeId khớp cơ sở phiên, và enrich
 * organizeId null (admin không staff / nhiều liên kết nhân
 * viên chưa chọn cơ sở) với top khớp phiên. Residual còn
 * lại: phiên chỉ có cấp trên thì staff cơ sở anh em vẫn
 * không phân biệt được ở BFF — cần backend nhận
 * staffOrganizeId từ envelope mới đóng triệt để. Mock toàn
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

import { getMenuList, resolveOperatorDepartmentCode } from '@/lib/baseapi';

function callsTo(path: string) {
  return state.baseCalls.filter((c) => c.path === path);
}

beforeAll(() => {
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r67');
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.baseCalls.length = 0;
  state.results.clear();
});

describe('mrqc r67 s1 — enrich lệch cơ sở anh em khi phiên có organizeId cụ thể', () => {
  it('getMenuList: enrich staff cơ sở anh em cùng cấp trên (vai trò/isRoot cơ sở khác) -> ném, không xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r67',
      organizeId: 'org-anh-em-r67',
      topOrganizeId: 'org-top-r67',
      roleIdList: ['role-co-so-anh-em-r67'],
      isRoot: true,
    });
    await expect(
      getMenuList({
        userId: 'u-menu-r67',
        organizeId: 'org-con-r67',
        topOrganizeId: 'org-top-r67',
      }),
    ).rejects.toThrow('không khớp phiên');
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(0);
  });

  it('resolveOperatorDepartmentCode: enrich staff cơ sở anh em -> null, không trả khoa cơ sở khác', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-dept-r67',
      organizeId: 'org-anh-em-r67',
      topOrganizeId: 'org-top-r67',
      departmentCode: 'KHOA-CO-SO-ANH-EM',
    });
    const operator = {
      userId: 'u-dept-r67',
      userCode: 'acc-r67',
      organizeId: 'org-con-r67',
      topOrganizeId: 'org-top-r67',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBeNull();
  });

  it('resolveOperatorDepartmentCode: enrich staff đã lên cơ sở cấp trên, phiên còn cơ sở con -> null', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-dept-r67b',
      organizeId: 'org-top-r67',
      topOrganizeId: 'org-top-r67',
      departmentCode: 'KHOA-CAP-TREN',
    });
    const operator = {
      userId: 'u-dept-r67b',
      userCode: 'acc-r67b',
      organizeId: 'org-con-r67',
      topOrganizeId: 'org-top-r67',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBeNull();
  });

  it('hợp lệ: enrich organizeId khớp cơ sở phiên (khác hoa/kẹp khoảng trắng) -> xin menu đúng vai trò', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r67b',
      organizeId: ' ORG-CON-R67 ',
      topOrganizeId: 'org-top-r67',
      roleIdList: ['role-r67b'],
    });
    await expect(
      getMenuList({
        userId: 'u-menu-r67b',
        organizeId: 'org-con-r67',
        topOrganizeId: 'org-top-r67',
      }),
    ).resolves.toEqual([]);
    const menu = callsTo('/api/system/GetMenuList');
    expect(menu).toHaveLength(1);
    expect((menu[0].body as { Data: { RoleIdList: unknown } }).Data.RoleIdList).toEqual([
      'role-r67b',
    ]);
  });

  it('hợp lệ: phiên chỉ có cấp trên, enrich staff cơ sở con -> xin menu như vòng 66', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r67c',
      organizeId: 'org-anh-em-r67',
      topOrganizeId: 'org-top-r67',
      roleIdList: ['role-r67c'],
    });
    await expect(
      getMenuList({ userId: 'u-menu-r67c', topOrganizeId: 'org-top-r67' }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(1);
  });

  it('hợp lệ: phiên có cơ sở con, enrich organizeId null (admin/nhiều liên kết) top khớp -> xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-admin-r67',
      organizeId: null,
      topOrganizeId: 'org-top-r67',
      isAdministrator: true,
    });
    await expect(
      getMenuList({
        userId: 'u-admin-r67',
        organizeId: 'org-con-r67',
        topOrganizeId: 'org-top-r67',
      }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(1);
  });
});
