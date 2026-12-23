import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2434 review vòng 33 (SysMedicineUsage Cách dùng thuốc,
 * A313 Form/A316 Index PARTIAL + A315 GetGridJson/A317 SubmitForm;
 * residual review31/verify406 ưu tiên 3): Areas
 * PharmacyDrugStorage/Views/SysMedicineUsage/Form.cshtml gốc bắt
 * buộc Tên* (yfmc) + Mã* (yfCode) + Mã đầu chữ* (py) + Loại
 * thuốc* (yplx select 1 Thuốc Tây/2 Thuốc Đông y), zt checkbox
 * Hiệu lực mặc định tích, không px. Controller gốc chỉ ép zt
 * "true"->"1" còn lại "0" lặng lẽ; HOSP.API
 * SysMedicineUsage_SubmitForm lấy khóa KeyInt(r,"yfId","keyValue")
 * (PInt ném lỗi khi lệch dạng), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity — nhưng KHÔNG Require
 * yfmc/yfCode/py/yplx; repo chỉ chặn trùng yfCode (mã null/rỗng
 * không khớp equality nên lọt). UI Next required đủ 4 trường
 * nhưng gọi thẳng POST /api/base bỏ qua UI tạo được xt_ypyf mồ
 * côi (tên/mã/py/loại null), sửa explicit rỗng xóa tên/mã cũ,
 * yplx lạ (vd "9") ghi thẳng, zt lạ thành "0" lặng lẽ. Lưới
 * GetGridJson kind 'paged' trả Paged(List<SysMedicineUsageEntity>)
 * nhưng chưa typed — BasePagedSchema cho [{}]/{yfId:"1"} qua như
 * lưới thật (form 'row' đã typed SysMedicineUsageFormSchema).
 * Fix: BFF ép required + yplx enum + zt/px phía server (tiền lệ
 * dot-2427/28/29/2433) + typed schema dòng lưới fail-closed tái
 * dùng spec entity form. callBase mock: không chạm upstream,
 * không ghi DB thật.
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

const ACTION = 'SysMedicineUsage_SubmitForm';
const VALID = { yfmc: 'Uống', yfCode: 'UONG01', py: 'U', yplx: '1', zt: '1' };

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

describe('dot2434 SysMedicineUsage_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/Mã đầu chữ/Loại thuốc -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { yfCode: 'UONG01', py: 'U', yplx: '1' } },
      { entity: { yfmc: 'Uống', py: 'U', yplx: '1' } },
      { entity: { yfmc: 'Uống', yfCode: 'UONG01', yplx: '1' } },
      { entity: { yfmc: 'Uống', yfCode: 'UONG01', py: 'U' } },
      { entity: { ...VALID, yfmc: '   ' } },
      { entity: { ...VALID, yfCode: '' } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, yplx: '' } },
      { entity: { ...VALID, yfmc: 123 } },
      { entity: { ...VALID, yfCode: ['UONG01'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'UONG01' },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc Tên/Mã/Mã đầu chữ/Loại thuốc', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, yfmc: '' }, 'Tên'],
      [{ ...VALID, yfCode: '' }, 'Mã'],
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
      [{ ...VALID, yplx: '' }, 'Loại thuốc'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('yplx ngoài select gốc 1/2 -> 400, không ghi loại lạ', async () => {
    for (const yplx of ['9', '0', 'abc', 9, true, ['1']]) {
      const res = await post({ entity: { ...VALID, yplx } });
      expect(res.status, JSON.stringify(yplx)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng/không dương -> 400', async () => {
    for (const body of [
      { keyValue: '5', entity: { yfCode: '' } },
      { yfId: 5, entity: { yfmc: '  ' } },
      { keyValue: '5', entity: { py: 5 } },
      { keyValue: '5', entity: { yplx: '9' } },
      { keyValue: 'abc', entity: { ...VALID } },
      { keyValue: '1.5', entity: { ...VALID } },
      { keyValue: 0, entity: { ...VALID } },
      { yfId: -3, entity: { ...VALID } },
      { keyValue: { id: 5 }, entity: { ...VALID } },
      { yfId: [5], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt 4 trường -> qua (Ent overlay giữ cũ), cả keyValue lẫn yfId', async () => {
    const res = await post({ keyValue: '5', entity: { yfId: 5, zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '5',
      entity: { yfId: 5, zt: '0' },
    });

    callBaseMock.mockClear();
    const res2 = await post({ yfId: 6, entity: { yplx: '2' } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ yfId: 6, entity: { yplx: '2' } });
  });

  it('tạo hợp lệ: trim Tên/Mã/py, yplx số ép chuỗi, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: { yfmc: '  Uống ', yfCode: ' UONG01 ', py: ' U ', yplx: 2, zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: { yfmc: 'Uống', yfCode: 'UONG01', py: 'U', yplx: '2', zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { YFMC: ' Uống ', yfcode: ' UONG01 ', PY: ' U ', YPLX: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { YFMC: 'Uống', yfcode: 'UONG01', PY: 'U', YPLX: '1' },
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
      entity: { yfmc: VALID.yfmc, yfCode: VALID.yfCode, py: VALID.py, yplx: '1' },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  yfId: 5,
  yfCode: 'UONG01',
  yfmc: 'Uống',
  py: 'U',
  yplx: '1',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2434 lưới SysMedicineUsage typed fail-closed', () => {
  const schema = basePagedSchemaForAction('SysMedicineUsage_GetGridJson');

  it('registry typed paged chứa action lưới cách dùng thuốc', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain('SysMedicineUsage_GetGridJson');
  });

  it('paged entity đúng -> giữ nguyên; rỗng thật giữ nguyên', () => {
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
      { rows: [{ ...GRID_ROW, yfId: '5' }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, yfmc: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, zt: 1 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, px: 1.5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, CreateTime: null }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, yplx: undefined }], total: 1, page: 1, records: 1 },
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
