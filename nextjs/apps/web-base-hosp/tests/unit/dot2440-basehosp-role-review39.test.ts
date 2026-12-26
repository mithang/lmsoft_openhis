import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2440 review vòng 39 lát 2 (Role/Permission, A198 DeleteForm/
 * A199 GetFormJson/A200 GetGridJson/A201 GetRoleList PARTIAL BFF-only/
 * A202 SubmitForm/A203 submitRoleUser/A204 GetPermissionTree PASS tĩnh
 * + A434–A436 Role Index/Form/Details PARTIAL): Views/Role/Form.cshtml
 * gốc bắt buộc Tổ chức* (OrganizeId, Next ép org session qua
 * ForceIdentity nên UI không gửi) + Tên* (Name class required, wizard
 * formValid trước bước 2), Code/px/Description tùy chọn, zt checkbox
 * Hiệu lực mặc định tích, bước 2 cây quyền luôn gửi
 * permissionIds=String(getCheckedNodes()) csv (rỗng tường minh khi bỏ
 * tích hết). RoleController.SubmitForm gốc permissionIds.Split(',')
 * — thiếu param thì lỗi, không bao giờ xóa quyền lặng lẽ.
 * HOSP.API Role_SubmitForm (BaseController.Sys.cs) Ent overlay khi
 * sửa, ApplyFlag zt, ForceIdentity, KHÔNG Require Name, và
 * PList(permissionIds) thiếu/null/sai kiểu -> mảng rỗng;
 * SysRoleDmnService.SubmitForm xóa TOÀN BỘ SysRoleAuthorize của vai
 * trò rồi insert lại theo danh sách — gọi thẳng /api/base sửa vai trò
 * mà thiếu permissionIds = xóa sạch quyền thật, tạo mới Name rỗng =
 * Sys_Role không tên (lưới/tìm kiếm theo Name/Code), sửa explicit
 * rỗng xóa Name cũ, px lệch dạng lọt tới Ent, zt lạ thành "0" lặng lẽ
 * (GetRoleList lọc zt='1' nên vai trò biến mất khỏi cây gán).
 * Lưới Role_GetGridJson kind 'paged' trả Paged(List<SysRoleEntity>)
 * nhưng chưa typed — BasePagedSchema cho [{}]/{Id:5} qua như lưới
 * thật (form 'row' đã typed RoleFormSchema dot-2371). Fix: BFF ép
 * permissionIds có mặt tường minh (csv/mảng, rỗng = xóa quyền chủ
 * đích như UI, dedupe) + required Name + px/zt phía server (tiền lệ
 * dot-2427..2438) + typed schema dòng lưới fail-closed tái dùng spec
 * entity form. callBase mock: không chạm upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  basePagedSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  // dot-2764: Role_SubmitForm gate admin bộ ba — phiên test
  // validator phải là admin mới tới được validator.
  isAdministrator: true,
};

const ACTION = 'Role_SubmitForm';
const VALID = { Name: 'Điều dưỡng', Code: 'DD', zt: 'true' };

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: ACTION, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe(ACTION);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2440 Role_SubmitForm BFF ép permissionIds + required gốc', () => {
  it('thiếu/null/sai kiểu permissionIds -> 400 (không xóa sạch quyền lặng lẽ)', async () => {
    for (const body of [
      { entity: { ...VALID } },
      { keyValue: 'role-1', entity: { ...VALID } },
      { keyValue: 'role-1', entity: { ...VALID }, permissionIds: null },
      { entity: { ...VALID }, permissionIds: 123 },
      { entity: { ...VALID }, permissionIds: true },
      { entity: { ...VALID }, permissionIds: { id: 'm1' } },
      { entity: { ...VALID }, permissionIds: ['m1', 2] },
      { entity: { ...VALID }, permissionIds: ['m1', null] },
      { entity: { ...VALID }, permissionIds: [['m1']] },
      // permissionIds lồng trong entity: PList chỉ đọc extra top-level.
      { entity: { ...VALID, permissionIds: 'm1' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi thiếu permissionIds nêu rõ quyền để không lưu mù', async () => {
    const res = await post({ keyValue: 'role-1', entity: { ...VALID } });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toContain(
      'quyền',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('permissionIds rỗng tường minh = xóa quyền chủ đích (như UI bỏ tích hết) -> qua', async () => {
    const res = await post({
      keyValue: 'role-1',
      entity: { ...VALID },
      permissionIds: '',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'role-1',
      entity: { ...VALID },
      permissionIds: '',
    });

    callBaseMock.mockClear();
    const res2 = await post({ entity: { ...VALID }, permissionIds: [] });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID },
      permissionIds: '',
    });
  });

  it('permissionIds csv/mảng: trim, bỏ rỗng, dedupe giữ thứ tự -> csv chuẩn', async () => {
    const res = await post({
      entity: { ...VALID },
      permissionIds: ' m1, m2,,m1, m3 ',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID },
      permissionIds: 'm1,m2,m3',
    });

    callBaseMock.mockClear();
    const res2 = await post({
      entity: { ...VALID },
      permissionIds: [' m2 ', 'm1', 'm2', ''],
    });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID },
      permissionIds: 'm2,m1',
    });
  });

  it('tạo mới thiếu/rỗng/không phải chuỗi Name -> 400, không upstream', async () => {
    for (const body of [
      { permissionIds: '' },
      { entity: {}, permissionIds: '' },
      { entity: { Code: 'DD' }, permissionIds: 'm1' },
      { entity: { ...VALID, Name: '   ' }, permissionIds: '' },
      { entity: { ...VALID, Name: null }, permissionIds: '' },
      { entity: { ...VALID, Name: 123 }, permissionIds: '' },
      { entity: { ...VALID, Name: ['DD'] }, permissionIds: '' },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID, permissionIds: '' },
      { entity: 'DD', permissionIds: '' },
      // entity.Id không phải khóa API (Key chỉ keyValue/id top-level):
      // vẫn là tạo mới, thiếu Name vẫn bị chặn.
      { entity: { Id: 'role-1', Code: 'DD' }, permissionIds: '' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng Name -> 400; khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'role-1', entity: { Name: '' }, permissionIds: '' },
      { id: 'role-1', entity: { Name: '  ' }, permissionIds: 'm1' },
      { keyValue: 'role-1', entity: { Name: 5 }, permissionIds: '' },
      { keyValue: 5, entity: { ...VALID }, permissionIds: '' },
      { keyValue: { id: 'role-1' }, entity: { ...VALID }, permissionIds: '' },
      { id: ['role-1'], entity: { ...VALID }, permissionIds: '' },
      { keyValue: true, entity: { ...VALID }, permissionIds: '' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt Name -> qua (Ent overlay giữ cũ), cả keyValue lẫn id', async () => {
    const res = await post({
      keyValue: 'role-1',
      entity: { Id: 'role-1', zt: 'false' },
      permissionIds: 'm1',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'role-1',
      entity: { Id: 'role-1', zt: 'false' },
      permissionIds: 'm1',
    });

    callBaseMock.mockClear();
    const res2 = await post({
      id: 'role-2',
      entity: { px: 3 },
      permissionIds: '',
    });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      id: 'role-2',
      entity: { px: 3 },
      permissionIds: '',
    });
  });

  it('tạo hợp lệ: trim Name/Code/Description, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: {
        Name: '  Điều dưỡng ',
        Code: ' DD ',
        Description: ' Ghi chú ',
        px: '2',
        zt: 'true',
      },
      permissionIds: 'm1',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: {
        Name: 'Điều dưỡng',
        Code: 'DD',
        Description: 'Ghi chú',
        px: 2,
        zt: 'true',
      },
      permissionIds: 'm1',
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { NAME: ' Điều dưỡng ', code: ' DD ' },
      permissionIds: '',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { NAME: 'Điều dưỡng', code: 'DD' },
      permissionIds: '',
    });
  });

  it('Code/Description sai kiểu, px lệch dạng/vượt int32, zt lạ -> 400', async () => {
    for (const entity of [
      { ...VALID, Code: 123 },
      { ...VALID, Code: ['DD'] },
      { ...VALID, Description: { text: 'x' } },
      { ...VALID, px: 1.5 },
      { ...VALID, px: 'abc' },
      { ...VALID, px: 2147483648 },
      { ...VALID, px: true },
      { ...VALID, zt: '2' },
      { ...VALID, zt: 'abc' },
      { ...VALID, zt: 2 },
      { ...VALID, zt: { on: true } },
    ]) {
      const res = await post({ entity, permissionIds: '' });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('px/zt rỗng = vắng mặt; Code/Description rỗng = xóa chủ đích; zt bool hợp lệ', async () => {
    const blank = await post({
      entity: { Name: 'Điều dưỡng', Code: '', Description: '  ', px: '', zt: '  ' },
      permissionIds: '',
    });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { Name: 'Điều dưỡng', Code: '', Description: '' },
      permissionIds: '',
    });

    callBaseMock.mockClear();
    const flag = await post({
      entity: { ...VALID, zt: false },
      permissionIds: 'm1',
    });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { ...VALID, zt: false },
      permissionIds: 'm1',
    });
  });
});

const GRID_ROW = {
  Id: 'role-1',
  OrganizeId: 'org-top',
  Name: 'Điều dưỡng',
  Code: 'DD',
  Description: null,
  px: null,
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  zt: '1',
};

describe('dot2440 lưới Role typed fail-closed', () => {
  const schema = basePagedSchemaForAction('Role_GetGridJson');

  it('registry typed paged chứa action lưới vai trò', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain('Role_GetGridJson');
  });

  it('paged entity đúng -> giữ nguyên; rỗng thật giữ nguyên', () => {
    expect(
      schema.parse({ rows: [GRID_ROW], total: 1, page: 1, records: 1 }),
    ).toEqual({ rows: [GRID_ROW], total: 1, page: 1, records: 1 });
    expect(schema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual(
      { rows: [], total: 0, page: 1, records: 0 },
    );
  });

  it('dòng rác/sai kiểu/thiếu field bị chặn', () => {
    const bad: unknown[] = [
      [{}],
      { rows: [{}], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, Id: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, Id: '  ' }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, Name: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, zt: 1 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, px: 1.5 }], total: 1, page: 1, records: 1 },
      {
        rows: [{ ...GRID_ROW, CreateTime: null }],
        total: 1,
        page: 1,
        records: 1,
      },
      {
        rows: [{ ...GRID_ROW, Code: undefined }],
        total: 1,
        page: 1,
        records: 1,
      },
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
