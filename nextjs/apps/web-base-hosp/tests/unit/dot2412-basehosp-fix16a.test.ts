import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2412 (fix16a, residual verify389 web-base-hosp):
 * (1) nguoi-dung select rỗng fail-closed: userOptionsFromPaged đọc
 *     `total` (tổng TRANG, Pagination gốc) như tổng bản ghi và kiểm
 *     total < rows.length -> demo 8 user rows=500 trả total=1,
 *     records=8 nên ném MALFORMED (đúng lỗi staff dot-2408). Spec
 *     gốc: UserController.GetGridJson + HOSP.API User_GetGridJson
 *     Paged() {rows,total=trang,page,records=bản ghi}.
 * (2) staff select thiếu: Staff/Index gốc có DDL cơ sở
 *     (_OrganizeIdDDLToolbarSearchView -> Organize/
 *     GetChildTreeSelectJson, cây con của org quyền; admin =
 *     Top_OrganizeId) và lưới lọc theo OrganizeId đã chọn. Next
 *     thiếu DDL nên select khóa ở org phiên (top) — chỉ 2/6 nhân
 *     viên demo. Nay panel quan hệ có chọn cơ sở như DDL gốc, BFF
 *     chỉ cho Staff_GetGridJson đọc org thuộc cây con của org
 *     phiên (validate upstream), ghi vẫn org phiên.
 * (3) overflow mobile 26px /to-chuc/nhan-vien: select min-w-64 +
 *     bề rộng nội tại theo option dài nhất ("xzadmin — ... (Khoa
 *     Noi)") vượt khung 390px. Select/input phải w-full max-w-full
 *     min-w-0 trong khung flex min-w-0 (cả nguoi-dung, cùng mẫu —
 *     sau khi sửa (1) option dài sẽ tràn tương tự).
 */

const callBaseMock = vi.fn(async (action: string) => {
  if (action === 'Organize_GetChildTreeSelectJson') {
    return [
      { id: 'org-top', text: 'Tập đoàn', parentId: null },
      { id: 'org-hosp', text: 'Bệnh viện', parentId: 'org-top' },
    ];
  }
  return { rows: [], total: 0, page: 1, records: 0 };
});
vi.mock('@/lib/base-api', () => ({
  callBase: (...args: unknown[]) => callBaseMock(...(args as [string])),
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    userName: op.userName ?? '',
  }),
}));

import {
  fetchUserOptions,
  userOptionsFromPaged,
  type UserRelationsFetch,
} from '@/app/to-chuc/nguoi-dung/user-relations';
import {
  defaultOrganizeId,
  fetchOrganizeOptions,
  fetchStaffOptions,
  organizeOptionsFromRows,
  type StaffRelationsFetch,
} from '@/app/to-chuc/nhan-vien/staff-relations';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

afterEach(() => {
  callBaseMock.mockClear();
});

describe('dot2412 (1) userOptionsFromPaged đúng spec Paged()', () => {
  it('demo 8 user rows=500: total=1 trang, records=8 -> 8 option', () => {
    const rows = Array.from({ length: 8 }, (_, i) => ({
      Id: `user-${i + 1}`,
      Account: `acc${i + 1}`,
      Name: `Người dùng ${i + 1}`,
      OrganizeId: 'org-hosp',
    }));
    const out = userOptionsFromPaged({ rows, total: 1, page: 1, records: 8 });
    expect(out.options).toHaveLength(8);
    expect(out.records).toBe(8);
    expect(out.options[0].organizeId).toBe('org-hosp');
  });

  it('records > rows (cắt ở 500) giữ records cho cảnh báo; rỗng thật 0/0 hợp lệ', () => {
    const out = userOptionsFromPaged({
      rows: [{ Id: 'u1', Account: 'a' }],
      total: 2,
      page: 1,
      records: 600,
    });
    expect(out.records).toBe(600);
    expect(
      userOptionsFromPaged({ rows: [], total: 0, page: 1, records: 0 }),
    ).toEqual({ options: [], records: 0 });
  });

  it.each([
    ['thiếu records', { rows: [], total: 0, page: 1 }],
    ['thiếu page', { rows: [], total: 0, records: 0 }],
    ['records < rows', { rows: [{ Id: 'u1' }], total: 1, page: 1, records: 0 }],
    ['total=0 cạnh records>0', { rows: [], total: 0, page: 1, records: 3 }],
    ['records=0 cạnh total>0', { rows: [], total: 1, page: 1, records: 0 }],
    ['records chuỗi', { rows: [], total: 0, page: 1, records: '0' }],
    ['total lẻ', { rows: [], total: 0.5, page: 1, records: 0 }],
    ['page=0', { rows: [], total: 0, page: 0, records: 0 }],
    ['dòng thiếu Id', { rows: [{ Account: 'a' }], total: 1, page: 1, records: 1 }],
  ])('fail-closed: %s', (_label, data) => {
    expect(() => userOptionsFromPaged(data)).toThrow();
  });

  it('fetchUserOptions nạp đủ payload demo qua BFF mock', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        data: {
          rows: [
            { Id: 'u1', Account: '000000', Name: 'Quản trị' },
            { Id: 'u2', Account: 'xzadmin', Name: 'Demo' },
          ],
          total: 1,
          page: 1,
          records: 2,
        },
      }),
    })) as unknown as UserRelationsFetch;
    const out = await fetchUserOptions(fetchFn);
    expect(out.options.map((o) => o.account)).toEqual(['000000', 'xzadmin']);
    expect(out.records).toBe(2);
  });
});

describe('dot2412 (2) chọn cơ sở cho staff select như DDL gốc', () => {
  const orgRows = [
    { id: 'org-top', text: 'Tập đoàn', parentId: null },
    { id: 'org-hosp', text: 'Bệnh viện', parentId: 'org-top' },
    { id: 'org-clinic', text: 'Phòng khám', parentId: 'org-hosp' },
  ];

  it('organizeOptionsFromRows: Node cây con -> option, mặc định gốc cây (org quyền)', () => {
    const options = organizeOptionsFromRows(orgRows);
    expect(options).toEqual([
      { id: 'org-top', name: 'Tập đoàn', parentId: '' },
      { id: 'org-hosp', name: 'Bệnh viện', parentId: 'org-top' },
      { id: 'org-clinic', name: 'Phòng khám', parentId: 'org-hosp' },
    ]);
    expect(defaultOrganizeId(options)).toBe('org-top');
    expect(defaultOrganizeId([])).toBe('');
  });

  it.each([
    ['không mảng', {}],
    ['dòng thiếu id', [{ text: 'X', parentId: null }]],
    ['dòng thiếu text', [{ id: 'org-1', parentId: null }]],
    ['parentId số', [{ id: 'org-1', text: 'X', parentId: 3 }]],
  ])('fail-closed org: %s', (_label, data) => {
    expect(() => organizeOptionsFromRows(data)).toThrow();
  });

  it('fetchOrganizeOptions gọi Organize_GetChildTreeSelectJson; fetchStaffOptions kèm scopeOrganizeId', async () => {
    const orgFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: orgRows }),
    })) as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
    const orgs = await fetchOrganizeOptions(orgFetch);
    expect(orgs).toHaveLength(3);
    expect(String(orgFetch.mock.calls[0][0])).toContain(
      'action=Organize_GetChildTreeSelectJson',
    );

    const staffFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        data: { rows: [{ Id: 's1', gh: 'bacsi', Name: 'Bac si Demo' }], total: 1, page: 1, records: 1 },
      }),
    })) as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
    const out = await fetchStaffOptions(staffFetch, '', 'org-hosp');
    expect(out.options[0].gh).toBe('bacsi');
    const url = String(staffFetch.mock.calls[0][0]);
    expect(url).toContain('action=Staff_GetGridJson');
    expect(url).toContain('scopeOrganizeId=org-hosp');

    const plainFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        data: { rows: [], total: 0, page: 1, records: 0 },
      }),
    })) as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
    await fetchStaffOptions(plainFetch, '');
    expect(String(plainFetch.mock.calls[0][0])).not.toContain('scopeOrganizeId');
  });

  function getWithSession(query: string): Promise<Response> {
    const { id } = createSession({
      userId: 'u-1',
      userCode: '000000',
      userName: 'Quan tri',
      topOrganizeId: 'org-top',
    } as never);
    return baseBffGet(
      new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
  }

  it('BFF: Staff_GetGridJson scope org con hợp lệ -> envelope org con, marker không lên upstream', async () => {
    const res = await getWithSession(
      'action=Staff_GetGridJson&page=1&rows=500&scopeOrganizeId=org-hosp',
    );
    expect(res.status).toBe(200);
    const calls = callBaseMock.mock.calls as unknown as Array<
      [string, Record<string, unknown>, { organizeId: string }, string]
    >;
    expect(calls.map((c) => c[0])).toEqual([
      'Organize_GetChildTreeSelectJson',
      'Staff_GetGridJson',
    ]);
    expect(calls[1][2].organizeId).toBe('org-hosp');
    expect(calls[1][1]).not.toHaveProperty('scopeOrganizeId');
  });

  it('BFF: scope org ngoài cây con -> 403, không gọi lưới nhân viên', async () => {
    const res = await getWithSession(
      'action=Staff_GetGridJson&page=1&rows=500&scopeOrganizeId=org-la',
    );
    expect(res.status).toBe(403);
    const actions = (callBaseMock.mock.calls as unknown as Array<[string]>).map(
      (c) => c[0],
    );
    expect(actions).toEqual(['Organize_GetChildTreeSelectJson']);
  });

  it('BFF: action khác kèm scopeOrganizeId -> bỏ marker, vẫn org phiên', async () => {
    const res = await getWithSession(
      'action=User_GetGridJson&page=1&rows=500&scopeOrganizeId=org-hosp',
    );
    expect(res.status).toBe(200);
    const calls = callBaseMock.mock.calls as unknown as Array<
      [string, Record<string, unknown>, { organizeId: string }, string]
    >;
    expect(calls.map((c) => c[0])).toEqual(['User_GetGridJson']);
    expect(calls[0][2].organizeId).toBe('org-top');
    expect(calls[0][1]).not.toHaveProperty('scopeOrganizeId');
  });
});

describe('dot2412 (3) overflow mobile: select/input không vượt khung', () => {
  const root = resolve(__dirname, '../../src');
  const staffClient = readFileSync(
    resolve(root, 'app/to-chuc/nhan-vien/StaffRelationsClient.tsx'),
    'utf8',
  );
  const userClient = readFileSync(
    resolve(root, 'app/to-chuc/nguoi-dung/UserRelationsClient.tsx'),
    'utf8',
  );

  it.each([
    ['StaffRelationsClient', staffClient],
    ['UserRelationsClient', userClient],
  ])('%s: không còn min-w-64/min-w-48 nội tại, select+input w-full max-w-full min-w-0', (_label, src) => {
    expect(src).not.toContain('min-w-64');
    expect(src).not.toContain('min-w-48');
    expect(src).toContain('w-full max-w-full min-w-0');
    expect(src).toContain('min-w-0 flex-1 basis-64');
  });

  it('StaffRelationsClient có chọn cơ sở (DDL gốc) nạp lại nhân viên theo cơ sở', () => {
    expect(staffClient).toContain('staff-relations-organize');
    expect(staffClient).toContain('fetchOrganizeOptions');
    expect(staffClient).toContain('Cơ sở');
  });
});
