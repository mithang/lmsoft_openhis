import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import {
  buildRoleSubmitPayload,
  flattenPermissionTree,
  permissionTreeFromRows,
  roleFormFromData,
  roleRowsFromData,
  togglePermission,
} from '@/lib/role-permission';

/**
 * dot-2414 (review16, P0): cây quyền vai trò.
 * Gốc HOSP.Web Views/Role/Form.cshtml: wizard 2 bước (1 Thông tin vai
 * trò: Tổ chức/Tên bắt buộc, Mã, px, zt checkbox Hiệu lực checked,
 * Description; 2 Quyền chức năng: #permissionTree treeview showcheck
 * url /RoleAuthorize/GetPermissionTree param {roleId:keyValue});
 * submitForm postData["permissionIds"] =
 * String($("#permissionTree").getCheckedNodes()) rồi POST
 * /Role/SubmitForm?keyValue=. Sửa: GetFormJson nạp form, OrganizeId
 * disabled; OrganizeId='*' thì Name/Code disabled. RoleAuthorize
 * GetPermissionTree: menu zt=1 của tổ chức, checkstate = Count
 * SysRoleAuthorize ItemId=module Id của roleId. RoleApp.SubmitForm
 * dựng SysRoleAuthorizeEntity cho từng permissionIds; SysRoleDmn
 * Service.SubmitForm xóa toàn bộ SysRoleAuthorize theo RoleId rồi
 * insert lại — nên thiếu permissionIds khi sửa = xóa sạch quyền menu,
 * tạo mới = không gán quyền nào. HOSP.API Role_SubmitForm cùng
 * semantics: PList(r,"permissionIds") + Ent merge entity cũ.
 * Trước dot-2414 trang vai-tro generic BaseCrudClient không có cây
 * quyền, không gửi permissionIds (P0); phan-quyen generic chỉ bảng
 * phẳng gõ tay roleId. Nay: form vai trò 2 bước + cây quyền thật,
 * trang phân quyền chọn vai trò + cây + lưu, cả hai luôn gửi
 * permissionIds và chặn lưu khi cây chưa tải thành công (fail-closed,
 * tránh xóa quyền cũ vì lỗi tải).
 */

const node = (over: Record<string, unknown> = {}) => ({
  id: 'm1',
  text: 'Hệ thống',
  value: 'SYS',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: true,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
  ...over,
});

const rows = () => [
  node(),
  node({ id: 'm11', text: 'Vai trò', value: 'ROLE', parentId: 'm1', checkstate: 1 }),
  node({ id: 'm12', text: 'Người dùng', value: 'USER', parentId: 'm1' }),
  node({ id: 'm2', text: 'Danh mục', value: 'CAT', checkstate: 2 }),
  node({ id: 'm21', text: 'Khoa phòng', value: 'DEPT', parentId: 'm2', checkstate: 1 }),
];

describe('dot2414 cây quyền parser fail-closed', () => {
  it('checkstate>0 là quyền đã gán (giữ quyền cũ khi sửa), thứ tự backend giữ nguyên', () => {
    const tree = permissionTreeFromRows(rows());
    expect(tree.nodes.map((n) => n.id)).toEqual(['m1', 'm11', 'm12', 'm2', 'm21']);
    // checkstate=2 (trùng dòng authorize) vẫn chỉ chọn 1 lần.
    expect(tree.checked).toEqual(['m11', 'm2', 'm21']);
  });

  it('rỗng thật giữ nguyên; data/dòng hỏng ném thay vì cây rỗng giả (lưu sẽ xóa quyền)', () => {
    expect(permissionTreeFromRows([])).toEqual({ nodes: [], checked: [] });
    for (const bad of [
      null,
      undefined,
      {},
      'x',
      [null],
      ['m1'],
      [node({ id: '' })],
      [node({ id: 11 })],
      [node({ text: null })],
      [node({ text: '  ' })],
      [node({ parentId: 5 })],
      [node({ checkstate: '1' })],
      [node({ checkstate: -1 })],
      [node({ checkstate: 1.5 })],
      [node(), node()], // trùng id
      [node({ parentId: 'm1' })], // tự làm cha
    ]) {
      expect(() => permissionTreeFromRows(bad)).toThrow();
    }
  });

  it('flatten theo cha-con kèm độ sâu; nút mồ côi (cha bị lọc zt) lên cấp gốc, không mất quyền', () => {
    const tree = permissionTreeFromRows([
      node({ id: 'a', text: 'A' }),
      node({ id: 'a1', text: 'A1', parentId: 'a' }),
      node({ id: 'a11', text: 'A11', parentId: 'a1' }),
      node({ id: 'orphan', text: 'Mồ côi', parentId: 'missing', checkstate: 1 }),
    ]);
    expect(flattenPermissionTree(tree.nodes).map((n) => [n.id, n.depth])).toEqual([
      ['a', 0],
      ['a1', 1],
      ['a11', 2],
      ['orphan', 0],
    ]);
    expect(tree.checked).toEqual(['orphan']);
  });

  it('chu trình cha-con ném lỗi thay vì treo/lặp vô hạn', () => {
    const tree = permissionTreeFromRows([
      node({ id: 'a', parentId: 'b' }),
      node({ id: 'b', parentId: 'a' }),
    ]);
    expect(() => flattenPermissionTree(tree.nodes)).toThrow();
  });
});

describe('dot2414 toggle cây quyền', () => {
  it('tích cha tích cả con cháu; tích con tự tích tổ tiên (menu cha phải hiện)', () => {
    const { nodes } = permissionTreeFromRows(rows());
    expect(togglePermission(nodes, [], 'm1', true).sort()).toEqual(['m1', 'm11', 'm12']);
    expect(togglePermission(nodes, [], 'm11', true).sort()).toEqual(['m1', 'm11']);
  });

  it('bỏ tích cha bỏ cả con cháu; bỏ tích con giữ cha và anh em', () => {
    const { nodes } = permissionTreeFromRows(rows());
    const all = ['m1', 'm11', 'm12', 'm2', 'm21'];
    expect(togglePermission(nodes, all, 'm1', false).sort()).toEqual(['m2', 'm21']);
    expect(togglePermission(nodes, all, 'm11', false).sort()).toEqual([
      'm1',
      'm12',
      'm2',
      'm21',
    ]);
  });

  it('id lạ không đổi tập đã chọn; id lạ trong tập cũ bị loại khi toggle', () => {
    const { nodes } = permissionTreeFromRows(rows());
    expect(togglePermission(nodes, ['m11', 'ghost'], 'ghost', true)).toEqual(['m11']);
  });
});

describe('dot2414 payload Role_SubmitForm luôn kèm permissionIds', () => {
  const form = {
    Name: ' Điều dưỡng ',
    Code: 'DD',
    px: '3',
    zt: true,
    Description: 'Mô tả',
  };

  it('tạo mới: entity + permissionIds csv đúng thứ tự cây, không keyValue', () => {
    const { nodes } = permissionTreeFromRows(rows());
    const payload = buildRoleSubmitPayload(form, nodes, ['m21', 'm2', 'm11']);
    expect(payload).toEqual({
      entity: { Name: 'Điều dưỡng', Code: 'DD', px: '3', zt: 'true', Description: 'Mô tả' },
      permissionIds: 'm11,m2,m21',
    });
  });

  it('sửa: keyValue + entity.Id + giữ nguyên quyền cũ nếu không đổi cây', () => {
    const { nodes, checked } = permissionTreeFromRows(rows());
    const payload = buildRoleSubmitPayload(form, nodes, checked, 'role-1');
    expect(payload.keyValue).toBe('role-1');
    expect(payload.entity.Id).toBe('role-1');
    expect(payload.permissionIds).toBe('m11,m2,m21');
  });

  it('bỏ tích hết vẫn gửi permissionIds rỗng tường minh (xóa quyền là ý người dùng)', () => {
    const { nodes } = permissionTreeFromRows(rows());
    expect(buildRoleSubmitPayload(form, nodes, []).permissionIds).toBe('');
  });

  it('zt bỏ tích gửi "false" như checkbox gốc; px rỗng bỏ khỏi entity', () => {
    const { nodes } = permissionTreeFromRows(rows());
    const payload = buildRoleSubmitPayload({ ...form, px: ' ', zt: false }, nodes, []);
    expect(payload.entity.zt).toBe('false');
    expect(payload.entity).not.toHaveProperty('px');
  });

  it('permissionIds qua sanitize BFF nguyên vẹn (không bị strip như identity)', () => {
    const { nodes } = permissionTreeFromRows(rows());
    const payload = buildRoleSubmitPayload(form, nodes, ['m11'], 'role-1');
    const clean = sanitizeBasePayload({ action: 'Role_SubmitForm', ...payload }, 'Role_SubmitForm');
    expect(clean.permissionIds).toBe('m11');
    expect(clean.keyValue).toBe('role-1');
  });
});

describe('dot2414 form/list vai trò', () => {
  it('GetFormJson: nạp đúng field gốc, zt "1" là hiệu lực, OrganizeId "*" giữ để khóa Name/Code', () => {
    expect(
      roleFormFromData({
        Id: 'r1',
        OrganizeId: '*',
        Name: 'Quản trị',
        Code: 'Administrator',
        px: 1,
        zt: '1',
        Description: null,
      }),
    ).toEqual({
      id: 'r1',
      organizeId: '*',
      Name: 'Quản trị',
      Code: 'Administrator',
      px: '1',
      zt: true,
      Description: '',
      CreatorCode: '',
      CreateTime: '',
      LastModifierCode: '',
      LastModifyTime: '',
    });
    expect(roleFormFromData({ Id: 'r2', Name: 'X', zt: '0' }).zt).toBe(false);
    expect(() => roleFormFromData(null)).toThrow();
    expect(() => roleFormFromData({ Name: 'Thiếu Id' })).toThrow();
  });

  it('GetGridJson paged: dòng vai trò + total; dòng hỏng ném', () => {
    const data = {
      rows: [
        { Id: 'r1', Name: 'Điều dưỡng', Code: 'DD', Description: '', zt: '1', px: 2, CreatorCode: '000000', CreateTime: '2026-01-02T03:04:05', LastModifierCode: null, LastModifyTime: null },
      ],
      total: 1,
      page: 1,
      records: 1,
    };
    const parsed = roleRowsFromData(data);
    expect(parsed.total).toBe(1);
    expect(parsed.rows[0]).toMatchObject({ Id: 'r1', Name: 'Điều dưỡng', Code: 'DD', zt: '1', px: '2' });
    expect(() => roleRowsFromData({ rows: [{ Name: 'Thiếu Id' }], total: 1 })).toThrow();
    expect(() => roleRowsFromData(null)).toThrow();
  });
});

describe('dot2414 trang vai-tro/phan-quyen nối cây quyền thật', () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

  it('vai-tro không còn generic BaseCrudClient (đường ghi xóa quyền), dùng RoleClient', () => {
    const page = read('src/app/to-chuc/vai-tro/page.tsx');
    expect(page).toContain('RoleClient');
    expect(page).not.toContain("components/BaseCrudClient");
  });

  it('phan-quyen không còn bảng generic gõ tay roleId, dùng PermissionTreeClient', () => {
    const page = read('src/app/to-chuc/phan-quyen/page.tsx');
    expect(page).toContain('PermissionTreeClient');
    expect(page).not.toContain("components/BaseCrudClient");
  });

  it('client gọi đúng action gốc và chặn lưu khi cây chưa tải xong', () => {
    const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    for (const action of [
      'Role_GetGridJson',
      'Role_GetFormJson',
      'Role_SubmitForm',
      'Role_DeleteForm',
      'RoleAuthorize_GetPermissionTree',
    ]) {
      expect(role).toContain(action);
    }
    // dot-2419: Role_SubmitRoleUser chuyển sang panel cây chọn
    // người dùng + lib role-users (bỏ nhập tay csv trong RoleClient).
    expect(role).toContain('RoleUsersPanel');
    expect(read('src/lib/role-users.ts')).toContain('Role_SubmitRoleUser');
    expect(role).toContain('buildRoleSubmitPayload');
    const pq = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
    expect(pq).toContain('RoleAuthorize_GetPermissionTree');
    expect(pq).toContain('Role_GetFormJson');
    expect(pq).toContain('buildRoleSubmitPayload');
  });
});
