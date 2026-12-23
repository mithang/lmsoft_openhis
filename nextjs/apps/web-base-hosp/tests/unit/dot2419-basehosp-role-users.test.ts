import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildRoleUserList,
  fetchRoleUsers,
  needsClearRoleUsersConfirm,
  roleUsersBlockReason,
  roleUserSelectionFromTreeRows,
  saveRoleUsers,
  type RoleUsersFetch,
} from '@/lib/role-users';

/**
 * dot-2419 (review vòng 19, A203/X-27/D4): "Người dùng vai trò" gốc
 * Views/Role/Index.cshtml btn_users mở User/Selector
 * ?from=rolerelatioinuser&callbackType=json&keyValue=roleId
 * &isShowEmpty=true&isContansChildOrg=false&organizeId=<DDL cơ sở>;
 * cây User/GetSysUserSelectorTree cơ sở > khoa > người dùng
 * (showcheck, value=UserId, Ex3=OrganizeId, checkstate=1 khi đã gán
 * vai trò này đúng cơ sở) -> callback userStaffTreeCallback POST
 * /Role/submitRoleUser?roleId {userList:[{First:UserId,
 * Second:OrganizeId}]}. Domain submitRoleUser kiểm
 * Second == role.OrganizeId, xóa hết Sys_UserRole của vai trò rồi
 * chèn lại. HOSP.API Role_SubmitRoleUser nhận userList FirstSecond
 * thật; nhánh csv userIds tự đặt Second=tổ chức phiên.
 * Trước dot-2419 Next bắt nhập tay mã người dùng csv: không thấy
 * người đang gán, lưu là thay toàn bộ bằng mã gõ tay, không xóa hết
 * được, vai trò khác cơ sở phiên bị backend chặn "không tương ứng
 * cơ sở". Nay cây chọn thật + userList đúng gốc, fail-closed.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

function node(over: Record<string, unknown>): Record<string, unknown> {
  return {
    id: 'x',
    text: 'X',
    value: null,
    parentId: null,
    isexpand: true,
    complete: true,
    showcheck: false,
    checkstate: 0,
    hasChildren: true,
    img: null,
    Ex1: null,
    Code: null,
    Ex3: null,
    ...over,
  };
}

const TREE = [
  node({ id: 'org1', text: 'Bệnh viện A', value: 'BV01' }),
  node({ id: 'dept1', text: 'Khoa Nội', value: 'KN', parentId: 'org1' }),
  node({
    id: 'staff1',
    text: 'Nguyễn Văn An',
    value: 'user1',
    parentId: 'dept1',
    showcheck: true,
    checkstate: 1,
    hasChildren: false,
    Code: 'NV01',
    Ex3: 'org1',
  }),
  node({
    id: 'staff2',
    text: 'Trần Thị Bình',
    value: 'user2',
    parentId: 'dept1',
    showcheck: true,
    checkstate: 0,
    hasChildren: false,
    Code: 'NV02',
    Ex3: 'org1',
  }),
  node({ id: 'dept2', text: 'Khoa Ngoại', value: 'KNG', parentId: 'org1' }),
];

describe('dot-2419 cây người dùng của vai trò', () => {
  it('parse cây gốc: option theo khoa, tích sẵn checkstate>0', () => {
    const sel = roleUserSelectionFromTreeRows(TREE);
    expect(sel.options).toHaveLength(2);
    expect(sel.options[0]).toMatchObject({
      userId: 'user1',
      orgId: 'org1',
      name: 'Nguyễn Văn An',
      code: 'NV01',
      group: 'Bệnh viện A > Khoa Nội',
    });
    expect(sel.selected).toEqual([sel.options[0].key]);
  });

  it('mảng rỗng hợp lệ (chưa có người dùng hiệu lực)', () => {
    expect(roleUserSelectionFromTreeRows([])).toEqual({ options: [], selected: [] });
  });

  it.each([
    ['không phải mảng', {}],
    ['dòng không phải object', [null]],
    [
      'người dùng thiếu value UserId',
      [node({ id: 's1', text: 'A', showcheck: true, Ex3: 'org1', parentId: 'org1' }),
       node({ id: 'org1', text: 'BV' })],
    ],
    [
      'người dùng thiếu Ex3 cơ sở',
      [node({ id: 'org1', text: 'BV' }),
       node({ id: 's1', text: 'A', value: 'u1', showcheck: true, parentId: 'org1' })],
    ],
    [
      'checkstate hỏng',
      [node({ id: 'org1', text: 'BV' }),
       node({ id: 's1', text: 'A', value: 'u1', showcheck: true, parentId: 'org1', Ex3: 'org1', checkstate: '1' })],
    ],
    [
      'node cha mang checkstate>0',
      [node({ id: 'org1', text: 'BV', checkstate: 1 })],
    ],
    [
      'trùng UserId+cơ sở',
      [...TREE, node({ id: 'staff9', text: 'Trùng', value: 'user1', parentId: 'dept1', showcheck: true, hasChildren: false, Code: 'NV09', Ex3: 'org1' })],
    ],
    [
      'cha không tồn tại',
      [node({ id: 's1', text: 'A', value: 'u1', showcheck: true, parentId: 'deptX', Ex3: 'org1' })],
    ],
    [
      'showcheck không phải bool',
      [node({ id: 'org1', text: 'BV', showcheck: 'false' })],
    ],
  ])('fail-closed: %s', (_label, data) => {
    expect(() => roleUserSelectionFromTreeRows(data)).toThrow(/không đúng định dạng/);
  });

  it('buildRoleUserList đúng First/Second gốc, thứ tự cây, bỏ khóa lạ/trùng', () => {
    const sel = roleUserSelectionFromTreeRows(TREE);
    const [a, b] = sel.options;
    expect(buildRoleUserList(sel.options, [b.key, a.key, b.key, 'khoa-la'])).toEqual([
      { First: 'user1', Second: 'org1' },
      { First: 'user2', Second: 'org1' },
    ]);
    expect(buildRoleUserList(sel.options, [])).toEqual([]);
  });

  it('vai trò hệ thống * / thiếu tổ chức bị khóa panel, vai trò cơ sở mở', () => {
    expect(roleUsersBlockReason('*')).toMatch(/Vai trò hệ thống/);
    expect(roleUsersBlockReason('  ')).toMatch(/Không xác định được tổ chức/);
    expect(roleUsersBlockReason('org1')).toBeNull();
  });

  it('bỏ hết người đang gán phải xác nhận', () => {
    expect(needsClearRoleUsersConfirm(['a'], [])).toBe(true);
    expect(needsClearRoleUsersConfirm([], [])).toBe(false);
    expect(needsClearRoleUsersConfirm(['a'], ['b'])).toBe(false);
  });
});

describe('dot-2419 gọi BFF', () => {
  it('fetch đúng param gốc btn_users (organizeId không khai từ client)', async () => {
    const fetchFn = vi.fn<RoleUsersFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: TREE }),
    }));
    const sel = await fetchRoleUsers(fetchFn, 'role1');
    expect(sel.options).toHaveLength(2);
    const url = fetchFn.mock.calls[0][0];
    expect(url).toContain('action=User_GetSysUserSelectorTree');
    expect(url).toContain('from=rolerelatioinuser');
    expect(url).toContain('keyValue=role1');
    expect(url).toContain('isShowEmpty=true');
    expect(url).toContain('isContansChildOrg=false');
    expect(url).not.toContain('organizeId');
  });

  it('save gửi userList First/Second, không gửi csv userIds', async () => {
    const fetchFn = vi.fn<RoleUsersFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: { message: 'Thao tác thành công' } }),
    }));
    const sel = roleUserSelectionFromTreeRows(TREE);
    const sent = await saveRoleUsers(fetchFn, 'role1', sel.options, sel.selected);
    expect(sent).toEqual([{ First: 'user1', Second: 'org1' }]);
    const body = JSON.parse(String(fetchFn.mock.calls[0][1]?.body));
    expect(body).toEqual({
      action: 'Role_SubmitRoleUser',
      roleId: 'role1',
      userList: [{ First: 'user1', Second: 'org1' }],
    });
    expect(body).not.toHaveProperty('userIds');
  });

  it('save rỗng gửi userList [] để xóa hết như gốc', async () => {
    const fetchFn = vi.fn<RoleUsersFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: {} }),
    }));
    const sel = roleUserSelectionFromTreeRows(TREE);
    await saveRoleUsers(fetchFn, 'role1', sel.options, []);
    expect(JSON.parse(String(fetchFn.mock.calls[0][1]?.body)).userList).toEqual([]);
  });

  it('thiếu roleId / BFF lỗi thì ném, không báo thành công giả', async () => {
    const fetchFn = vi.fn<RoleUsersFetch>(async () => ({
      ok: false,
      status: 502,
      json: async () => ({ ok: false, error: 'Không kết nối được' }),
    }));
    await expect(fetchRoleUsers(fetchFn, '  ')).rejects.toThrow(/chọn một bản ghi/);
    expect(fetchFn).not.toHaveBeenCalled();
    await expect(fetchRoleUsers(fetchFn, 'role1')).rejects.toThrow(/Không kết nối được/);
  });
});

describe('dot-2419 UI không còn nhập tay mã người dùng', () => {
  it('RoleClient dùng panel cây chọn, bỏ ô csv userIds', () => {
    const client = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    expect(client).toContain('RoleUsersPanel');
    expect(client).not.toContain('assignUserIds');
    expect(client).not.toContain('userIds');
    expect(client).not.toContain('phân tách dấu phẩy');
  });

  it('panel khóa lưu khi chưa tải/lỗi/rỗng và xác nhận khi xóa hết', () => {
    const panel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
    expect(panel).toContain('fetchRoleUsers');
    expect(panel).toContain('saveRoleUsers');
    expect(panel).toContain('needsClearRoleUsersConfirm');
    expect(panel).toContain('window.confirm');
    expect(panel).toContain('roleUsersBlockReason');
    const lib = read('src/lib/role-permission.ts');
    expect(lib).toContain('OrganizeId: identityText(row.OrganizeId)');
  });
});
