import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// Parent fix r81: test không phụ thuộc .env.local của worktree.
beforeAll(() => { vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001'); });

/**
 * dot-2540 (review81 X-08, residual dot-2405): hai đường BFF còn fallback
 * org demo cứng âm thầm khi session thiếu OrganizeId —
 * lib/staff.ts resolveStaffOrganizeId (nhân viên) và lib/baseapi.ts
 * svcOrganizeId (tổ chức/khoa/người dùng/menu/ứng dụng trang chủ).
 * Gốc MVC: FrameworkAuthorizationFilter.cs:107 đặt
 * IDENTITY_ORGANIZEID = operatorModel?.OrganizeId ?? "" — không có org
 * demo dự phòng. Nay thiếu/trắng org = fail-closed ApiError 403
 * NO_ORGANIZE trước mọi upstream/token; route dữ liệu (menu,
 * to-chuc/nhan-vien) trả 403 kind NO_ORGANIZE. Có org giữ nguyên:
 * ưu tiên topOrganizeId, thiếu top thì organizeId.
 */

const mocks = vi.hoisted(() => ({
  getHisDoctor: vi.fn(async (_organizeId?: string) => { void _organizeId; return [] as unknown[]; }),
  getServiceToken: vi.fn(async (_organizeId?: string | null) => { void _organizeId; return 'svc-token'; }),
  apiPost: vi.fn(async (...args: unknown[]) => { void args; return [] as unknown; }),
  operator: { current: null as Record<string, unknown> | null },
}));

vi.mock('@/lib/manage-api', () => ({
  getHisDoctor: mocks.getHisDoctor,
}));
vi.mock('@/lib/user-token', () => ({
  getServiceToken: mocks.getServiceToken,
}));
vi.mock('@/lib/catalog', () => ({
  fetchSysItems: vi.fn(async () => []),
}));
vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: vi.fn(async () =>
    mocks.operator.current ? { operator: mocks.operator.current } : null,
  ),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: unknown) => res,
}));
vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    constructor(message: string, opts: { code: number | string; status?: number }) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
    }
  }
  class ApiClient {
    post(...args: unknown[]) {
      return mocks.apiPost(...args);
    }
  }
  return { ApiError, ApiClient };
});

import { ApiError } from '@his-next/api-client';
import { getDepartList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireSessionOrganizeId } from '@/lib/org-scope';
import { fetchStaffList, resolveStaffOrganizeId, staffError } from '@/lib/staff';
import { GET as menuGet } from '@/app/api/menu/route';
import { GET as nhanVienGet } from '@/app/api/to-chuc/nhan-vien/route';

const noOrg = { userId: 'u-noorg', userCode: '000001', userName: 'Khong co so' };
const blankOrg = { ...noOrg, topOrganizeId: '   ', organizeId: '' };
const withOrg = {
  userId: 'u-1',
  userCode: '000000',
  userName: 'Quan tri',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
  roleIdList: ['role-1'],
};

afterEach(() => {
  mocks.getHisDoctor.mockClear();
  mocks.getServiceToken.mockClear();
  mocks.apiPost.mockClear();
  mocks.apiPost.mockResolvedValue([]);
  mocks.operator.current = null;
});

function expectNoOrganize(e: unknown) {
  expect(e).toBeInstanceOf(ApiError);
  expect((e as ApiError).code).toBe('NO_ORGANIZE');
  expect((e as ApiError).status).toBe(403);
}

describe('dot2540 X-08 requireSessionOrganizeId (org-scope)', () => {
  it('có org: ưu tiên top, thiếu top dùng organize, trim khoảng trắng', () => {
    expect(requireSessionOrganizeId(withOrg as never)).toBe('org-top');
    expect(requireSessionOrganizeId({ organizeId: ' org-sub ' } as never)).toBe('org-sub');
    expect(requireSessionOrganizeId({ topOrganizeId: ' ', organizeId: 'org-sub' } as never)).toBe('org-sub');
    expect(requireSessionOrganizeId(withOrg as never, 'organize')).toBe('org-sub');
  });

  it('thiếu/trắng org: throw ApiError 403 NO_ORGANIZE, không bịa org demo', () => {
    for (const op of [noOrg, blankOrg, { topOrganizeId: null, organizeId: null }]) {
      try {
        requireSessionOrganizeId(op as never);
        expect.unreachable('phải throw NO_ORGANIZE');
      } catch (e) {
        expectNoOrganize(e);
      }
    }
  });
});

describe('dot2540 X-08 staff (lib/staff.ts)', () => {
  it('resolveStaffOrganizeId thiếu/trắng org throw 403 NO_ORGANIZE', () => {
    expect(resolveStaffOrganizeId(withOrg as never)).toBe('org-top');
    expect(() => resolveStaffOrganizeId(noOrg as never)).toThrowError(
      expect.objectContaining({ code: 'NO_ORGANIZE', status: 403 }),
    );
    expect(() => resolveStaffOrganizeId(blankOrg as never)).toThrowError(
      expect.objectContaining({ code: 'NO_ORGANIZE', status: 403 }),
    );
  });

  it('fetchStaffList thiếu org reject trước upstream; có org gọi đúng org session', async () => {
    await expect(fetchStaffList(noOrg as never, '')).rejects.toMatchObject({
      code: 'NO_ORGANIZE',
      status: 403,
    });
    expect(mocks.getHisDoctor).not.toHaveBeenCalled();

    await fetchStaffList({ organizeId: 'org-sub' } as never, '');
    expect(mocks.getHisDoctor).toHaveBeenCalledTimes(1);
    expect(mocks.getHisDoctor).toHaveBeenCalledWith('org-sub');
  });

  it('staffError map NO_ORGANIZE -> 403 kind NO_ORGANIZE (không 502)', async () => {
    const err = new ApiError('thiếu cơ sở', { code: 'NO_ORGANIZE', status: 403 });
    const res = staffError(err);
    expect(res.status).toBe(403);
    expect((await res.json()).kind).toBe('NO_ORGANIZE');
  });

  it('GET /api/to-chuc/nhan-vien thiếu org -> 403 NO_ORGANIZE, không upstream', async () => {
    mocks.operator.current = noOrg;
    const res = await nhanVienGet(new NextRequest('http://127.0.0.1/api/to-chuc/nhan-vien'));
    expect(res.status).toBe(403);
    expect((await res.json()).kind).toBe('NO_ORGANIZE');
    expect(mocks.getHisDoctor).not.toHaveBeenCalled();
  });
});

describe('dot2540 X-08 baseapi svc (lib/baseapi.ts)', () => {
  it('5 hàm svc thiếu/trắng/null org reject 403 NO_ORGANIZE, không xin token/không upstream', async () => {
    const calls: Array<() => Promise<unknown>> = [
      () => getOrgList(noOrg),
      () => getDepartList(blankOrg),
      () => getSysUserPage(1, 1, undefined, noOrg),
      () => getMenuList(noOrg),
      () => getRegAppList(null),
      () => getOrgList(undefined),
    ];
    for (const call of calls) {
      await expect(call()).rejects.toMatchObject({ code: 'NO_ORGANIZE', status: 403 });
    }
    expect(mocks.getServiceToken).not.toHaveBeenCalled();
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });

  it('có org: envelope + token dùng org session (top ưu tiên, trim), không org demo', async () => {
    await getOrgList({ topOrganizeId: ' org-top ', organizeId: 'org-sub' });
    expect(mocks.getServiceToken).toHaveBeenCalledWith('org-top');
    const envelope = mocks.apiPost.mock.calls[0]?.[1] as { OrganizeId?: string };
    expect(envelope.OrganizeId).toBe('org-top');

    mocks.getServiceToken.mockClear();
    mocks.apiPost.mockClear();
    await getDepartList({ organizeId: 'org-sub' });
    expect(mocks.getServiceToken).toHaveBeenCalledWith('org-sub');
    expect((mocks.apiPost.mock.calls[0]?.[1] as { OrganizeId?: string }).OrganizeId).toBe('org-sub');
  });

  it('GET /api/menu thiếu org -> 403 NO_ORGANIZE (không 502), không upstream', async () => {
    mocks.operator.current = noOrg;
    const res = await menuGet(new NextRequest('http://127.0.0.1/api/menu'));
    expect(res.status).toBe(403);
    expect((await res.json()).kind).toBe('NO_ORGANIZE');
    expect(mocks.getServiceToken).not.toHaveBeenCalled();
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });

  it('GET /api/menu có org giữ nguyên 200', async () => {
    mocks.operator.current = withOrg;
    const res = await menuGet(new NextRequest('http://127.0.0.1/api/menu'));
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });
});

describe('dot2540 X-08 quét tĩnh fallback org demo', () => {
  it('staff/baseapi/manage-api/org-scope không còn DEMO_ORGANIZE_ID hay GUID demo cứng', () => {
    const root = resolve(__dirname, '../../src');
    for (const f of ['lib/staff.ts', 'lib/baseapi.ts', 'lib/manage-api.ts', 'lib/org-scope.ts']) {
      const src = readFileSync(resolve(root, f), 'utf8');
      expect(src, f).not.toContain('DEMO_ORGANIZE_ID');
      expect(src, f).not.toContain('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    }
  });
});
