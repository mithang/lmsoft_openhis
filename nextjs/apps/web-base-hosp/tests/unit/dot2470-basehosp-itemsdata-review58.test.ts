import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2470 review vòng 58 slice 1 (ItemsData A386 Index/A387 Form
 * view thật, + action liên quan trong controller):
 * - Non-Areas HOSP Views/ItemsData/Index: cây trái
 *   ItemsType/GetTreeJson, chưa chọn nút thì tìm/thêm/sửa chặn
 *   "Vui lòng chọn nhóm từ điển lớn bên trái trước.", cột
 *   Tên/Mã/Cho phép sửa/Ghi chú/Hiệu lực/Người tạo/Thời gian
 *   tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, tìm Tên/Mã +
 *   OrganizeId DDL; btn_edit chặn AllowEdit toggle-off.
 *   Form: Tổ chức* (disabled khi sửa) + Tên* + Mã* + Thứ tự +
 *   zt checkbox Hiệu lực + Ghi chú, submit ép ItemId=node.id.
 * - Areas/Sys Views/ItemsData: cùng Tên, Mã bắt buộc, px, zt, Ghi chú
 *   (không Tổ chức), cột Tên/Mã/Thứ tự/Ghi chú/Hiệu lực +
 *   thời gian tạo/sửa cuối; controller Areas ép
 *   OrganizeId="*" (mục dùng chung), non-Areas giữ OrganizeId
 *   form + TopOrganizeId="*", zt "true"->"1" còn lại "0".
 * - HOSP.API ItemsData_* (BaseController.Sys2.cs): GetSelectJson
 *   code="tsypbz" -> EnumYpsx {id:int,text:Description}, còn lại
 *   GetValidListByItemCode {id:Code,text:Name} zt="1";
 *   GetGridJson ScopeOrg="*" -> GetCommonList (entity, không
 *   AllowEdit), còn lại GetListByOrgId (VO + AllowEdit=
 *   OrganizeId!="*", zt="1", org phiên hoặc "*");
 *   GetFormJson FindEntity(Key); SubmitForm Ent overlay cũ +
 *   TopOrganizeId="*" + ApplyFlag zt + ForceIdentity(ScopeOrg)
 *   + repo chỉ chặn trùng Code trong ItemId, KHÔNG Require
 *   Tên/Mã/ItemId — gọi thẳng /api/base tạo mục mồ côi
 *   Name/Code/ItemId null, sửa explicit rỗng xóa cũ, px/zt/
 *   ParentId lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ,
 *   ParentId tự trỏ chính nó, khóa keyValue/id lệch nhau mơ hồ.
 * - Lưới/select còn record lỏng; nhãn Next Tên mục/Mã mục/
 *   Mô tả/Trạng thái + cột ItemId/ParentId thừa + thiếu audit
 *   + px trước zt lệch Index gốc.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  basePagedSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'ItemsData_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(query: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${query}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [, payload, ctx] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(ctx.organizeId).toBe('org-top');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2470 ItemsData_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/ItemId -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Code: 'A01', ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', Code: 'A01' } },
      { entity: { Name: '  ', Code: 'A01', ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', Code: '', ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', Code: 'A01', ItemId: ' ' } },
      { entity: { Name: 123, Code: 'A01', ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', Code: ['A01'], ItemId: 'type-1' } },
      { entity: { Name: 'Mục A', Code: 'A01', ItemId: 5 } },
      // flat ngoài entity không phải contract Ent gốc
      { Name: 'Mục A', Code: 'A01', itemId: 'type-1' },
      { entity: 'Mục A' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/tự-làm-cha/px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'item-1', entity: { Name: '' } },
      { keyValue: 'item-1', entity: { Code: '  ' } },
      { keyValue: 'item-1', entity: { ItemId: '' } },
      { keyValue: 'item-1', entity: { Name: 5 } },
      { keyValue: 'item-1', entity: { Code: 5 } },
      { keyValue: 'item-1', entity: { ItemId: ['type-1'] } },
      // Name/Code/ItemId null bị sanitize bỏ thành vắng mặt
      // (overlay giữ cũ) nên không thuộc nhóm explicit-rỗng này.
      { keyValue: 'item-1', entity: { ParentId: 'item-1' } },
      { keyValue: 'item-1', entity: { ParentId: ' item-1 ' } },
      { entity: { Id: 'item-9', ParentId: 'item-9', Name: 'X', Code: 'X', ItemId: 'type-1' } },
      { keyValue: 'item-1', entity: { ParentId: 5 } },
      { keyValue: 'item-1', entity: { Description: 5 } },
      { keyValue: 'item-1', entity: { px: 1.5 } },
      { keyValue: 'item-1', entity: { px: 'abc' } },
      { keyValue: 'item-1', entity: { px: '1.5' } },
      { keyValue: 'item-1', entity: { px: 2147483648 } },
      { keyValue: 'item-1', entity: { zt: 'yes' } },
      { keyValue: 'item-1', entity: { zt: 2 } },
      { keyValue: 'item-1', entity: { Id: 'item-khac' } },
      { keyValue: 'item-1', id: 'item-2', entity: { Name: 'X' } },
      { keyValue: 123, entity: { Name: 'X', Code: 'X', ItemId: 'type-1' } },
      { KEYVALUE: ['item-1'], entity: { Name: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên/Mã/ItemId/Ghi chú, px chuỗi -> số, AllowEdit dẫn xuất bị bỏ', async () => {
    const res = await post({
      entity: {
        Name: '  Mục A  ',
        Code: ' A01 ',
        ItemId: ' type-1 ',
        ParentId: ' item-0 ',
        Description: ' Ghi chú ',
        px: '3',
        zt: '1',
        AllowEdit: true,
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      Name: 'Mục A',
      Code: 'A01',
      ItemId: 'type-1',
      ParentId: 'item-0',
      Description: 'Ghi chú',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; ParentId/px/zt rỗng = vắng mặt, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' item-1 ',
      entity: { Id: 'item-1', ParentId: '', px: '', zt: '' },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('item-1');
    expect(payload.entity).toEqual({ Id: 'item-1' });

    callBaseMock.mockClear();
    const res0 = await post({
      keyValue: 'item-1',
      entity: { px: 0, zt: false, Description: '' },
    });
    expect(res0.status).toBe(200);
    expect(upstream().entity).toEqual({ px: 0, zt: false, Description: '' });
  });

  it('keyword không phải khóa sửa (Key gốc keyValue/id): tạo mới vẫn cần required', async () => {
    const res = await post({ keyword: 'item-1', entity: { zt: '0' } });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2470 ItemsData đọc BFF fail-closed đúng guard gốc', () => {
  it('GetGridJson thiếu itemId / GetSelectJson thiếu code / GetFormJson thiếu khóa -> 400', async () => {
    for (const q of [
      'action=ItemsData_GetGridJson',
      'action=ItemsData_GetGridJson&itemId=%20%20&keyword=A',
      'action=ItemsData_GetSelectJson',
      'action=ItemsData_GetSelectJson&code=',
      'action=ItemsData_GetFormJson',
      'action=ItemsData_GetFormJson&keyValue=',
      'action=ItemsData_GetFormJson&keyValue=item-1&id=item-2',
    ]) {
      const res = await get(q);
      expect(res.status, q).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('đọc hợp lệ qua upstream đúng param đã trim', async () => {
    callBaseMock.mockResolvedValue([]);
    const res = await get(
      'action=ItemsData_GetGridJson&itemId=%20type-1%20&keyword=%20A01%20',
    );
    expect(res.status).toBe(200);
    expect(upstream()).toMatchObject({ itemId: 'type-1', keyword: 'A01' });

    callBaseMock.mockClear();
    const res2 = await get('action=ItemsData_GetSelectJson&code=tsypbz');
    expect(res2.status).toBe(200);
    expect(upstream()).toMatchObject({ code: 'tsypbz' });

    callBaseMock.mockClear();
    callBaseMock.mockResolvedValue(null);
    const res3 = await get('action=ItemsData_GetFormJson&keyValue=item-1');
    expect(res3.status).toBe(200);
    expect(upstream()).toMatchObject({ keyValue: 'item-1' });
  });
});

describe('dot2470 lưới/select ItemsData typed fail-closed', () => {
  const row = {
    Id: 'item-1',
    TopOrganizeId: '*',
    OrganizeId: 'org-top',
    ItemId: 'type-1',
    ParentId: null,
    Name: 'Mục A',
    Code: 'A01',
    Description: null,
    px: 3,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    AllowEdit: true,
  };

  it('ItemsData_GetGridJson VO đúng qua (kể cả bản chung "*" AllowEdit=false và entity không AllowEdit), lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('ItemsData_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([{ ...row, OrganizeId: '*', AllowEdit: false }]).success,
    ).toBe(true);
    const entityRow: Record<string, unknown> = { ...row };
    delete entityRow.AllowEdit;
    expect(schema.safeParse([entityRow]).success).toBe(true);
    expect(
      schema.safeParse([{ ...row, ParentId: null, px: null, Name: null }])
        .success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, ItemId: 5 }],
      [{ ...row, Name: 5 }],
      [{ ...row, Code: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, AllowEdit: 'true' }],
      [{ ...row, AllowEdit: 1 }],
      // AllowEdit dẫn xuất OrganizeId!="*" gốc: lệch là dữ liệu hỏng
      [{ ...row, OrganizeId: '*', AllowEdit: true }],
      [{ ...row, OrganizeId: 'org-top', AllowEdit: false }],
      [{ ...row, CreateTime: null }],
      ['item-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ItemsData_GetSelectJson {id:Code|EnumYpsx int,text:Name} đúng qua, lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction('ItemsData_GetSelectJson');
    expect(
      schema.safeParse([{ id: 'A01', text: 'Mục A' }]).success,
    ).toBe(true);
    // code=tsypbz: EnumYpsx Mzyp=9/Dxyp=4/Jyyp=5/Jeyp=6
    expect(
      schema.safeParse([{ id: 9, text: 'Thuốc gây mê' }]).success,
    ).toBe(true);
    expect(schema.safeParse([{ id: null, text: null }]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ id: true, text: 'Mục A' }],
      [{ id: ['A01'], text: 'Mục A' }],
      [{ id: 1.5, text: 'Mục A' }],
      [{ id: 'A01', text: 5 }],
      [{ id: 'A01' }],
      [{ text: 'Mục A' }],
      ['A01'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: ItemsDataByType nhãn/thứ tự cột đúng Index non-Areas gốc, ItemId/ParentId ẩn cột', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/ItemsDataByType.tsx'),
      'utf8',
    );
    expect(src).toContain("{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }"); // dot-2609
    expect(src).toContain("{ name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(src).toContain("{ name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(src).not.toContain("label: 'Tên mục'");
    expect(src).not.toContain("label: 'Mã mục'");
    expect(src).not.toContain("label: 'Mô tả'");
    expect(src).not.toContain("label: 'Trạng thái'");
    // ItemId/ParentId không phải cột Index gốc
    expect(src).toContain('hideInTable: true');
    // Thứ tự cột lưới: Tên/Mã/Cho phép sửa/Ghi chú/Hiệu lực/
    // Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự
    const order = [
      'Name',
      'Code',
      'AllowEdit',
      'Description',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
      'px',
    ].map((n) => src.indexOf(`{ name: '${n}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
