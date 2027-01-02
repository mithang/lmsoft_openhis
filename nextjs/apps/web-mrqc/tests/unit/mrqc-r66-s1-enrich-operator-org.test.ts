import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 66 S1 (residual vòng 57): enrich operator qua
 * BuildLoginStatusOpr mới đối chiếu userId với phiên, chưa đối
 * chiếu tổ chức. Endpoint BaseAPI
 * (LoginController.BuildLoginStatusOprAsync) gọi
 * BuildLoginStatusOpr(request.Data) KHÔNG truyền
 * staffOrganizeId nên envelope tổ chức của phiên bị backend bỏ
 * qua: operator enrich dựng theo staff duy nhất của user ở bất
 * kỳ cơ sở nào (OrganizeId = staff.OrganizeId, TopOrganizeId =
 * cấu hình Top_OrganizeId, vai trò theo OrganizeId đó, khoa
 * theo staff đó — SysUserVDmnService.BuildLoginStatusOpr).
 * Phiên còn mang tổ chức cũ (user đã chuyển cơ sở công tác,
 * phiên SSO/login chưa hết hạn) thì getMenuList xin menu theo
 * vai trò/isRoot của cơ sở khác dưới envelope tổ chức phiên,
 * resolveOperatorDepartmentCode trả khoa cơ sở khác làm
 * ApproveDept cho đường ghi của phiên. Operator enrich thiếu
 * cả hai mã tổ chức (backend thật luôn đặt TopOrganizeId từ cấu
 * hình) cũng là upstream hỏng mà vẫn được tin vai trò/khoa.
 *
 * Nay fail-closed tại enrichOperatorByUserId: tập mã tổ chức
 * chuẩn hóa {organizeId, topOrganizeId} của operator enrich
 * phải giao với tập mã của phiên (chuẩn hóa bằng
 * normalizedIdentityText, so không phân biệt hoa/thường như
 * userId vòng 57); lệch hẳn hoặc thiếu cả hai -> null như lệch
 * userId (getMenuList ném không xin menu, khoa null chặn ghi).
 * Trường hợp hợp lệ giữ nguyên: phiên chỉ có topOrganizeId cấp
 * trên + staff cơ sở con (enrich top khớp phiên), phiên đã
 * chuyển cơ sở (organizeId = topOrganizeId = cơ sở đích, enrich
 * organizeId khớp dù top là cấp trên), admin không staff
 * (organizeId null, top khớp phiên). Residual ghi nhận: staff
 * cơ sở anh em cùng cấp trên với phiên không phân biệt được ở
 * BFF (enrich top vẫn khớp) — sửa triệt để cần backend nhận
 * staffOrganizeId từ envelope, ngoài phạm vi slice này.
 * Mock toàn bộ AuthCenter/BaseAPI, token giả ghép mảnh.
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
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r66');
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.baseCalls.length = 0;
  state.results.clear();
});

describe('mrqc r66 s1 — enrich BuildLoginStatusOpr phải khớp tổ chức phiên', () => {
  it('getMenuList: enrich khớp userId nhưng lệch hẳn tổ chức (vai trò/isRoot cơ sở khác) -> ném, không xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r66',
      organizeId: 'org-khac-r66',
      topOrganizeId: 'org-top-khac-r66',
      roleIdList: ['role-co-so-khac-r66'],
      isRoot: true,
    });
    await expect(
      getMenuList({ userId: 'u-menu-r66', topOrganizeId: 'org-top-r66' }),
    ).rejects.toThrow('không khớp phiên');
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(0);
  });

  it('resolveOperatorDepartmentCode: enrich lệch tổ chức -> null, không trả khoa cơ sở khác', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-dept-r66',
      organizeId: 'org-khac-r66',
      topOrganizeId: 'org-top-khac-r66',
      departmentCode: 'KHOA-CO-SO-KHAC',
    });
    const operator = {
      userId: 'u-dept-r66',
      userCode: 'acc-r66',
      topOrganizeId: 'org-top-r66',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBeNull();
  });

  it('enrich thiếu cả hai mã tổ chức (trắng/bẩn) dù khớp userId -> menu ném, khoa null', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-thieu-org-r66',
      organizeId: '   ',
      topOrganizeId: 'org\u200btop-r66',
      roleIdList: ['role-r66'],
      departmentCode: 'K66',
    });
    await expect(
      getMenuList({ userId: 'u-thieu-org-r66', topOrganizeId: 'org-top-r66' }),
    ).rejects.toThrow('không khớp phiên');
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(0);
    const operator = {
      userId: 'u-thieu-org-r66',
      userCode: 'acc-r66b',
      topOrganizeId: 'org-top-r66',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBeNull();
  });

  it('hợp lệ: phiên chỉ có cấp trên, staff cơ sở con (enrich top khớp khác hoa/kẹp) -> xin menu đúng vai trò', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r66b',
      organizeId: 'org-con-r66',
      topOrganizeId: ' ORG-TOP-R66 ',
      roleIdList: ['role-r66b'],
    });
    await expect(
      getMenuList({ userId: 'u-menu-r66b', topOrganizeId: 'org-top-r66' }),
    ).resolves.toEqual([]);
    const menu = callsTo('/api/system/GetMenuList');
    expect(menu).toHaveLength(1);
    expect((menu[0].body as { Data: { RoleIdList: unknown } }).Data.RoleIdList).toEqual([
      'role-r66b',
    ]);
  });

  it('hợp lệ: phiên đã chuyển cơ sở (organizeId=top=cơ sở đích), enrich top là cấp trên -> trả khoa', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-dept-r66b',
      organizeId: 'org-dich-r66',
      topOrganizeId: 'org-top-r66',
      departmentCode: ' K66B ',
    });
    const operator = {
      userId: 'u-dept-r66b',
      userCode: 'acc-r66c',
      organizeId: 'org-dich-r66',
      topOrganizeId: 'org-dich-r66',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBe('K66B');
  });

  it('hợp lệ: admin không staff (organizeId null, top khớp phiên) -> xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-admin-r66',
      organizeId: null,
      topOrganizeId: 'org-top-r66',
      isAdministrator: true,
    });
    await expect(
      getMenuList({ userId: 'u-admin-r66', topOrganizeId: 'org-top-r66' }),
    ).resolves.toEqual([]);
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(1);
  });
});
