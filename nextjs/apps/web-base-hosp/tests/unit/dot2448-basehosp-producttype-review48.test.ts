import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2448 review vòng 48 (ProductType A417 Index/A418 Form view
 * thật, batch B6 Sản phẩm): Areas/ProductManage/Views/ProductType/
 * Form.cshtml gốc Cấp trên (parentId select cây, option rỗng),
 * Tên loại* (name) bắt buộc, Ghi chú (remark), Thứ tự (px text),
 * zt checkbox Hiệu lực mặc định tích; Index tree-grid cột Đơn vị
 * (name)/Ghi chú/Hiệu lực/audit, tìm Tên, Tạo mới/Sửa/Xóa.
 * Controller gốc zt "true"->"1" còn lại "0" lặng lẽ, không kiểm
 * required/tự-làm-cha. HOSP.API ProductType_SubmitForm
 * (BaseController.RehabProduct.cs) Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity, KHÔNG Require trường nào;
 * ProductTypeApp.SubmitForm tạo mới Insert thẳng (name null lọt
 * wz_type, parentId lệch dạng/tự trỏ chính nó tạo vòng cây), sửa
 * chép parentId/name/remark/px/zt sang dbType (explicit rỗng xóa
 * tên cũ, px/zt lệch dạng lọt Ent/ApplyFlag). Lưới
 * ProductType_GetTypeGridJson trả TreeRow (entity + id/parentId/
 * isLeaf/expanded/hasChildren) và select
 * ProductType_GetPatientTreeSelectJson trả Node(Id,name,Id,
 * parentId) zt="1" — cả hai còn record lỏng. Nhãn zt Next
 * "Trạng thái" lệch Index/Form gốc "Hiệu lực". callBase mock:
 * không upstream/DB/login thật.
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
      body: JSON.stringify({ action: 'ProductType_SubmitForm', ...body }),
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
  expect(action).toBe('ProductType_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2448 ProductType_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên loại -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { parentId: 'type-0', remark: 'Vật tư' } },
      { entity: { name: '  ' } },
      { entity: { name: '' } },
      { entity: { name: 123 } },
      { entity: { name: ['Bơm kim tiêm'] } },
      { entity: { name: null } },
      { name: 'Bơm kim tiêm' },
      { entity: 'Bơm kim tiêm' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/tự-làm-cha/px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'type-1', entity: { name: '' } },
      { keyValue: 'type-1', entity: { name: '  ' } },
      { keyValue: 'type-1', entity: { name: 5 } },
      // name:null bị sanitizeBasePayload bỏ thành vắng mặt (overlay
      // giữ tên cũ) nên không thuộc nhóm explicit-rỗng này.
      { keyValue: 'type-1', entity: { parentId: 'type-1' } },
      { keyValue: 'type-1', entity: { parentId: ' type-1 ' } },
      { entity: { Id: 'type-9', parentId: 'type-9', name: 'X' } },
      { keyValue: 'type-1', entity: { parentId: 5 } },
      { keyValue: 'type-1', entity: { parentId: ['type-0'] } },
      { keyValue: 'type-1', entity: { remark: 5 } },
      { keyValue: 'type-1', entity: { px: 1.5 } },
      { keyValue: 'type-1', entity: { px: 'abc' } },
      { keyValue: 'type-1', entity: { px: '1.5' } },
      { keyValue: 'type-1', entity: { px: 2147483648 } },
      { keyValue: 'type-1', entity: { zt: 'yes' } },
      { keyValue: 'type-1', entity: { zt: 2 } },
      { keyValue: 'type-1', entity: { Id: 'type-khac' } },
      { keyWord: 'type-1', keyValue: 'type-2', entity: { name: 'X' } },
      { keyValue: 'type-1', id: 'type-2', entity: { name: 'X' } },
      { keyValue: 123, entity: { name: 'X' } },
      { KEYWORD: 123, entity: { name: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Cấp trên/Tên loại/Ghi chú, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        parentId: ' type-0 ',
        name: '  Bơm kim tiêm  ',
        remark: ' Vật tư ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      parentId: 'type-0',
      name: 'Bơm kim tiêm',
      remark: 'Vật tư',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; parentId rỗng = về gốc, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' type-1 ',
      entity: { Id: 'type-1', parentId: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('type-1');
    expect(payload.entity).toEqual({
      Id: 'type-1',
      parentId: '',
      px: 0,
      zt: false,
    });
  });

  it('khóa gốc keyWord khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyWord: 'type-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyWord).toBe('type-1');
  });
});

describe('dot2448 lưới/select ProductType typed fail-closed', () => {
  const row = {
    Id: 'type-1',
    id: 'type-1',
    parentId: 'type-0',
    name: 'Bơm kim tiêm',
    remark: null,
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

  it('ProductType_GetTypeGridJson TreeRow đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('ProductType_GetTypeGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([{ ...row, parentId: null, px: null }]).success).toBe(
      true,
    );
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, id: 'type-khac' }],
      [{ ...row, name: 5 }],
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

  it('ProductType_GetPatientTreeSelectJson Node đúng qua, dòng lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction(
      'ProductType_GetPatientTreeSelectJson',
    );
    const node = {
      id: 'type-1',
      text: 'Bơm kim tiêm',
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
    expect(schema.safeParse([{ ...node, text: null, parentId: null }]).success).toBe(
      true,
    );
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

  it('source: trang loai-san-pham nhãn zt Hiệu lực đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/san-pham/loai-san-pham/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'name', label: 'Tên loại'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Trạng thái'");
  });
});
