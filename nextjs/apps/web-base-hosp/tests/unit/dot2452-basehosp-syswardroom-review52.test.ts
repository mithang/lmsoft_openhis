import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2452 review vòng 52 (SysWardRoom A494 Index/A495 Form,
 * Views/SysWardRoom gốc): Form Tổ chức* (OrganizeId select cây),
 * Khu bệnh* (bqCode select SysWardBed/GetWardBindSelect), Số
 * phòng* (bfNo), Mã phòng* (bfCode, focus tạo mới tự sinh qua
 * HOME/GetNewFieldUniqueValue — nhóm blocked, chưa mở), Khoa
 * (ksCode select Department/GetTreeSelectJson treeidFieldName=
 * Code), Ghi chú (bz), Thứ tự (px text), Trạng thái zt checkbox
 * Hiệu lực mặc định tích; Index tìm Số phòng/Mã phòng/Mã khu
 * bệnh, Tạo mới/Sửa (không Xóa), cột Số phòng/Mã phòng/Khu bệnh
 * (bqmc)/Khoa (ksmc)/Ghi chú/Hiệu lực/audit/Thứ tự. Controller
 * gốc chỉ ép zt "true"->"1" còn lại "0" lặng lẽ, không kiểm
 * required. HOSP.API SysWardRoom_SubmitForm (BaseController.
 * Settlement.cs) KeyInt(keyValue/id) + Ent overlay entity cũ khi
 * sửa + ApplyFlag zt + ForceIdentity (OrganizeId từ envelope
 * phiên; sanitize BFF bỏ OrganizeId client khai nên select Tổ
 * chức gốc được thay bằng org phiên — residual), KHÔNG Require
 * trường nào; SysWardRoomRepo chỉ chặn trùng bfCode trong org
 * (null/rỗng không khớp equality nên lọt), tạo mới Insert thẳng
 * (bqCode/bfNo/bfCode null lọt xt_bf), sửa Update toàn entity
 * (explicit rỗng xóa Khu bệnh/Số phòng/Mã phòng cũ, ksCode/bz/
 * px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ,
 * keyValue<=0 rơi nhánh tạo mới của repo nhưng ApplyFlag/
 * ForceIdentity coi là sửa). Lưới SysWardRoom_GetGridJson trả
 * Paged(List<SysWardRoomVO> entity + bqmc/ksmc LEFT JOIN, lọc
 * OrganizeId phiên, tìm bfCode/bfNo/bqCode) còn record lỏng dù
 * form 'row' đã typed dot-2366; select khu bệnh/khoa trả Node
 * (bqCode/bqmc, Code/Name) cũng record lỏng. Nhãn Next zt
 * 'Trạng thái' + thứ tự cột bqmc trước bfNo/bfCode, px trước zt
 * lệch Index gốc. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowsSchemaForAction } from '@/lib/base-api';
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
      body: JSON.stringify({ action: 'SysWardRoom_SubmitForm', ...body }),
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
  expect(action).toBe('SysWardRoom_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2452 SysWardRoom_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Khu bệnh/Số phòng/Mã phòng -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { bfNo: '101', bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfNo: '101' } },
      { entity: { bqCode: '  ', bfNo: '101', bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfNo: '', bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfNo: '101', bfCode: ' ' } },
      { entity: { bqCode: 5, bfNo: '101', bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfNo: 101, bfCode: 'BF01' } },
      { entity: { bqCode: 'BQ01', bfNo: '101', bfCode: ['BF01'] } },
      { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' },
      { entity: '101' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/ksCode-bz-px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: '7', entity: { bqCode: '' } },
      { keyValue: '7', entity: { bfNo: '  ' } },
      { keyValue: '7', entity: { bfCode: '' } },
      { keyValue: '7', entity: { bqCode: 5 } },
      { keyValue: '7', entity: { bfNo: 5 } },
      { keyValue: '7', entity: { bfCode: 5 } },
      // bqCode/bfNo/bfCode null bị sanitizeBasePayload bỏ thành
      // vắng mặt (overlay giữ cũ) nên không thuộc explicit-rỗng.
      { keyValue: '7', entity: { ksCode: 5 } },
      { keyValue: '7', entity: { bz: ['ghi'] } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { px: 'abc' } },
      { keyValue: '7', entity: { px: '1.5' } },
      { keyValue: '7', entity: { px: 2147483648 } },
      { keyValue: '7', entity: { zt: 'yes' } },
      { keyValue: '7', entity: { zt: 2 } },
      { keyValue: '7', entity: { bfId: '8' } },
      { keyValue: '7', entity: { bfId: 8 } },
      { entity: { bfId: '7', bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
      { keyValue: '7', id: '8', entity: { bfNo: '101' } },
      { keyValue: '0', entity: { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
      { keyValue: '-1', entity: { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
      { keyValue: 'abc', entity: { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
      { keyValue: 7.5, entity: { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
      { KEYVALUE: true, entity: { bqCode: 'BQ01', bfNo: '101', bfCode: 'BF01' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Khu bệnh/Số phòng/Mã phòng/Khoa/Ghi chú, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        bqCode: ' BQ01 ',
        bfNo: ' 101 ',
        bfCode: ' BF01 ',
        ksCode: ' KS01 ',
        bz: ' ghi chú ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      bqCode: 'BQ01',
      bfNo: '101',
      bfCode: 'BF01',
      ksCode: 'KS01',
      bz: 'ghi chú',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; ksCode/bz rỗng xóa chủ đích, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' 7 ',
      entity: { bfId: '7', ksCode: '', bz: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('7');
    expect(payload.entity).toEqual({
      bfId: 7,
      ksCode: '',
      bz: '',
      px: 0,
      zt: false,
    });
  });

  it('khóa số nguyên + khóa khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyValue: 7, entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyValue).toBe(7);
  });
});

describe('dot2452 lưới/select SysWardRoom typed fail-closed', () => {
  const row = {
    bfId: 7,
    OrganizeId: 'org-1',
    bfCode: 'BF01',
    bfNo: '101',
    bqCode: 'BQ01',
    ksCode: 'KS01',
    bz: 'ghi chú',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 3,
    bqmc: 'Khu A',
    ksmc: 'Khoa Nội',
  };

  it('SysWardRoom_GetGridJson VO đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('SysWardRoom_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          OrganizeId: null,
          bfCode: null,
          bfNo: null,
          bqCode: null,
          ksCode: null,
          bz: null,
          px: null,
          zt: null,
          bqmc: null,
          ksmc: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, bfId: '7' }],
      [{ ...row, bfId: 7.5 }],
      [{ ...row, OrganizeId: 5 }],
      [{ ...row, bfCode: 5 }],
      [{ ...row, bfNo: 5 }],
      [{ ...row, bqCode: 5 }],
      [{ ...row, ksCode: 5 }],
      [{ ...row, bz: 5 }],
      [{ ...row, bqmc: 5 }],
      [{ ...row, ksmc: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['7'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('select Khu bệnh/Khoa Node đúng qua, nút lệch bị chặn', () => {
    const node = {
      id: 'BQ01',
      text: 'Khu A',
      value: 'BQ01',
      parentId: '0',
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
    for (const action of [
      'SysWardBed_GetWardBindSelect',
      'Department_GetTreeSelectJson',
    ]) {
      const schema = baseRowsSchemaForAction(action);
      expect(schema.safeParse([node]).success, action).toBe(true);
      expect(
        schema.safeParse([{ ...node, id: null, text: null, value: null, parentId: null }])
          .success,
        action,
      ).toBe(true);
      expect(schema.safeParse([]).success, action).toBe(true);
      for (const bad of [
        [{}],
        [{ ...node, id: 5 }],
        [{ ...node, text: 5 }],
        [{ ...node, value: 'BQ02' }],
        [{ ...node, parentId: 0 }],
        [{ ...node, checkstate: '0' }],
        [{ ...node, isexpand: 'true' }],
        ['BQ01'],
      ]) {
        expect(schema.safeParse(bad).success, `${action} ${JSON.stringify(bad)}`).toBe(false);
      }
    }
  });

  it('source: trang phong-benh nhãn/thứ tự cột đúng Index gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/thanh-toan/phong-benh/page.tsx'),
      'utf8',
    );
    expect(page).toContain("keywordPlaceholder: 'Số phòng/Mã phòng/Mã khu bệnh'");
    expect(page).toContain("{ name: 'bfNo', label: 'Số phòng'");
    expect(page).toContain("{ name: 'bfCode', label: 'Mã phòng'");
    expect(page).toContain("{ name: 'bqmc', label: 'Khu bệnh', hideInForm: true }");
    expect(page).toContain("{ name: 'ksmc', label: 'Khoa', hideInForm: true }");
    expect(page).toContain("{ name: 'bz', label: 'Ghi chú', type: 'textarea', placeholder: '' }");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }");
    expect(page).not.toContain("label: 'Trạng thái'");
    // Thứ tự cột Index gốc: Số phòng/Mã phòng/Khu bệnh/Khoa/
    // Ghi chú/Hiệu lực/audit/Thứ tự (bqCode/ksCode chỉ form).
    const order = [
      'bfNo',
      'bfCode',
      'bqmc',
      'ksmc',
      'bz',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
      'px',
    ].map((n) => page.indexOf(`{ name: '${n}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
