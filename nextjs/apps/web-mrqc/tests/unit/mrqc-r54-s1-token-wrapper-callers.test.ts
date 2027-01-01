import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 54 S1 (session/token, nối tiếp vòng 53): wrapper
 * callWithUserToken/callWithServiceToken + invalidate đã có trong
 * user-token.ts nhưng caller thật (baseapi.ts, sso-admin.ts,
 * users.ts) vẫn lấy getUserToken/getServiceToken trực tiếp rồi tự
 * gắn Bearer — token chết phía máy chủ (401/INVALIDTOKEN/
 * TOKEN_IS_EXPIRED) trước hạn cache thì mọi gọi BaseAPI hỏng lặp
 * lại tới khi cache tự hết hạn, không ai hủy/xin lại.
 *
 * Nay mọi caller dùng JWT cache phải đi qua wrapper: lỗi xác thực
 * token rõ ràng (action chưa được xử lý) -> hủy đúng token hỏng,
 * xin lại, thử lại đúng 1 lần, kể cả đường ghi (UpdateUserRole,
 * SwithOrg); lỗi khác (500, 40001 FAILOfAuth có thể là phân
 * quyền) -> không thử lại, không hủy cache. Mock toàn bộ
 * AuthCenter/BaseAPI, không login thật, token giả ghép mảnh.
 */
const state = vi.hoisted(() => ({
  authCalls: [] as Array<{ path: string; account: string; org: string }>,
  baseCalls: [] as Array<{ path: string; token: string; body: unknown }>,
  failures: new Map<
    string,
    Array<{ code: number | string; status?: number; subCode?: string }>
  >(),
  results: new Map<string, unknown>(),
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    readonly subCode?: string;
    constructor(
      message: string,
      opts: { code: number | string; status?: number; subCode?: string },
    ) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
      this.subCode = opts.subCode;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      constructor(private opts: { baseUrl: string }) {}
      async post(
        path: string,
        body: { OrganizeId?: string; Data?: { Account?: string } },
        schema?: { parse: (v: unknown) => unknown },
        opts?: { headers?: Record<string, string> },
      ): Promise<unknown> {
        if (path.startsWith('/api/Auth/')) {
          const account = body.Data?.Account ?? '';
          state.authCalls.push({ path, account, org: body.OrganizeId ?? '' });
          const payload = Buffer.from(
            JSON.stringify({
              exp: Math.floor(Date.now() / 1000) + 3600,
              account,
              seq: state.authCalls.length,
            }),
          ).toString('base64url');
          // Token giả ghép mảnh — không phải credential thật.
          const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
          return { Token: token };
        }
        const auth = opts?.headers?.Authorization ?? '';
        state.baseCalls.push({
          path,
          token: auth.replace(/^Bearer /, ''),
          body,
        });
        const queue = state.failures.get(path);
        if (queue && queue.length > 0) {
          const failure = queue.shift()!;
          throw new ApiError('Lỗi giả lập vòng 54', failure);
        }
        const result = state.results.has(path) ? state.results.get(path) : [];
        const copy = result === undefined ? result : JSON.parse(JSON.stringify(result));
        return schema ? schema.parse(copy) : copy;
      }
    },
  };
});

import { getDepartList, getMenuList, getMenuListbyAppId, getOrgList, switchOrgOperator } from '@/lib/baseapi';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import { fetchSysUserPage } from '@/lib/users';

const UNAUTHORIZED = { code: 401, status: 401 };
const INVALID_TOKEN = { code: 40000, status: 200, subCode: 'TOKEN_IS_EXPIRED' };

function operator(userCode: string, org: string): OperatorModel {
  return {
    userId: `u-${userCode}`,
    userCode,
    userName: 'Người dùng vòng 54',
    topOrganizeId: org,
    organizeId: org,
  } as OperatorModel;
}

function failNext(
  path: string,
  ...failures: Array<{ code: number | string; status?: number; subCode?: string }>
) {
  state.failures.set(path, [...(state.failures.get(path) ?? []), ...failures]);
}
function baseCallsTo(path: string) {
  return state.baseCalls.filter((c) => c.path === path);
}
function authCallsFor(account: string, org?: string): number {
  return state.authCalls.filter(
    (c) => c.account === account && (org === undefined || c.org === org),
  ).length;
}

describe('mrqc-r54-s1 caller thật nối wrapper token vòng 53', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r54');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('baseapi JWT dịch vụ (getOrgList) 401: hủy cache, xin lại, thử lại đúng 1 lần rồi dùng token mới từ cache', async () => {
    const ctx = { topOrganizeId: 'org-r54-svc-a' };
    failNext('/api/organize/OrgList', UNAUTHORIZED);
    await expect(getOrgList(ctx)).resolves.toEqual([]);
    const calls = baseCallsTo('/api/organize/OrgList');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect(authCallsFor('svc-r54', 'org-r54-svc-a')).toBe(2);

    await expect(getOrgList(ctx)).resolves.toEqual([]);
    expect(baseCallsTo('/api/organize/OrgList')).toHaveLength(3);
    expect(baseCallsTo('/api/organize/OrgList')[2].token).toBe(calls[1].token);
    expect(authCallsFor('svc-r54', 'org-r54-svc-a')).toBe(2);
  });

  it('baseapi JWT dịch vụ lỗi 500: không thử lại, không xin lại, cache còn nguyên', async () => {
    const ctx = { topOrganizeId: 'org-r54-svc-b' };
    failNext('/api/organize/GetsysDepartList', { code: 20000, status: 500 });
    await expect(getDepartList(ctx)).rejects.toMatchObject({ status: 500 });
    expect(baseCallsTo('/api/organize/GetsysDepartList')).toHaveLength(1);
    expect(authCallsFor('svc-r54', 'org-r54-svc-b')).toBe(1);

    await expect(getDepartList(ctx)).resolves.toEqual([]);
    const calls = baseCallsTo('/api/organize/GetsysDepartList');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).toBe(calls[0].token);
    expect(authCallsFor('svc-r54', 'org-r54-svc-b')).toBe(1);
  });

  it('baseapi getMenuList: bước GetMenuList 401 chỉ thử lại bước đó, không gọi lại BuildLoginStatusOpr', async () => {
    state.results.set('/api/login/BuildLoginStatusOpr', {
      userId: 'u-menu-r54',
      roleIdList: ['role-r54'],
    });
    failNext('/api/system/GetMenuList', UNAUTHORIZED);
    await expect(
      getMenuList({ userId: 'u-menu-r54', topOrganizeId: 'org-r54-menu' }),
    ).resolves.toEqual([]);
    expect(baseCallsTo('/api/login/BuildLoginStatusOpr')).toHaveLength(1);
    const menuCalls = baseCallsTo('/api/system/GetMenuList');
    expect(menuCalls).toHaveLength(2);
    expect(menuCalls[1].token).not.toBe(menuCalls[0].token);
    expect(authCallsFor('svc-r54', 'org-r54-menu')).toBe(2);
  });

  it('baseapi SwithOrg (ghi, JWT dịch vụ cơ sở đích) TOKEN_IS_EXPIRED: thử lại đúng 1 lần', async () => {
    const op = operator('acc-r54-switch', 'org-r54-src');
    state.results.set('/api/login/SwithOrg', {
      userId: op.userId,
      organizeId: 'org-r54-dst',
    });
    failNext('/api/login/SwithOrg', INVALID_TOKEN);
    const next = await switchOrgOperator(op, 'org-r54-dst');
    expect(next.organizeId).toBe('org-r54-dst');
    const calls = baseCallsTo('/api/login/SwithOrg');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect(authCallsFor('svc-r54', 'org-r54-dst')).toBe(2);
  });

  it('baseapi getMenuListbyAppId (JWT user) INVALIDTOKEN: hủy cache user, xin lại, thử lại 1 lần', async () => {
    const op = operator('acc-r54-menuapp', 'org-r54-menuapp');
    failNext('/api/system/GetMenuListbyAppId', INVALID_TOKEN);
    await expect(getMenuListbyAppId(op)).resolves.toEqual([]);
    const calls = baseCallsTo('/api/system/GetMenuListbyAppId');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect(authCallsFor('acc-r54-menuapp')).toBe(2);
  });

  it('sso-admin đọc (GetRoleGridJson) 401: thử lại 1 lần với token mới', async () => {
    const op = operator('acc-r54-sso-read', 'org-r54-sso');
    state.results.set('/api/ssoadmin/GetRoleGridJson', {
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    failNext('/api/ssoadmin/GetRoleGridJson', UNAUTHORIZED);
    await expect(callSsoAdmin(op, 'GetRoleGridJson')).resolves.toMatchObject({ records: 0 });
    const calls = baseCallsTo('/api/ssoadmin/GetRoleGridJson');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect(authCallsFor('acc-r54-sso-read')).toBe(2);
  });

  it('sso-admin ghi UpdateUserRole 401 (request chưa xử lý): thử lại đúng 1 lần, Data giữ nguyên', async () => {
    const op = operator('acc-r54-sso-write', 'org-r54-sso');
    state.results.set('/api/ssoadmin/UpdateUserRole', 'Thao tác thành công');
    failNext('/api/ssoadmin/UpdateUserRole', UNAUTHORIZED);
    await expect(
      callSsoAdminUpdateUserRole(op, { targetUserId: 'u-target-r54', roleIds: ['role-r54'] }),
    ).resolves.toBe('Thao tác thành công');
    const calls = baseCallsTo('/api/ssoadmin/UpdateUserRole');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect((calls[1].body as { Data: unknown }).Data).toEqual(
      (calls[0].body as { Data: unknown }).Data,
    );
    expect(authCallsFor('acc-r54-sso-write')).toBe(2);
  });

  it('sso-admin ghi UpdateUserRole lỗi 500: KHÔNG thử lại (tránh ghi trùng), không xin lại', async () => {
    const op = operator('acc-r54-sso-write500', 'org-r54-sso');
    failNext('/api/ssoadmin/UpdateUserRole', { code: 20000, status: 500 });
    await expect(
      callSsoAdminUpdateUserRole(op, { targetUserId: 'u-target-r54', roleIds: ['role-r54'] }),
    ).rejects.toMatchObject({ status: 500 });
    expect(baseCallsTo('/api/ssoadmin/UpdateUserRole')).toHaveLength(3);
    expect(authCallsFor('acc-r54-sso-write500')).toBe(1);
  });

  it('users fetchSysUserPage 401: hủy cache user, xin lại, thử lại 1 lần', async () => {
    const op = operator('acc-r54-users', 'org-r54-users');
    state.results.set('/api/sysuser/GetSysUserPage', { total: 0, rows: [] });
    failNext('/api/sysuser/GetSysUserPage', UNAUTHORIZED);
    await expect(fetchSysUserPage(op, { offset: 0, limit: 20 })).resolves.toMatchObject({
      total: 0,
      rows: [],
    });
    const calls = baseCallsTo('/api/sysuser/GetSysUserPage');
    expect(calls).toHaveLength(2);
    expect(calls[1].token).not.toBe(calls[0].token);
    expect(authCallsFor('acc-r54-users')).toBe(2);
  });

  it('users thử lại vẫn INVALIDTOKEN: ném lỗi sau đúng 2 lần, cache không giữ token hỏng', async () => {
    const op = operator('acc-r54-users-dead', 'org-r54-users');
    failNext('/api/sysuser/GetSysUserPage', INVALID_TOKEN, INVALID_TOKEN);
    await expect(fetchSysUserPage(op, { offset: 0, limit: 20 })).rejects.toMatchObject({
      code: 40000,
      subCode: 'TOKEN_IS_EXPIRED',
    });
    expect(baseCallsTo('/api/sysuser/GetSysUserPage')).toHaveLength(4);
    expect(authCallsFor('acc-r54-users-dead')).toBe(2);

    // Cache đã hủy: lần gọi sau phải xin token mới qua AuthCenter.
    await expect(fetchSysUserPage(op, { offset: 0, limit: 20 })).resolves.toMatchObject({
      total: 0,
    });
    expect(authCallsFor('acc-r54-users-dead')).toBe(3);
  });

  it('40001 FAILOfAuth (có thể là phân quyền, không phải token chết): không thử lại, không hủy cache', async () => {
    const op = operator('acc-r54-40001', 'org-r54-sso');
    failNext('/api/ssoadmin/GetRoleGridJson', {
      code: 40001,
      status: 200,
      subCode: 'FAILOfAuth',
    });
    await expect(callSsoAdmin(op, 'GetRoleGridJson')).rejects.toMatchObject({ code: 40001 });
    expect(baseCallsTo('/api/ssoadmin/GetRoleGridJson')).toHaveLength(3);
    expect(authCallsFor('acc-r54-40001')).toBe(1);

    await expect(callSsoAdmin(op, 'GetRoleGridJson')).resolves.toMatchObject({ records: 0 });
    const calls = baseCallsTo('/api/ssoadmin/GetRoleGridJson');
    expect(calls).toHaveLength(4);
    expect(calls[3].token).toBe(calls[2].token);
    expect(authCallsFor('acc-r54-40001')).toBe(1);
  });
});
