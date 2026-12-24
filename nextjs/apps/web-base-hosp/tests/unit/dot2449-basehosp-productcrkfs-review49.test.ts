import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2449 review vòng 49 (ProductCrkfs A414 Index/A415 Form view
 * thật, batch B6 Sản phẩm còn lại): Areas/ProductManage/Views/
 * ProductCrkfs/Form.cshtml gốc Cờ* (crkbz select 0 Nhập kho/1 Xuất
 * kho, mặc định 0), Tên phương thức* (crkfsmc, DataValidate "Tên
 * phương thức nhập/xuất là bắt buộc"), zt checkbox Hiệu lực mặc
 * định tích; Index cột Tên phương thức nhập/xuất/Cờ xuất/nhập kho
 * (formatter 1=Xuất kho còn lại Nhập kho)/Hiệu lực/audit, tìm Tên,
 * Tạo mới/Sửa/Xóa. Controller gốc zt "true"->"1" còn lại "0" lặng
 * lẽ, không kiểm required/crkbz. HOSP.API ProductCrkfs_SubmitForm
 * (BaseController.RehabProduct.cs) Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity, KHÔNG Require trường nào;
 * WzCrkfsApp.SubmitForm tạo mới Insert thẳng (crkfsmc/crkbz null
 * lọt wz_crkfs, crkbz lạ "9" hiển thị Nhập kho lặng lẽ ở Index),
 * sửa chép crkbz/crkfsmc/zt sang dbCrkfs (explicit rỗng xóa tên
 * cũ). Lưới ProductCrkfs_GetCrkfsGridJson trả Paged(List<
 * WzCrkfsEntity>) còn record lỏng. Nhãn Next crkbz "Cờ nhập/xuất
 * kho" lệch Index gốc "Cờ xuất/nhập kho", zt "Trạng thái" lệch
 * Index/Form gốc "Hiệu lực". callBase mock: không upstream/DB/
 * login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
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
      body: JSON.stringify({ action: 'ProductCrkfs_SubmitForm', ...body }),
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
  expect(action).toBe('ProductCrkfs_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2449 ProductCrkfs_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên phương thức hoặc Cờ -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { crkbz: '0' } },
      { entity: { crkfsmc: 'Nhập mua', crkbz: '' } },
      { entity: { crkfsmc: '  ', crkbz: '0' } },
      { entity: { crkfsmc: '', crkbz: '1' } },
      { entity: { crkfsmc: 123, crkbz: '0' } },
      { entity: { crkfsmc: ['Nhập mua'], crkbz: '0' } },
      { entity: { crkfsmc: null, crkbz: '0' } },
      { entity: { crkfsmc: 'Nhập mua' } },
      { entity: { crkfsmc: 'Nhập mua', crkbz: '9' } },
      { entity: { crkfsmc: 'Nhập mua', crkbz: 'true' } },
      { entity: { crkfsmc: 'Nhập mua', crkbz: 2 } },
      { entity: { crkfsmc: 'Nhập mua', crkbz: ['0'] } },
      { crkfsmc: 'Nhập mua', crkbz: '0' },
      { entity: 'Nhập mua' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/crkbz-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'crkfs-1', entity: { crkfsmc: '' } },
      { keyValue: 'crkfs-1', entity: { crkfsmc: '  ' } },
      { keyValue: 'crkfs-1', entity: { crkfsmc: 5 } },
      // crkfsmc:null bị sanitizeBasePayload bỏ thành vắng mặt
      // (overlay giữ tên cũ) nên không thuộc nhóm explicit-rỗng.
      { keyValue: 'crkfs-1', entity: { crkbz: '' } },
      { keyValue: 'crkfs-1', entity: { crkbz: '2' } },
      { keyValue: 'crkfs-1', entity: { crkbz: true } },
      { keyValue: 'crkfs-1', entity: { zt: 'yes' } },
      { keyValue: 'crkfs-1', entity: { zt: 2 } },
      { keyValue: 'crkfs-1', entity: { Id: 'crkfs-khac' } },
      { keyWord: 'crkfs-1', keyValue: 'crkfs-2', entity: { zt: '0' } },
      { keyValue: 'crkfs-1', id: 'crkfs-2', entity: { zt: '0' } },
      { keyValue: 123, entity: { crkfsmc: 'X', crkbz: '0' } },
      { KEYWORD: 123, entity: { crkfsmc: 'X', crkbz: '0' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên, crkbz số 0 -> "0" giữ nguyên', async () => {
    const res = await post({
      entity: { crkbz: 0, crkfsmc: '  Nhập mua  ', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      crkbz: '0',
      crkfsmc: 'Nhập mua',
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; crkbz "1"/zt false giữ', async () => {
    const res = await post({
      keyValue: ' crkfs-1 ',
      entity: { Id: 'crkfs-1', crkbz: '1', zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('crkfs-1');
    expect(payload.entity).toEqual({
      Id: 'crkfs-1',
      crkbz: '1',
      zt: false,
    });
  });

  it('khóa gốc keyWord khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyWord: 'crkfs-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyWord).toBe('crkfs-1');
  });
});

describe('dot2449 lưới ProductCrkfs typed fail-closed', () => {
  const row = {
    Id: 'crkfs-1',
    crkfsmc: 'Nhập mua',
    crkbz: '0',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
  };

  it('ProductCrkfs_GetCrkfsGridJson dòng đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('ProductCrkfs_GetCrkfsGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([{ ...row, crkfsmc: null, crkbz: null, zt: null }])
        .success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: '  ' }],
      [{ ...row, crkfsmc: 5 }],
      [{ ...row, crkbz: 0 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['crkfs-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang phuong-thuc-nhap-xuat nhãn crkbz/zt đúng Index gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx'),
      'utf8',
    );
    expect(page).toContain(
      "{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0'",
    );
    expect(page).toContain("{ name: 'crkfsmc', label: 'Tên phương thức'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Trạng thái'");
    expect(page).not.toContain("label: 'Cờ nhập/xuất kho'");
  });
});
