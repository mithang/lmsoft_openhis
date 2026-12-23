import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2437 review vòng 36 (SysMedicineClassification Phân loại
 * thuốc, A292 GetGridJson/A293 GetListSelectJson/A294 SubmitForm
 * + A471–A473 Index/Form/Details PARTIAL): Areas
 * PharmacyDrugStorage/Views/SysMedicineClassification/Form.cshtml
 * gốc bắt buộc Tên* (ypflmc) + Mã* (ypflCode, tự sinh
 * GetNewFieldUniqueValue khi thêm — nhóm BLOCKED, không đụng) +
 * Mã đầu chữ* (py, tự suy toShouPin), bz Ghi chú mang class
 * required (formValid ép dù nhãn không dấu *), px Thứ tự tùy
 * chọn, zt checkbox Hiệu lực mặc định tích. Controller gốc chỉ
 * kiểm ypflCode/ypflmc, zt "true"->"1" còn lại "0" lặng lẽ.
 * HOSP.API SysMedicineClassification_SubmitForm
 * (BaseController.Catalog.cs) lấy khóa KeyInt(r)=keyValue/id, Ent
 * overlay entity cũ khi sửa, ApplyFlag zt — nhưng chỉ Require
 * ypflCode/ypflmc, KHÔNG Require py/bz; repo submitForm chỉ chặn
 * trùng ypflCode/ypflmc, lưới GetPagintionList/GetValidList lọc
 * zt='1' và tìm theo ypflCode/ypflmc/py. UI Next required đủ
 * Tên/Mã/py/bz nhưng gọi thẳng POST /api/base bỏ qua UI tạo được
 * xt_ypfl py/bz null/rỗng (mất tra cứu mã đầu chữ, selector phân
 * loại của danh mục thuốc/thư viện chung), sửa explicit rỗng xóa
 * Tên/Mã/py/bz cũ, zt lạ thành "0" lặng lẽ (bản ghi biến mất
 * khỏi lưới zt='1'), px lệch dạng lọt tới Ent. Lưới GetGridJson
 * kind 'paged' trả Paged(List<SysMedicineClassificationEntity>)
 * nhưng chưa typed — BasePagedSchema cho [{}]/{ypflId:"1"} qua
 * như lưới thật (form 'row' đã typed
 * SysMedicineClassificationFormSchema). Fix: BFF ép required
 * Tên/Mã/py/bz + zt/px phía server (tiền lệ
 * dot-2427/28/29/2433/2434/2435/2436) + typed schema dòng lưới
 * fail-closed tái dùng spec entity form. callBase mock: không
 * chạm upstream, không ghi DB thật.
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
};

const ACTION = 'SysMedicineClassification_SubmitForm';
const VALID = {
  ypflmc: 'Kháng sinh',
  ypflCode: 'KS01',
  py: 'KS',
  bz: 'Nhóm kháng sinh',
  zt: '1',
};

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

describe('dot2437 SysMedicineClassification_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/py/bz -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { ypflCode: 'KS01', py: 'KS', bz: 'x' } },
      { entity: { ypflmc: 'Kháng sinh', py: 'KS', bz: 'x' } },
      { entity: { ypflmc: 'Kháng sinh', ypflCode: 'KS01', bz: 'x' } },
      { entity: { ypflmc: 'Kháng sinh', ypflCode: 'KS01', py: 'KS' } },
      { entity: { ...VALID, ypflmc: '   ' } },
      { entity: { ...VALID, ypflCode: '' } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, py: '' } },
      { entity: { ...VALID, bz: '  ' } },
      { entity: { ...VALID, ypflmc: 123 } },
      { entity: { ...VALID, py: ['KS'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'KS01' },
      // entity.ypflId không phải khóa API (KeyInt chỉ keyValue/id):
      // vẫn là tạo mới, thiếu py vẫn bị chặn.
      { entity: { ypflId: 5, ypflmc: 'Kháng sinh', ypflCode: 'KS01', bz: 'x' } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc Tên/Mã/Mã đầu chữ/Ghi chú', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, ypflmc: '' }, 'Tên'],
      [{ ...VALID, ypflCode: '' }, 'Mã'],
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
      [{ ...VALID, bz: '' }, 'Ghi chú'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng/không dương -> 400', async () => {
    for (const body of [
      { keyValue: '5', entity: { ypflmc: '' } },
      { id: 5, entity: { py: '  ' } },
      { keyValue: '5', entity: { bz: '' } },
      { keyValue: '5', entity: { ypflCode: 5 } },
      { keyValue: 'abc', entity: { ...VALID } },
      { keyValue: '1.5', entity: { ...VALID } },
      { keyValue: 0, entity: { ...VALID } },
      { id: -3, entity: { ...VALID } },
      { keyValue: { id: 5 }, entity: { ...VALID } },
      { id: [5], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt Tên/Mã/py/bz -> qua (Ent overlay giữ cũ), cả keyValue lẫn id', async () => {
    const res = await post({ keyValue: '5', entity: { ypflId: 5, zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '5',
      entity: { ypflId: 5, zt: '0' },
    });

    callBaseMock.mockClear();
    const res2 = await post({ id: 6, entity: { px: 3 } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ id: 6, entity: { px: 3 } });
  });

  it('tạo hợp lệ: trim Tên/Mã/py/bz, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: {
        ypflmc: '  Kháng sinh ',
        ypflCode: ' KS01 ',
        py: ' KS ',
        bz: ' Nhóm kháng sinh ',
        px: '2',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: { ...VALID, px: 2 },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { YPFLMC: ' Kháng sinh ', ypflcode: ' KS01 ', PY: ' KS ', BZ: ' x ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { YPFLMC: 'Kháng sinh', ypflcode: 'KS01', PY: 'KS', BZ: 'x' },
    });
  });

  it('px lệch dạng/vượt int32 và zt lạ -> 400, không lặng lẽ 0', async () => {
    for (const entity of [
      { ...VALID, px: 1.5 },
      { ...VALID, px: 'abc' },
      { ...VALID, px: 2147483648 },
      { ...VALID, px: true },
      { ...VALID, zt: '2' },
      { ...VALID, zt: 'abc' },
      { ...VALID, zt: 2 },
      { ...VALID, zt: { on: true } },
    ]) {
      const res = await post({ entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('px/zt rỗng = vắng mặt; zt bool hợp lệ', async () => {
    const blank = await post({ entity: { ...VALID, px: '', zt: '  ' } });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: {
        ypflmc: VALID.ypflmc,
        ypflCode: VALID.ypflCode,
        py: VALID.py,
        bz: VALID.bz,
      },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  ypflId: 5,
  ypflCode: 'KS01',
  ypflmc: 'Kháng sinh',
  py: 'KS',
  bz: 'Nhóm kháng sinh',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2437 lưới SysMedicineClassification typed fail-closed', () => {
  const schema = basePagedSchemaForAction('SysMedicineClassification_GetGridJson');

  it('registry typed paged chứa action lưới phân loại thuốc', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'SysMedicineClassification_GetGridJson',
    );
  });

  it('Paged entity đúng -> giữ nguyên; rỗng thật giữ nguyên', () => {
    expect(
      schema.parse({ rows: [GRID_ROW], total: 1, page: 1, records: 1 }),
    ).toEqual({ rows: [GRID_ROW], total: 1, page: 1, records: 1 });
    expect(schema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
  });

  it('dòng rác/sai kiểu/thiếu field bị chặn', () => {
    const bad: unknown[] = [
      { rows: [{}], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, ypflId: '5' }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, py: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, zt: 1 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, px: 1.5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, CreateTime: null }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, bz: undefined }], total: 1, page: 1, records: 1 },
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
