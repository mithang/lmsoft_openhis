import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 57 S1 (session/token): hai đường enrich operator bằng JWT
 * dịch vụ qua BuildLoginStatusOpr — getMenuList (vai trò/isRoot
 * để xin menu) và resolveOperatorDepartmentCode (khoa phê duyệt
 * cho đường ghi) — trước đây tin thẳng operator upstream trả về
 * mà không đối chiếu userId với phiên, trong khi SwithOrg đã
 * chốt đối chiếu này từ vòng 18. Upstream trả operator của
 * người khác (lệch/trắng userId) thì menu xin theo vai trò
 * người khác, khoa phê duyệt là khoa người khác. Nay fail-closed:
 * userId trả về phải khớp phiên (chuẩn hóa hai đầu, không phân
 * biệt hoa/thường như SwithOrg vòng 19) mới dùng; lệch/thiếu thì
 * getMenuList ném lỗi không xin menu, khoa trả null để caller
 * chặn ghi. Mock toàn bộ AuthCenter/BaseAPI, token giả ghép mảnh.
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
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r57');
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.baseCalls.length = 0;
  state.results.clear();
});

describe('mrqc r57 s1 — enrich BuildLoginStatusOpr phải khớp danh tính phiên', () => {
  it('getMenuList: operator enrich của người khác (isRoot/vai trò lạ) -> ném, không xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-nguoi-khac-r57',
      roleIdList: ['role-la-r57'],
      isRoot: true,
    });
    await expect(
      getMenuList({ userId: 'u-menu-r57', topOrganizeId: 'org-r57-menu' }),
    ).rejects.toThrow('không khớp phiên');
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(0);
  });

  it('getMenuList: operator enrich thiếu/trắng userId -> ném, không xin menu', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: '   ',
      roleIdList: ['role-r57'],
    });
    await expect(
      getMenuList({ userId: 'u-menu-r57b', topOrganizeId: 'org-r57-menu' }),
    ).rejects.toThrow('không khớp phiên');
    expect(callsTo('/api/system/GetMenuList')).toHaveLength(0);
  });

  it('getMenuList: userId khớp khác hoa + kẹp khoảng trắng vẫn enrich và xin menu đúng vai trò', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: ' U-MENU-R57C ',
      roleIdList: ['role-r57c'],
    });
    await expect(
      getMenuList({ userId: ' u-menu-r57c ', topOrganizeId: 'org-r57-menu' }),
    ).resolves.toEqual([]);
    const enrich = callsTo('/api/login/BuildLoginStatusOpr');
    expect(enrich).toHaveLength(1);
    expect((enrich[0].body as { Data: unknown }).Data).toBe('u-menu-r57c');
    const menu = callsTo('/api/system/GetMenuList');
    expect(menu).toHaveLength(1);
    expect((menu[0].body as { Data: { RoleIdList: unknown } }).Data.RoleIdList).toEqual([
      'role-r57c',
    ]);
  });

  it('resolveOperatorDepartmentCode: khoa của operator người khác -> null, không trả khoa lạ', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-nguoi-khac-r57',
      departmentCode: 'KHOA-LA',
    });
    const operator = {
      userId: 'u-dept-r57',
      userCode: 'acc-r57',
      topOrganizeId: 'org-r57',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBeNull();
  });

  it('resolveOperatorDepartmentCode: khớp danh tính khác hoa -> trả khoa đã chuẩn hóa', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'U-DEPT-R57B',
      departmentCode: ' K02 ',
    });
    const operator = {
      userId: 'u-dept-r57b',
      userCode: 'acc-r57b',
      topOrganizeId: 'org-r57',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBe('K02');
  });

  it('resolveOperatorDepartmentCode: khoa sẵn trong phiên bẩn ký tự vô hình giữa chuỗi -> enrich lại, không trả mã bẩn', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-dept-r57c',
      departmentCode: 'K03',
    });
    const operator = {
      userId: 'u-dept-r57c',
      userCode: 'acc-r57c',
      departmentCode: 'K\u200b03',
      topOrganizeId: 'org-r57',
    } as OperatorModel;
    await expect(resolveOperatorDepartmentCode(operator)).resolves.toBe('K03');
    expect(callsTo('/api/login/BuildLoginStatusOpr')).toHaveLength(1);
  });
});
