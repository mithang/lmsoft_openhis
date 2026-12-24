import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2447 review vòng 47 (ProductUnit A420 Index/A421 Form view
 * thật, batch B6 master-data nhỏ): Areas/ProductManage/Views/
 * ProductUnit/Form.cshtml gốc bắt buộc Tên đơn vị* (name), Ghi chú
 * (remark) tùy chọn, zt checkbox Hiệu lực mặc định tích; Index cột
 * Đơn vị/Ghi chú/Hiệu lực/Người tạo/Thời gian tạo/Sửa cuối/Thời
 * gian sửa cuối, tìm Tên, Tạo mới/Sửa/Xóa. Controller gốc zt
 * "true"->"1" còn lại "0" lặng lẽ, không kiểm required. HOSP.API
 * ProductUnit_SubmitForm (BaseController.RehabProduct.cs) Ent
 * overlay entity cũ khi sửa + ApplyFlag zt + ForceIdentity, KHÔNG
 * Require trường nào; WzUnitApp.SubmitForm tạo mới Insert thẳng,
 * sửa chép name/remark/zt sang dbUnit — gọi thẳng /api/base tạo
 * wz_unit name null, sửa explicit rỗng xóa tên cũ, remark/zt lệch
 * dạng lọt Ent/ApplyFlag thành "0" lặng lẽ. Lưới
 * ProductUnit_GetUnitGridJson (Paged List<WzUnitEntity>) + select
 * ProductUnit_GetProductUnitSelectJson (List<WzUnitEntity> zt="1")
 * còn record lỏng. Nhãn zt Next "Trạng thái" lệch Index/Form gốc
 * "Hiệu lực". callBase mock: không upstream/DB/login thật.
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
      body: JSON.stringify({ action: 'ProductUnit_SubmitForm', ...body }),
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
  expect(action).toBe('ProductUnit_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2447 ProductUnit_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên đơn vị -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { remark: 'Hộp 10 vỉ' } },
      { entity: { name: '  ' } },
      { entity: { name: '' } },
      { entity: { name: 123 } },
      { entity: { name: ['Hộp'] } },
      { entity: { name: null } },
      { name: 'Hộp' },
      { entity: 'Hộp' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/remark-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'unit-1', entity: { name: '' } },
      { keyValue: 'unit-1', entity: { name: '  ' } },
      { keyValue: 'unit-1', entity: { name: 5 } },
      // name:null bị sanitizeBasePayload bỏ thành vắng mặt (overlay
      // giữ tên cũ) nên không thuộc nhóm explicit-rỗng này.
      { keyValue: 'unit-1', entity: { remark: 5 } },
      { keyValue: 'unit-1', entity: { remark: { x: 1 } } },
      { keyValue: 'unit-1', entity: { zt: 'yes' } },
      { keyValue: 'unit-1', entity: { zt: 2 } },
      { keyValue: 'unit-1', entity: { Id: 'unit-khac' } },
      { keyWord: 'unit-1', keyValue: 'unit-2', entity: { name: 'Hộp' } },
      { keyValue: 'unit-1', id: 'unit-2', entity: { name: 'Hộp' } },
      { keyValue: 123, entity: { name: 'Hộp' } },
      { KEYWORD: 123, entity: { name: 'Hộp' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên đơn vị/Ghi chú, zt giữ', async () => {
    const res = await post({
      entity: { name: '  Hộp  ', remark: ' 10 vỉ ', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      name: 'Hộp',
      remark: '10 vỉ',
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay: chỉ zt, remark rỗng = xóa chủ đích', async () => {
    const res = await post({
      keyValue: ' unit-1 ',
      entity: { Id: 'unit-1', zt: '0', remark: '' },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('unit-1');
    expect(payload.entity).toEqual({ Id: 'unit-1', zt: '0', remark: '' });
  });

  it('khóa gốc keyWord khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyWord: 'unit-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyWord).toBe('unit-1');
  });
});

describe('dot2447 lưới/select ProductUnit typed fail-closed', () => {
  const row = {
    Id: 'unit-1',
    name: 'Hộp',
    remark: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
  };

  it('ProductUnit_GetUnitGridJson đúng entity qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('ProductUnit_GetUnitGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: '  ' }],
      [{ ...row, name: 5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['unit-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ProductUnit_GetProductUnitSelectJson đúng entity qua, dòng lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction(
      'ProductUnit_GetProductUnitSelectJson',
    );
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [[{}], [{ ...row, Id: null }], [{ ...row, zt: 1 }]]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang don-vi-san-pham nhãn zt Hiệu lực đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/san-pham/don-vi-san-pham/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'name', label: 'Tên đơn vị'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Trạng thái'");
  });
});
