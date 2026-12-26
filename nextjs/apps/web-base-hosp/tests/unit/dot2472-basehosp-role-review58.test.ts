import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2472 review vòng 58 slice 3 (RoleAuthorize A437/A438 +
 * Role A201/A202): gốc không có Views/RoleAuthorize — cây quyền ở
 * bước 2 Views/Role/Form.cshtml (RoleAuthorize/GetPermissionTree
 * {roleId}, checkstate=Count SysRoleAuthorize) và lưu qua
 * Role/SubmitForm entity + permissionIds csv; Role/GetRoleList
 * (A201) cây vai trò zt=1 của tổ chức, checkstate=Count
 * Sys_UserRole. HOSP.API BaseController.Sys.cs cùng contract qua
 * Node() (id/text/value/parentId/isexpand/complete/showcheck/
 * checkstate/hasChildren/img/Ex1/Code/Ex3), Role_SubmitForm
 * Key(r)=P(r,"keyValue","id") đọc Extra không phân biệt
 * hoa/thường + property keyValue/entity bind cả khóa khác case
 * (Newtonsoft), PList(permissionIds) cũng ExtraToken không phân
 * biệt case, Ent overlay lấy khóa entity trùng khác case cuối.
 * Validator dot-2440 chỉ đọc đúng keyValue/id/permissionIds/
 * entity: keyValue+id lệch nhau, KeyValue khác case (API sửa
 * vai trò đó trong khi BFF tưởng tạo mới), entity.Id lệch khóa
 * sửa/tạo mới mang Id, PermissionIds trùng khác case lệch giá
 * trị (API lấy khóa đầu trong Extra), Entity trùng khác case
 * (bind lấy giá trị cuối), Name/name trùng khác case lệch giá
 * trị đều lọt — sửa nhầm vai trò + thay toàn bộ SysRoleAuthorize
 * của vai trò khác. Nay quét khóa không phân biệt case như
 * tiền lệ dot-2446/dot-2460, lệch = 400, permissionIds chuẩn
 * hóa về một khóa duy nhất.
 * Typed tree: RoleAuthorize_GetPermissionTree + Role_GetRoleList
 * kind 'rows' chưa typed (lưới Role_GetGridJson đã typed
 * dot-2440) — BaseRowsSchema cho {}/{checkstate:"1"} qua như
 * cây thật. Nay Node typed fail-closed theo spec Node() gốc.
 * Lưới: Pagination.total = tổng số TRANG, records = tổng bản
 * ghi (Lib Pagination.cs) nhưng roleRowsFromData lấy total làm
 * tổng vai trò: 8 vai trò hiện "Tổng 1", cảnh báo cắt danh
 * sách 500 ở phan-quyen không bao giờ bật. Nay total=records,
 * totalPages=total, lệch spec/trùng Id ném lỗi thay fallback.
 * callBase mock: không chạm upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_ROWS_ACTIONS,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  permissionTreeFromRows,
  roleFormFromData,
  roleRowsFromData,
} from '@/lib/role-permission';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  // dot-2764: action nhạy cảm gate admin bộ ba.
  isAdministrator: true,
};

const VALID = { Name: 'Điều dưỡng', Code: 'DD', zt: 'true' };

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'Role_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  return callBaseMock.mock.calls[0][1] as Record<string, unknown>;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2472 Role_SubmitForm khóa lệch fail-closed', () => {
  it('keyValue/id lệch nhau (kể cả khác case) -> 400, không thay quyền vai trò khác', async () => {
    for (const body of [
      { keyValue: 'role-1', id: 'role-2', entity: { ...VALID }, permissionIds: '' },
      { id: 'role-2', KeyValue: 'role-1', entity: { ...VALID }, permissionIds: 'm1' },
      { keyValue: 'role-1', ID: 'role-2', entity: { ...VALID }, permissionIds: '' },
      { KeyValue: 'role-1', KEYVALUE: 'role-2', entity: { ...VALID }, permissionIds: '' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('khóa sửa khác case được nhận như API gốc: sửa vắng Name giữ overlay', async () => {
    const res = await post({
      KeyValue: ' role-9 ',
      entity: { zt: 'false' },
      permissionIds: 'm1',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      KeyValue: 'role-9',
      entity: { zt: 'false' },
      permissionIds: 'm1',
    });
  });

  it('entity.Id lệch khóa sửa / tạo mới mang Id / Id lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'role-1', entity: { Id: 'role-2', ...VALID }, permissionIds: '' },
      { keyValue: 'role-1', entity: { ID: 'role-2', ...VALID }, permissionIds: '' },
      { entity: { Id: 'role-1', ...VALID }, permissionIds: '' },
      { keyValue: 'role-1', entity: { Id: 5, ...VALID }, permissionIds: '' },
      { keyValue: 'role-1', entity: { Id: '  ', ...VALID }, permissionIds: '' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('permissionIds trùng khác case lệch giá trị -> 400; khớp thì chuẩn hóa một khóa', async () => {
    for (const body of [
      { entity: { ...VALID }, permissionIds: '', PermissionIds: 'm1' },
      { entity: { ...VALID }, PermissionIds: 'm1', permissionIds: '' },
      { entity: { ...VALID }, permissionIds: 'm1', PERMISSIONIDS: 'm2' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await post({
      entity: { ...VALID },
      PermissionIds: ' m1, m2, m1 ',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID },
      permissionIds: 'm1,m2',
    });
  });

  it('Entity trùng khác case -> 400 (bind Newtonsoft lấy giá trị cuối lặng lẽ)', async () => {
    const res = await post({
      entity: { ...VALID },
      Entity: { Name: '', zt: 'false' },
      permissionIds: '',
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('trường entity trùng khác case lệch giá trị -> 400; khớp đã chuẩn hóa thì qua', async () => {
    for (const entity of [
      { Name: 'Điều dưỡng', name: 'Bác sĩ', zt: 'true' },
      { ...VALID, Code: 'DD', code: 'BS' },
      { ...VALID, zt: 'true', ZT: 'false' },
      { ...VALID, px: 2, PX: 3 },
    ]) {
      const res = await post({ entity, permissionIds: '' });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await post({
      entity: { Name: ' Điều dưỡng ', name: 'Điều dưỡng', zt: 'true', ZT: '1' },
      permissionIds: '',
    });
    expect(res.status).toBe(200);
  });
});

const PERMISSION_NODE = {
  id: 'm1',
  text: 'Quản trị hệ thống',
  value: 'SysManage',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 1,
  hasChildren: true,
  img: 'fa fa-cog',
  Ex1: null,
  Code: null,
  Ex3: null,
};

const ROLE_NODE = {
  id: 'role-1',
  text: 'Điều dưỡng',
  value: 'DD',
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
};

describe('dot2472 cây quyền/vai trò typed fail-closed', () => {
  it('registry typed rows chứa cả hai action cây', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain('RoleAuthorize_GetPermissionTree');
    expect(BASE_TYPED_ROWS_ACTIONS).toContain('Role_GetRoleList');
  });

  it('Node đúng spec gốc -> giữ nguyên; rỗng thật giữ nguyên', () => {
    expect(
      baseRowsSchemaForAction('RoleAuthorize_GetPermissionTree').parse([
        PERMISSION_NODE,
        { ...PERMISSION_NODE, id: 'm2', parentId: 'm1', checkstate: 0, img: null },
      ]),
    ).toHaveLength(2);
    expect(baseRowsSchemaForAction('Role_GetRoleList').parse([ROLE_NODE])).toEqual([
      ROLE_NODE,
    ]);
    expect(baseRowsSchemaForAction('RoleAuthorize_GetPermissionTree').parse([])).toEqual([]);
    expect(baseRowsSchemaForAction('Role_GetRoleList').parse([])).toEqual([]);
  });

  it('dòng rác/sai kiểu/thiếu field/lệch cờ gốc bị chặn', () => {
    const cases: Array<[string, unknown]> = [
      ['RoleAuthorize_GetPermissionTree', [{}]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, checkstate: '1' }]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, checkstate: -1 }]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, id: '  ' }]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, showcheck: 'true' }]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, hasChildren: false }]],
      ['RoleAuthorize_GetPermissionTree', [{ ...PERMISSION_NODE, img: undefined }]],
      ['Role_GetRoleList', [{}]],
      ['Role_GetRoleList', [{ ...ROLE_NODE, checkstate: 0.5 }]],
      ['Role_GetRoleList', [{ ...ROLE_NODE, id: 5 }]],
      ['Role_GetRoleList', [{ ...ROLE_NODE, hasChildren: true }]],
      ['Role_GetRoleList', [{ ...ROLE_NODE, parentId: 'role-0' }]],
    ];
    for (const [action, rows] of cases) {
      expect(
        baseRowsSchemaForAction(action).safeParse(rows).success,
        `${action} ${JSON.stringify(rows)}`,
      ).toBe(false);
    }
  });
});

describe('dot2472 lưới/form/cây client fail-closed', () => {
  const row = (id: string) => ({
    Id: id,
    OrganizeId: 'org-top',
    Name: 'Điều dưỡng',
    Code: 'DD',
    Description: '',
    zt: '1',
    px: 2,
    CreatorCode: '000000',
    CreateTime: '2026-01-02T03:04:05',
    LastModifierCode: null,
    LastModifyTime: null,
  });

  it('total=records (tổng bản ghi), totalPages=total gốc (tổng trang)', () => {
    const parsed = roleRowsFromData({
      rows: [row('r1'), row('r2')],
      total: 1,
      page: 1,
      records: 8,
    });
    expect(parsed.total).toBe(8);
    expect(parsed.totalPages).toBe(1);
    expect(parsed.rows).toHaveLength(2);
  });

  it('records/total/page lệch spec hoặc trùng Id -> ném, không fallback giả', () => {
    for (const data of [
      { rows: [row('r1')], total: 1, page: 1 },
      { rows: [row('r1'), row('r2')], total: 1, page: 1, records: 1 },
      { rows: [row('r1')], total: 0, page: 1, records: 8 },
      { rows: [], total: 1, page: 1, records: 0 },
      { rows: [row('r1')], total: '1', page: 1, records: 8 },
      { rows: [row('r1')], total: 1, page: 0, records: 8 },
      { rows: [row('r1'), row('r1')], total: 1, page: 1, records: 2 },
    ]) {
      expect(() => roleRowsFromData(data), JSON.stringify(data)).toThrow();
    }
  });

  it('form zt lạ -> ném thay vì lặng lẽ thành ngừng hiệu lực', () => {
    expect(roleFormFromData({ Id: 'r1', Name: 'X', zt: '1' }).zt).toBe(true);
    expect(roleFormFromData({ Id: 'r1', Name: 'X', zt: '0' }).zt).toBe(false);
    expect(roleFormFromData({ Id: 'r1', Name: 'X', zt: null }).zt).toBe(false);
    expect(() => roleFormFromData({ Id: 'r1', Name: 'X', zt: '2' })).toThrow();
    expect(() => roleFormFromData({ Id: 'r1', Name: 'X', zt: 1 })).toThrow();
  });

  it('cây quyền value sai kiểu -> ném thay vì ép chuỗi mã giả', () => {
    expect(() =>
      permissionTreeFromRows([
        { id: 'm1', text: 'Menu', value: 5, parentId: null, checkstate: 0 },
      ]),
    ).toThrow();
  });
});
