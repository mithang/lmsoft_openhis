import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  csvForSelection,
  fetchUserOptions,
  fetchUserRelation,
  needsClearConfirm,
  PHARMACY_ID_SEPARATOR,
  saveUserRelation,
  selectionFromTreeRows,
  USER_RELATION_SPECS,
  userOptionsFromPaged,
  type UserOption,
  type UserRelationsFetch,
} from '@/app/to-chuc/nguoi-dung/user-relations';

/**
 * dot-2403 (review vòng 10, A216/A213/A353/A338/A343/A354/A347/A352
 * + X-27): quan hệ người dùng — Nhân viên liên quan / Nhà thuốc liên
 * quan / Vai trò liên quan.
 * Gốc Web MVC User/Index.cshtml: btn_correlation mở
 * /Staff/Selector?from=userrelatioinstaff&keyValue=Id,
 * btn_correlationPharmacy mở /User/CorrelationPharmacy?keyValue=Id,
 * btn_roles (chưa chọn dòng -> "Vui lòng chọn một bản ghi";
 * OrganizeId dòng rỗng -> "Vui lòng gán nhân viên cho người dùng
 * trước") mở /User/Roles?keyValue=Id&orgId=OrganizeId.
 * - Staff/Selector: treeview /Staff/GetStaffSelecotrTree
 *   {from=userrelatioinstaff, keyValue} cây cơ sở > khoa > nhân viên
 *   (nhân viên showcheck, id=Staff.Id, text=Name, value=gh,
 *   checkstate=1 khi đã liên kết Sys_UserStaff) -> callback
 *   staffTreeCallback POST /User/submitUserStaff?userId
 *   {staffIds: csv id}; repo xóa hết rồi chèn lại, nhân viên đã gán
 *   user khác -> "Nhân viên hệ thống bị gán trùng".
 * - CorrelationPharmacy: treeview /User/GetPharmacyTree?keyValue
 *   (cơ sở showcheck=false; nhà thuốc showcheck, id=OrganizeId +
 *   "a88123jkjfwe13120j" + yfbmCode, text=yfbmmc, value=null,
 *   checkstate theo Sys_UserYfbm) -> POST /User/submitUserYfbm?userId
 *   {yfbmCode: csv id composite}; repo tách separator, id sai dạng
 *   bị bỏ qua lặng nên client phải fail-closed trước khi gửi.
 * - Roles: treeview /Role/GetRoleList?organizeId {userId} (Node
 *   id=Role.Id, text=Name, value=Code, checkstate=Count
 *   Sys_UserRole) -> POST /User/UpdateUserRole?keyValue
 *   {organizeId, roleList: csv id}. HOSP.API Role_GetRoleList/
 *   User_UpdateUserRole lấy tổ chức từ session (Org(r)), BFF sanitize
 *   bỏ organizeId client khai — giữ gate OrganizeId của dòng như gốc.
 * Allowlist BFF /api/base đã có cả 6 action; ghi chỉ khi bấm lưu.
 */

const SEP = 'a88123jkjfwe13120j';

const user: UserOption = {
  id: 'user-1',
  account: '000000',
  name: 'Quản trị bệnh viện',
  gh: '000000',
  organizeId: 'org-1',
  organizeName: 'Bệnh viện',
  departmentName: 'Ban giám đốc',
};

function node(over: Record<string, unknown>): Record<string, unknown> {
  return {
    id: 'x',
    text: 'X',
    value: null,
    parentId: null,
    isexpand: true,
    complete: true,
    showcheck: true,
    checkstate: 0,
    hasChildren: false,
    img: null,
    Ex1: null,
    Code: null,
    Ex3: null,
    ...over,
  };
}

const roleRows = [
  node({ id: 'role-admin', text: 'Quản trị', value: 'ADMIN', checkstate: 1 }),
  node({ id: 'role-doc', text: 'Bác sĩ', value: 'BS', checkstate: 0 }),
  node({ id: 'role-nurse', text: 'Điều dưỡng', value: null, checkstate: 2 }),
];

const pharmacyRows = [
  node({
    id: `org-1${SEP}YF01`,
    text: 'Nhà thuốc ngoại trú',
    parentId: 'org-1',
    checkstate: 1,
  }),
  node({
    id: `org-1${SEP}YF02`,
    text: 'Kho dược nội trú',
    parentId: 'org-1',
    checkstate: 0,
  }),
  node({
    id: 'org-1',
    text: 'Bệnh viện',
    value: 'BV01',
    showcheck: false,
    hasChildren: true,
  }),
];

const staffRows = [
  node({
    id: 'staff-1',
    text: 'Nguyễn Văn A',
    value: 'NV001',
    parentId: 'dept-1',
    checkstate: 1,
  }),
  node({
    id: 'staff-2',
    text: 'Trần Thị B',
    value: 'NV002',
    parentId: 'dept-1',
    checkstate: 0,
  }),
  node({
    id: 'dept-1',
    text: 'Khoa Nội',
    value: 'KNOI',
    parentId: 'org-1',
    showcheck: false,
    hasChildren: true,
  }),
  node({
    id: 'org-1',
    text: 'Bệnh viện',
    value: 'BV01',
    showcheck: false,
    hasChildren: true,
  }),
];

describe('dot2403 spec gốc', () => {
  it('3 quan hệ đúng read/write action + field payload gốc', () => {
    expect(PHARMACY_ID_SEPARATOR).toBe(SEP);
    expect(USER_RELATION_SPECS.role).toMatchObject({
      readAction: 'Role_GetRoleList',
      writeAction: 'User_UpdateUserRole',
      listField: 'roleList',
    });
    expect(USER_RELATION_SPECS.pharmacy).toMatchObject({
      readAction: 'User_GetPharmacyTree',
      writeAction: 'User_SubmitUserYfbm',
      listField: 'yfbmCode',
    });
    expect(USER_RELATION_SPECS.staff).toMatchObject({
      readAction: 'Staff_GetStaffSelecotrTree',
      writeAction: 'User_SubmitUserStaff',
      listField: 'staffIds',
    });
  });
});

describe('dot2403 selectionFromTreeRows', () => {
  it('role: phẳng, sub=Code, selected theo checkstate>0', () => {
    const sel = selectionFromTreeRows(roleRows, 'role');
    expect(sel.options).toEqual([
      { code: 'role-admin', name: 'Quản trị', sub: 'ADMIN', group: '' },
      { code: 'role-doc', name: 'Bác sĩ', sub: 'BS', group: '' },
      { code: 'role-nurse', name: 'Điều dưỡng', sub: '', group: '' },
    ]);
    expect(sel.selected).toEqual(['role-admin', 'role-nurse']);
  });

  it('pharmacy: chỉ node showcheck, code composite nguyên văn, sub=yfbmCode, group=cơ sở', () => {
    const sel = selectionFromTreeRows(pharmacyRows, 'pharmacy');
    expect(sel.options).toEqual([
      {
        code: `org-1${SEP}YF01`,
        name: 'Nhà thuốc ngoại trú',
        sub: 'YF01',
        group: 'Bệnh viện',
      },
      {
        code: `org-1${SEP}YF02`,
        name: 'Kho dược nội trú',
        sub: 'YF02',
        group: 'Bệnh viện',
      },
    ]);
    expect(sel.selected).toEqual([`org-1${SEP}YF01`]);
  });

  it('staff: sub=gh, group=cơ sở > khoa', () => {
    const sel = selectionFromTreeRows(staffRows, 'staff');
    expect(sel.options).toEqual([
      {
        code: 'staff-1',
        name: 'Nguyễn Văn A',
        sub: 'NV001',
        group: 'Bệnh viện > Khoa Nội',
      },
      {
        code: 'staff-2',
        name: 'Trần Thị B',
        sub: 'NV002',
        group: 'Bệnh viện > Khoa Nội',
      },
    ]);
    expect(sel.selected).toEqual(['staff-1']);
  });

  it('rỗng thật giữ nguyên (chưa có dữ liệu hiệu lực)', () => {
    expect(selectionFromTreeRows([], 'role')).toEqual({ options: [], selected: [] });
    expect(selectionFromTreeRows([], 'staff')).toEqual({ options: [], selected: [] });
  });

  it.each([
    ['data không mảng', { rows: roleRows }, 'role'],
    ['dòng không object', [null], 'role'],
    ['thiếu id', [node({ id: ' ', text: 'A' })], 'role'],
    ['thiếu text', [node({ id: 'r1', text: '' })], 'role'],
    ['checkstate âm', [node({ id: 'r1', checkstate: -1 })], 'role'],
    ['checkstate lẻ', [node({ id: 'r1', checkstate: 0.5 })], 'role'],
    ['checkstate bool', [node({ id: 'r1', checkstate: true })], 'role'],
    ['showcheck không bool', [node({ id: 'r1', showcheck: 'true' })], 'role'],
    ['role showcheck=false', [node({ id: 'r1', showcheck: false })], 'role'],
    ['value không chuỗi', [node({ id: 'r1', value: 123 })], 'role'],
    ['trùng id', [node({ id: 'r1' }), node({ id: 'r1', text: 'B' })], 'role'],
    [
      'node cha checkstate>0',
      [node({ id: 'org-1', showcheck: false, checkstate: 1 })],
      'pharmacy',
    ],
    [
      'pharmacy id thiếu separator',
      [
        node({ id: 'YF01', parentId: 'org-1', checkstate: 1 }),
        node({ id: 'org-1', showcheck: false }),
      ],
      'pharmacy',
    ],
    [
      'pharmacy id separator 2 lần',
      [
        node({ id: `org-1${SEP}YF${SEP}01`, parentId: 'org-1' }),
        node({ id: 'org-1', showcheck: false }),
      ],
      'pharmacy',
    ],
    [
      'pharmacy parent lệch organizeId trong id',
      [
        node({ id: `org-2${SEP}YF01`, parentId: 'org-1' }),
        node({ id: 'org-1', showcheck: false }),
      ],
      'pharmacy',
    ],
    [
      'staff parent không tồn tại',
      [node({ id: 'staff-1', value: 'NV001', parentId: 'dept-x' })],
      'staff',
    ],
    [
      'staff parent là node showcheck',
      [
        node({ id: 'staff-1', value: 'NV001', parentId: 'staff-2' }),
        node({ id: 'staff-2', value: 'NV002', parentId: null }),
      ],
      'staff',
    ],
  ] as const)('fail-closed: %s', (_label, data, kind) => {
    expect(() => selectionFromTreeRows(data, kind)).toThrow();
  });
});

describe('dot2403 userOptionsFromPaged', () => {
  it('paged User_GetGridJson -> option + records, giữ OrganizeId cho gate vai trò', () => {
    const out = userOptionsFromPaged({
      rows: [
        {
          Id: 'user-1',
          Account: '000000',
          Name: 'Quản trị',
          gh: '000000',
          OrganizeId: 'org-1',
          OrganizeName: 'Bệnh viện',
          DepartmentName: 'Ban giám đốc',
        },
        { Id: 'user-2', Account: 'bs01', Name: '', gh: null, OrganizeId: null },
      ],
      // dot-2412: total = tổng trang, records = tổng bản ghi (Paged gốc).
      total: 1,
      page: 1,
      records: 2,
    });
    expect(out.records).toBe(2);
    expect(out.options[0]).toEqual({
      id: 'user-1',
      account: '000000',
      name: 'Quản trị',
      gh: '000000',
      organizeId: 'org-1',
      organizeName: 'Bệnh viện',
      departmentName: 'Ban giám đốc',
    });
    expect(out.options[1].name).toBe('bs01');
    expect(out.options[1].organizeId).toBe('');
  });

  it.each([
    ['không object', []],
    ['rows không mảng', { rows: {}, total: 0, page: 1, records: 0 }],
    ['total hỏng', { rows: [], total: 'x', page: 1, records: 0 }],
    ['records < rows', { rows: [{ Id: 'u1' }], total: 1, page: 1, records: 0 }],
    ['dòng thiếu Id', { rows: [{ Account: 'a' }], total: 1, page: 1, records: 1 }],
  ])('fail-closed: %s', (_label, data) => {
    expect(() => userOptionsFromPaged(data)).toThrow();
  });
});

describe('dot2403 csv + clear confirm', () => {
  it('csv theo thứ tự hiển thị, bỏ lạ/trùng, rỗng = xóa hết', () => {
    const sel = selectionFromTreeRows(pharmacyRows, 'pharmacy');
    expect(
      csvForSelection(sel.options, [`org-1${SEP}YF02`, `org-1${SEP}YF01`, 'la']),
    ).toBe(`org-1${SEP}YF01,org-1${SEP}YF02`);
    expect(csvForSelection(sel.options, [])).toBe('');
    expect(needsClearConfirm(['a'], [])).toBe(true);
    expect(needsClearConfirm([], [])).toBe(false);
    expect(needsClearConfirm(['a'], ['b'])).toBe(false);
  });
});

function mockFetch(data: unknown) {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data }),
  })) as unknown as UserRelationsFetch & ReturnType<typeof vi.fn>;
}

describe('dot2403 fetch/save đúng contract BFF', () => {
  it('fetchUserOptions: User_GetGridJson page1/rows500 + keyword', async () => {
    const fetchFn = mockFetch({
      rows: [{ Id: 'u1', Account: 'a' }],
      total: 1,
      page: 1,
      records: 1,
    });
    const out = await fetchUserOptions(fetchFn, ' bs ');
    expect(out.options).toHaveLength(1);
    const url = String(fetchFn.mock.calls[0][0]);
    expect(url).toContain('action=User_GetGridJson');
    expect(url).toContain('page=1');
    expect(url).toContain('rows=500');
    expect(url).toContain('keyword=bs');
  });

  it('fetch role: Role_GetRoleList&userId; user chưa gán nhân viên (OrganizeId rỗng) chặn trước fetch như btn_roles gốc', async () => {
    const fetchFn = mockFetch(roleRows);
    const sel = await fetchUserRelation(fetchFn, 'role', user);
    expect(sel.selected).toEqual(['role-admin', 'role-nurse']);
    expect(String(fetchFn.mock.calls[0][0])).toContain(
      'action=Role_GetRoleList&userId=user-1',
    );
    const fetchFn2 = mockFetch(roleRows);
    await expect(
      fetchUserRelation(fetchFn2, 'role', { ...user, organizeId: '' }),
    ).rejects.toThrow('Vui lòng gán nhân viên cho người dùng trước');
    expect(fetchFn2).not.toHaveBeenCalled();
  });

  it('fetch pharmacy: User_GetPharmacyTree&keyValue; staff: Staff_GetStaffSelecotrTree&from=userrelatioinstaff&keyValue', async () => {
    const f1 = mockFetch(pharmacyRows);
    await fetchUserRelation(f1, 'pharmacy', user);
    expect(String(f1.mock.calls[0][0])).toContain(
      'action=User_GetPharmacyTree&keyValue=user-1',
    );
    const f2 = mockFetch(staffRows);
    await fetchUserRelation(f2, 'staff', user);
    const url = String(f2.mock.calls[0][0]);
    expect(url).toContain('action=Staff_GetStaffSelecotrTree');
    expect(url).toContain('from=userrelatioinstaff');
    expect(url).toContain('keyValue=user-1');
  });

  it('chưa chọn người dùng: fetch/save đều chặn, không gọi mạng', async () => {
    const fetchFn = mockFetch([]);
    await expect(
      fetchUserRelation(fetchFn, 'staff', { ...user, id: ' ' }),
    ).rejects.toThrow('Vui lòng chọn một bản ghi');
    await expect(
      saveUserRelation(fetchFn, 'staff', { ...user, id: '' }, [], []),
    ).rejects.toThrow('Vui lòng chọn một bản ghi');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('save role/pharmacy/staff đúng payload gốc, csv rỗng = xóa hết', async () => {
    const cases = [
      [
        'role',
        selectionFromTreeRows(roleRows, 'role').options,
        ['role-doc'],
        { action: 'User_UpdateUserRole', keyValue: 'user-1', roleList: 'role-doc' },
      ],
      [
        'pharmacy',
        selectionFromTreeRows(pharmacyRows, 'pharmacy').options,
        [],
        { action: 'User_SubmitUserYfbm', userId: 'user-1', yfbmCode: '' },
      ],
      [
        'staff',
        selectionFromTreeRows(staffRows, 'staff').options,
        ['staff-2', 'staff-1'],
        {
          action: 'User_SubmitUserStaff',
          userId: 'user-1',
          staffIds: 'staff-1,staff-2',
        },
      ],
    ] as const;
    for (const [kind, options, selected, body] of cases) {
      const fetchFn = mockFetch({ message: 'Thao tác thành công' });
      const csv = await saveUserRelation(fetchFn, kind, user, options, selected);
      expect(csv).toBe(Object.values(body)[2]);
      const init = fetchFn.mock.calls[0][1] as { method: string; body: string };
      expect(init.method).toBe('POST');
      expect(JSON.parse(init.body)).toEqual(body);
    }
  });

  it('save role khi OrganizeId rỗng chặn trước fetch', async () => {
    const fetchFn = mockFetch({ message: 'x' });
    await expect(
      saveUserRelation(fetchFn, 'role', { ...user, organizeId: '' }, [], []),
    ).rejects.toThrow('Vui lòng gán nhân viên cho người dùng trước');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('BFF lỗi (vd nhân viên gán trùng) ném nguyên message backend', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({ ok: false, error: 'Nhân viên hệ thống bị gán trùng' }),
    })) as unknown as UserRelationsFetch;
    await expect(
      saveUserRelation(fetchFn, 'staff', user, [], []),
    ).rejects.toThrow('Nhân viên hệ thống bị gán trùng');
  });
});

describe('dot2403 UI wiring tĩnh', () => {
  const root = join(process.cwd(), 'src/app/to-chuc/nguoi-dung');
  it('page render UserRelationsClient, panel có 3 mục + khóa lưu khi chưa nạp/rỗng', () => {
    const page = readFileSync(join(root, 'page.tsx'), 'utf8');
    expect(page).toContain('<UserRelationsClient />');
    const client = readFileSync(join(root, 'UserRelationsClient.tsx'), 'utf8');
    expect(client).toContain('Nhân viên liên quan');
    expect(client).toContain('Nhà thuốc liên quan');
    expect(client).toContain('Vai trò liên quan');
    expect(client).toContain('needsClearConfirm');
    expect(client).toContain('user-relation-');
  });
});
