import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2436 review vòng 35 (SysMedicineUnit Đơn vị thuốc,
 * A308 GetFormJson/A309 GetGridJson/A310 GetListSelectJson/
 * A311 SubmitForm): Areas PharmacyDrugStorage/Views/
 * SysMedicineUnit/Form.cshtml gốc bắt buộc Tên* (ypdwmc) + Mã*
 * (ypdwCode), px Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định
 * tích. HOSP.API SysMedicineUnit_SubmitForm
 * (BaseController.Catalog.cs) lấy khóa KeyInt(r)=keyValue/id, Ent
 * overlay entity cũ khi sửa, ApplyFlag zt — nhưng chỉ Require
 * ypdwCode ("Vui lòng nhập mã"), KHÔNG Require ypdwmc; repo
 * submitForm chỉ chặn trùng ypdwCode/ypdwmc (trùng rỗng mới chặn).
 * UI Next required đủ Tên/Mã nhưng gọi thẳng POST /api/base bỏ
 * qua UI tạo được xt_ypdw ypdwmc null/rỗng (GetValidList lọc/tìm
 * theo ypdwmc nên đơn vị mất khỏi selector bzdw/jldw/zycldw/
 * mzcldw/zxdw của danh mục thuốc), sửa explicit rỗng xóa Tên/Mã
 * cũ, zt lạ thành "0" lặng lẽ, px lệch dạng lọt tới Ent.
 * Lưới GetGridJson kind 'paged' trả List<SysMedicineUnitEntity>
 * mảng trần (repo GetList select * xt_ypdw, không lọc zt) nhưng
 * chưa typed — BasePagedSchema cho [{}]/{ypdwId:"1"} qua như lưới
 * thật (form 'row' đã typed SysMedicineUnitFormSchema). Fix: BFF
 * ép required Tên/Mã + zt/px phía server (tiền lệ
 * dot-2427/28/29/2433/2434/2435) + typed schema dòng lưới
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

const ACTION = 'SysMedicineUnit_SubmitForm';
const VALID = { ypdwmc: 'Viên', ypdwCode: 'VIEN01', zt: '1' };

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

describe('dot2436 SysMedicineUnit_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { ypdwCode: 'VIEN01' } },
      { entity: { ypdwmc: 'Viên' } },
      { entity: { ...VALID, ypdwmc: '   ' } },
      { entity: { ...VALID, ypdwmc: null } },
      { entity: { ...VALID, ypdwmc: '' } },
      { entity: { ...VALID, ypdwCode: '' } },
      { entity: { ...VALID, ypdwmc: 123 } },
      { entity: { ...VALID, ypdwCode: ['VIEN01'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'VIEN01' },
      // entity.ypdwId không phải khóa API (KeyInt chỉ keyValue/id):
      // vẫn là tạo mới, thiếu Tên vẫn bị chặn.
      { entity: { ypdwId: 5, ypdwCode: 'VIEN01' } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc Tên/Mã', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, ypdwmc: '' }, 'Tên'],
      [{ ...VALID, ypdwCode: '' }, 'Mã'],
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
      { keyValue: '5', entity: { ypdwmc: '' } },
      { id: 5, entity: { ypdwmc: '  ' } },
      { keyValue: '5', entity: { ypdwCode: '' } },
      { keyValue: '5', entity: { ypdwmc: 5 } },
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

  it('sửa vắng mặt Tên/Mã -> qua (Ent overlay giữ cũ), cả keyValue lẫn id', async () => {
    const res = await post({ keyValue: '5', entity: { ypdwId: 5, zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '5',
      entity: { ypdwId: 5, zt: '0' },
    });

    callBaseMock.mockClear();
    const res2 = await post({ id: 6, entity: { px: 3 } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ id: 6, entity: { px: 3 } });
  });

  it('tạo hợp lệ: trim Tên/Mã, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: { ypdwmc: '  Viên ', ypdwCode: ' VIEN01 ', px: '2', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: { ypdwmc: 'Viên', ypdwCode: 'VIEN01', px: 2, zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { YPDWMC: ' Viên ', ypdwcode: ' VIEN01 ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { YPDWMC: 'Viên', ypdwcode: 'VIEN01' },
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
      entity: { ypdwmc: VALID.ypdwmc, ypdwCode: VALID.ypdwCode },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  ypdwId: 5,
  ypdwCode: 'VIEN01',
  ypdwmc: 'Viên',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2436 lưới SysMedicineUnit typed fail-closed', () => {
  const schema = basePagedSchemaForAction('SysMedicineUnit_GetGridJson');

  it('registry typed paged chứa action lưới đơn vị thuốc', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain('SysMedicineUnit_GetGridJson');
  });

  it('mảng trần entity đúng (repo GetList) -> chuẩn hóa paged; rỗng thật giữ nguyên', () => {
    expect(schema.parse([GRID_ROW])).toEqual({
      rows: [GRID_ROW],
      total: 1,
      page: 1,
      records: 1,
    });
    expect(schema.parse([])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(
      schema.parse({ rows: [GRID_ROW], total: 1, page: 1, records: 1 }),
    ).toEqual({ rows: [GRID_ROW], total: 1, page: 1, records: 1 });
  });

  it('dòng rác/sai kiểu/thiếu field bị chặn', () => {
    const bad: unknown[] = [
      [{}],
      [{ ...GRID_ROW, ypdwId: '5' }],
      [{ ...GRID_ROW, ypdwmc: 5 }],
      [{ ...GRID_ROW, zt: 1 }],
      [{ ...GRID_ROW, px: 1.5 }],
      [{ ...GRID_ROW, CreateTime: null }],
      [{ ...GRID_ROW, ypdwCode: undefined }],
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
