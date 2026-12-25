import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2553 review85 slice2 (X-07 phân quyền action + X-09 identity
 * tin cậy). Đối chiếu gốc: FrameworkAuthorizationFilter chỉ kiểm
 * đăng nhập; [HandlerAuthorize] bị comment ở Module/Organize/Role/
 * User/Staff và Register() không được gọi, moduleId cookie thiếu
 * thì ActionAuthorize trả true (fail-open) — quyền thật ở gốc là
 * ẩn nút theo IsRoot/IsAdministrator (ModuleButton đã gate
 * dot-2405; User/Index.cshtml gỡ #btnAdd khi không root/admin).
 * Lỗ hổng thật còn lại:
 * 1. User_SubmitForm tạo mới: user thường đã login gọi thẳng BFF
 *    tạo được tài khoản (kèm mật khẩu ban đầu) bypass nút gốc.
 * 2. Identity spoof: sanitize chưa cắt userId/staffId/deptCode/
 *    deptName client khai; buildBaseEnvelope không ghi đè các
 *    trường này nên HOSP.API SeedOperatorContext lấy
 *    UserId=req.userId, StaffId, DepartmentCode từ client — giả
 *    danh tính operator trong domain/audit dù userCode đúng.
 *    userId/staffId chỉ là param nghiệp vụ ở đúng 6 action quan
 *    hệ/đọc; ngoài các action đó phải cắt (kể cả lồng entity),
 *    backend seed cũng không được tin các trường này nữa.
 * 3. Enrich quyền: BuildLoginStatusOpr trả isRoot=true nhưng
 *    userId rỗng vẫn được tin (chỉ chặn khi lệch) — phải khớp
 *    chính xác userId phiên mới cấp quyền.
 */

const callBaseMock = vi.fn(async () => ({ message: 'ok' }));
vi.mock('@/lib/base-api', () => ({
  callBase: (...args: unknown[]) => callBaseMock(...(args as [])),
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    userName: op.userName ?? '',
  }),
}));

const resolveAdminMock = vi.fn(async () => false);
vi.mock('@/lib/authority', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authority')>();
  return {
    ...actual,
    resolveAdminAuthority: (...args: unknown[]) =>
      resolveAdminMock(...(args as [])),
  };
});

import { sanitizeBasePayload } from '@/lib/base-actions';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import * as authority from '@/lib/authority';

type AuthorityExtra = {
  resolveAdminAuthorityWith?: (
    operator: never,
    fetcher: (op: never) => Promise<Record<string, unknown>>,
  ) => Promise<boolean>;
  isUserCreateSubmit?: (
    action: string,
    payload: Record<string, unknown>,
  ) => boolean;
};
const extra = authority as unknown as AuthorityExtra;

const withOrg = {
  userId: 'u-1',
  userCode: '000001',
  userName: 'Nhan vien',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};

function reqWithOperator(body: Record<string, unknown>): NextRequest {
  const { id } = createSession(withOrg as never);
  return new NextRequest('http://127.0.0.1:3533/api/base', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
}

const createBody = {
  action: 'User_SubmitForm',
  entity: { Account: 'nv01', zt: '1' },
  logOnEntity: { UserPassword: 'abc123' },
};

afterEach(() => {
  callBaseMock.mockClear();
  resolveAdminMock.mockReset();
  resolveAdminMock.mockResolvedValue(false);
});

describe('dot2553 X-09 sanitize identity client khai', () => {
  it('cắt userId/staffId/dept/role/cờ quyền ở action thường, kể cả lồng entity/mảng và khác hoa-thường', () => {
    const out = sanitizeBasePayload(
      {
        keyword: 'a',
        userId: 'victim',
        StaffId: 'staff-victim',
        deptCode: 'K01',
        deptName: 'Khoa gia',
        DepartmentCode: 'K02',
        isRoot: true,
        IsAdministrator: true,
        isHospAdministrator: true,
        roleIdList: ['r1'],
        entity: { Name: 'X', userId: 'victim2', deptCode: 'K03' },
        rows: [{ staffId: 's2', Name: 'Y' }],
      },
      'Organize_SubmitForm',
    );
    expect(out).toEqual({
      keyword: 'a',
      entity: { Name: 'X' },
      rows: [{ Name: 'Y' }],
    });
  });

  it('giữ userId/staffId cấp cao nhất chỉ ở action param nghiệp vụ gốc, lồng sâu vẫn cắt', () => {
    for (const action of [
      'Role_GetRoleList',
      'User_SubmitUserStaff',
      'User_SubmitUserYfbm',
    ]) {
      expect(
        sanitizeBasePayload({ userId: 'u-9', staffId: 's-9' }, action),
        action,
      ).toEqual({ userId: 'u-9' });
    }
    for (const action of [
      'Duty_GetDutyList',
      'Staff_GetWardInfo',
      'Staff_GetConsultInfo',
    ]) {
      expect(
        sanitizeBasePayload({ userId: 'u-9', staffId: 's-9' }, action),
        action,
      ).toEqual({ staffId: 's-9' });
    }
    expect(
      sanitizeBasePayload(
        { userId: 'u-9', entity: { userId: 'victim' } },
        'User_SubmitUserStaff',
      ),
    ).toEqual({ userId: 'u-9', entity: {} });
    expect(sanitizeBasePayload({ userId: 'u-9' })).toEqual({});
  });
});

describe('dot2553 X-07/X-09 enrich quyền khớp danh tính', () => {
  it('resolveRootAuthorityWith: enrich isRoot nhưng userId rỗng/thiếu -> false, khớp chính xác mới true', async () => {
    await expect(
      authority.resolveRootAuthorityWith(
        withOrg as never,
        async () => ({ isRoot: true }),
      ),
    ).resolves.toBe(false);
    await expect(
      authority.resolveRootAuthorityWith(
        withOrg as never,
        async () => ({ userId: '  ', isRoot: true }),
      ),
    ).resolves.toBe(false);
    await expect(
      authority.resolveRootAuthorityWith(
        withOrg as never,
        async () => ({ userId: ' u-1 ', isRoot: true }),
      ),
    ).resolves.toBe(true);
  });

  it('resolveAdminAuthorityWith: cờ phiên root/admin/hospAdmin -> true không enrich; enrich lệch/rỗng -> false', async () => {
    expect(typeof extra.resolveAdminAuthorityWith).toBe('function');
    const fetcher = vi.fn(async () => ({ userId: 'u-1', isAdministrator: true }));
    for (const flag of ['isRoot', 'isAdministrator', 'isHospAdministrator']) {
      await expect(
        extra.resolveAdminAuthorityWith!(
          { ...withOrg, [flag]: true } as never,
          fetcher as never,
        ),
      ).resolves.toBe(true);
    }
    expect(fetcher).not.toHaveBeenCalled();
    await expect(
      extra.resolveAdminAuthorityWith!(withOrg as never, fetcher as never),
    ).resolves.toBe(true);
    await expect(
      extra.resolveAdminAuthorityWith!(
        withOrg as never,
        (async () => ({ isAdministrator: true })) as never,
      ),
    ).resolves.toBe(false);
    await expect(
      extra.resolveAdminAuthorityWith!(
        withOrg as never,
        (async () => ({ userId: 'u-khac', isRoot: true })) as never,
      ),
    ).resolves.toBe(false);
    await expect(
      extra.resolveAdminAuthorityWith!(
        withOrg as never,
        (async () => ({ userId: 'u-1' })) as never,
      ),
    ).resolves.toBe(false);
  });

  it('isUserCreateSubmit: chỉ User_SubmitForm không khóa sửa (mọi hoa-thường alias) mới là tạo mới', () => {
    expect(typeof extra.isUserCreateSubmit).toBe('function');
    expect(extra.isUserCreateSubmit!('User_SubmitForm', {})).toBe(true);
    expect(
      extra.isUserCreateSubmit!('User_SubmitForm', { keyValue: '  ' }),
    ).toBe(true);
    expect(
      extra.isUserCreateSubmit!('User_SubmitForm', { keyValue: 'u-9' }),
    ).toBe(false);
    expect(extra.isUserCreateSubmit!('User_SubmitForm', { ID: 'u-9' })).toBe(
      false,
    );
    expect(
      extra.isUserCreateSubmit!('User_SubmitForm', { keyValue: 9 }),
    ).toBe(true);
    expect(extra.isUserCreateSubmit!('Role_SubmitForm', {})).toBe(false);
  });
});

describe('dot2553 X-07 gate tạo người dùng ở BFF', () => {
  it('user thường tạo User_SubmitForm -> 403 FORBIDDEN_ADMIN_ONLY, không gọi upstream', async () => {
    resolveAdminMock.mockResolvedValue(false);
    const res = await baseBffPost(reqWithOperator(createBody));
    expect(res.status).toBe(403);
    const body = (await res.json()) as { kind?: string };
    expect(body.kind).toBe('FORBIDDEN_ADMIN_ONLY');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('admin tạo mới qua gate; user thường sửa (có keyValue) không bị gate tạo mới chặn', async () => {
    resolveAdminMock.mockResolvedValue(true);
    const created = await baseBffPost(reqWithOperator(createBody));
    expect(created.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);

    callBaseMock.mockClear();
    resolveAdminMock.mockResolvedValue(false);
    const edited = await baseBffPost(
      reqWithOperator({
        action: 'User_SubmitForm',
        keyValue: 'u-9',
        entity: { Account: 'nv01', zt: '1' },
      }),
    );
    expect(edited.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('enrich quyền lỗi khi tạo mới -> 502 fail-closed; backend seed không tin userId/staffId/dept client', async () => {
    resolveAdminMock.mockRejectedValue(new Error('BaseAPI down'));
    const res = await baseBffPost(reqWithOperator(createBody));
    expect(res.status).toBe(502);
    expect(callBaseMock).not.toHaveBeenCalled();

    const repoRoot = resolve(__dirname, '../../../../..');
    const backend = readFileSync(
      resolve(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
      ),
      'utf8',
    );
    const seed = backend.slice(
      backend.indexOf('private string SeedOperatorContext'),
      backend.indexOf('protected static string Org'),
    );
    expect(seed).not.toContain('req.userId');
    expect(seed).not.toContain('req.staffId');
    expect(seed).not.toContain('req.deptCode');
    expect(seed).not.toContain('req.deptName');
  });
});
