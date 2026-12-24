import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2450 review vòng 50 (ItemsType A389 Index/A390 Form view
 * thật, batch B6 Từ điển): Areas/Sys/Views/ItemsType/Form.cshtml
 * gốc Cấp trên (ParentId select cây GetTreeSelectJson, option rỗng
 * "==Vui lòng chọn=="), Tên* (Name), Mã* (Code), Thứ tự (px text),
 * zt checkbox Hiệu lực mặc định tích, Ghi chú (Description);
 * Index tree-grid cột Tên/Mã/Thứ tự/Ghi chú/Hiệu lực + thời gian
 * tạo/sửa cuối, tìm Tên/Mã, Tạo mới/Sửa (không Xóa). Controller
 * gốc ParentId rỗng/"0" -> null, zt "true"->"1" còn lại "0" lặng
 * lẽ, không kiểm required/tự-làm-cha. HOSP.API
 * ItemsType_SubmitForm (BaseController.Sys2.cs) Ent overlay entity
 * cũ khi sửa + ParentId rỗng/"0"->null + ApplyFlag zt +
 * ForceIdentity, KHÔNG Require trường nào; SysItemsRepo.SubmitForm
 * chỉ chặn trùng Code, tạo mới Insert thẳng (Name/Code null lọt
 * Sys_Items, ParentId tự trỏ chính nó tạo vòng cây), sửa Update
 * toàn entity (explicit rỗng xóa Tên/Mã cũ, px/zt lệch dạng lọt
 * Ent/ApplyFlag). Lưới ItemsType_GetTreeGridJson trả TreeRow
 * (entity + id/parentId/isLeaf/expanded/hasChildren), select
 * ItemsType_GetTreeSelectJson trả Node(Id,Name,Id,ParentId)
 * zt="1", cây trái ItemsType_GetTreeJson trả Node(Id,Name,Code,
 * ParentId) zt="1" — cả ba còn record lỏng. Nhãn Next Tên loại/
 * Mã loại/Mô tả/Trạng thái + thứ tự Description trước px lệch
 * Index/Form gốc Tên/Mã/Ghi chú/Hiệu lực, px trước Description.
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
import { baseBffPost } from '@/lib/base-bff';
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
      body: JSON.stringify({ action: 'ItemsType_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('ItemsType_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2450 ItemsType_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên hoặc Mã -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ParentId: 'type-0', Name: 'Học hàm' } },
      { entity: { Code: 'DoctorTitle' } },
      { entity: { Name: '  ', Code: 'DoctorTitle' } },
      { entity: { Name: 'Học hàm', Code: '' } },
      { entity: { Name: 123, Code: 'DoctorTitle' } },
      { entity: { Name: 'Học hàm', Code: ['DoctorTitle'] } },
      { entity: { Name: null, Code: 'DoctorTitle' } },
      { Name: 'Học hàm', Code: 'DoctorTitle' },
      { entity: 'Học hàm' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/tự-làm-cha/px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'type-1', entity: { Name: '' } },
      { keyValue: 'type-1', entity: { Code: '  ' } },
      { keyValue: 'type-1', entity: { Name: 5 } },
      { keyValue: 'type-1', entity: { Code: 5 } },
      // Name/Code null bị sanitizeBasePayload bỏ thành vắng mặt
      // (overlay giữ cũ) nên không thuộc nhóm explicit-rỗng này.
      { keyValue: 'type-1', entity: { ParentId: 'type-1' } },
      { keyValue: 'type-1', entity: { ParentId: ' type-1 ' } },
      { entity: { Id: 'type-9', ParentId: 'type-9', Name: 'X', Code: 'X' } },
      { keyValue: 'type-1', entity: { ParentId: 5 } },
      { keyValue: 'type-1', entity: { ParentId: ['type-0'] } },
      { keyValue: 'type-1', entity: { Description: 5 } },
      { keyValue: 'type-1', entity: { px: 1.5 } },
      { keyValue: 'type-1', entity: { px: 'abc' } },
      { keyValue: 'type-1', entity: { px: '1.5' } },
      { keyValue: 'type-1', entity: { px: 2147483648 } },
      { keyValue: 'type-1', entity: { zt: 'yes' } },
      { keyValue: 'type-1', entity: { zt: 2 } },
      { keyValue: 'type-1', entity: { Id: 'type-khac' } },
      { keyWord: 'type-1', keyValue: 'type-2', entity: { Name: 'X' } },
      { keyValue: 'type-1', id: 'type-2', entity: { Name: 'X' } },
      { keyValue: 123, entity: { Name: 'X', Code: 'X' } },
      { KEYWORD: 123, entity: { Name: 'X', Code: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Cấp trên/Tên/Mã/Ghi chú, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        ParentId: ' type-0 ',
        Name: '  Học hàm  ',
        Code: ' DoctorTitle ',
        Description: ' Ghi chú ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      ParentId: 'type-0',
      Name: 'Học hàm',
      Code: 'DoctorTitle',
      Description: 'Ghi chú',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; ParentId rỗng/"0" = về gốc, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' type-1 ',
      entity: { Id: 'type-1', ParentId: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('type-1');
    expect(payload.entity).toEqual({
      Id: 'type-1',
      ParentId: '',
      px: 0,
      zt: false,
    });

    callBaseMock.mockClear();
    const res0 = await post({
      keyValue: 'type-1',
      entity: { ParentId: '0' },
    });
    expect(res0.status).toBe(200);
    expect(upstream().entity).toEqual({ ParentId: '0' });
  });

  it('khóa gốc keyWord khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyWord: 'type-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyWord).toBe('type-1');
  });
});

describe('dot2450 lưới/select/cây ItemsType typed fail-closed', () => {
  const row = {
    Id: 'type-1',
    id: 'type-1',
    ParentId: 'type-0',
    parentId: 'type-0',
    Name: 'Học hàm',
    Code: 'DoctorTitle',
    Description: null,
    px: 3,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    isLeaf: true,
    expanded: false,
    hasChildren: false,
  };

  it('ItemsType_GetTreeGridJson TreeRow đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('ItemsType_GetTreeGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        { ...row, ParentId: null, parentId: null, px: null },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, id: 'type-khac' }],
      [{ ...row, parentId: 'type-khac' }],
      [{ ...row, Name: 5 }],
      [{ ...row, Code: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, isLeaf: 'true' }],
      [{ ...row, expanded: 0 }],
      [{ ...row, hasChildren: null }],
      [{ ...row, CreateTime: null }],
      ['type-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ItemsType_GetTreeSelectJson Node(Id,Name,Id) đúng qua, lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction('ItemsType_GetTreeSelectJson');
    const node = {
      id: 'type-1',
      text: 'Học hàm',
      value: 'type-1',
      parentId: 'type-0',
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
    expect(schema.safeParse([node]).success).toBe(true);
    expect(
      schema.safeParse([{ ...node, text: null, parentId: null }]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...node, id: null }],
      [{ ...node, id: '  ' }],
      [{ ...node, value: 'type-khac' }],
      [{ ...node, checkstate: '0' }],
      [{ ...node, hasChildren: 'false' }],
      [{ ...node, text: 5 }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ItemsType_GetTreeJson Node(Id,Name,Code) đúng qua, lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction('ItemsType_GetTreeJson');
    const node = {
      id: 'type-1',
      text: 'Học hàm',
      value: 'DoctorTitle',
      parentId: 'type-0',
      isexpand: true,
      complete: true,
      showcheck: false,
      checkstate: 0,
      hasChildren: true,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    expect(schema.safeParse([node]).success).toBe(true);
    expect(
      schema.safeParse([{ ...node, value: null, parentId: null }]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...node, id: null }],
      [{ ...node, value: 5 }],
      [{ ...node, showcheck: 'false' }],
      [{ ...node, checkstate: '0' }],
      [{ ...node, text: 5 }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang loai-tu-dien nhãn/thứ tự đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/tu-dien/loai-tu-dien/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'Name', label: 'Tên'");
    expect(page).toContain("{ name: 'Code', label: 'Mã'");
    expect(page).toContain("{ name: 'Description', label: 'Ghi chú'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Tên loại'");
    expect(page).not.toContain("label: 'Mã loại'");
    expect(page).not.toContain("label: 'Mô tả'");
    expect(page).not.toContain("label: 'Trạng thái'");
    // Thứ tự cột lưới Areas Index: Tên/Mã/Thứ tự/Ghi chú/Hiệu lực
    const order = ['Name', 'Code', 'px', 'Description', 'zt'].map((n) =>
      page.indexOf(`{ name: '${n}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
