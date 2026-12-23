import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2429 review vòng 29 (PharmacyWindow cửa sổ phát thuốc):
 * Views/PharmacyWindow/Form.cshtml gốc bắt buộc Tổ chức* + Tên*
 * (yfckmc) + Mã* (yfckCode, tự sinh khi focus tạo mới); px Thứ tự
 * text, zt checkbox Hiệu lực mặc định tích. Controller gốc
 * submitForm ép zt "true"->"1" còn lại "0" lặng lẽ, chỉ kiểm
 * OrganizeId/cơ sở y tế; repo chỉ chặn trùng yfckCode cùng org
 * (mã null/rỗng không khớp equality nên không bị chặn). HOSP.API
 * PharmacyWindow_SubmitForm: Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + RequireMedicalOrg(Org(r)) + ForceIdentity —
 * không Require yfckmc/yfckCode. UI Next required Tên/Mã nhưng
 * gọi thẳng POST /api/base bỏ qua UI tạo được xt_yfck mồ côi
 * (tên/mã null), sửa explicit rỗng xóa tên/mã cũ, zt lạ thành
 * "0" lặng lẽ, px lệch dạng thành lỗi binding khó hiểu.
 * Lưới GetWindowsInformation kind 'paged' trả PharmacyWindowVO
 * (SQL PharmacyDmnService.GetPagintionList: yfckId int,
 * yfckCode/yfckmc/zt/CreatorCode/LastModifierCode string|null,
 * px int?, CreateTime DateTime non-nullable, LastModifyTime
 * DateTime?, TopOrganizeId không có cột SELECT nên null) nhưng
 * chưa typed — BasePagedSchema cho [{}]/{yfckId:"1"}/{zt:1} qua
 * như lưới thật (form 'row' đã typed dot-2367).
 * Fix: BFF ép required + px/zt phía server (tiền lệ dot-2427/28)
 * + typed schema dòng lưới fail-closed. callBase mock: không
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

const ACTION = 'PharmacyWindow_SubmitForm';
const VALID = { yfckmc: 'Cửa sổ 1', yfckCode: 'CK01', px: 1, zt: '1' };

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
  callBaseMock.mockResolvedValue('Thao tác thành công');
});

describe('dot2429 PharmacyWindow_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { yfckCode: 'CK01' } },
      { entity: { yfckmc: 'Cửa sổ 1' } },
      { entity: { ...VALID, yfckmc: '   ' } },
      { entity: { ...VALID, yfckCode: '' } },
      { entity: { ...VALID, yfckmc: 123 } },
      { entity: { ...VALID, yfckCode: ['CK01'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'CK01' },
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
      [{ ...VALID, yfckmc: '' }, 'Tên'],
      [{ ...VALID, yfckCode: '' }, 'Mã'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/không phải chuỗi -> 400; keyValue lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: '12', entity: { yfckCode: '' } },
      { keyValue: '12', entity: { yfckmc: '  ' } },
      { keyValue: '12', entity: { yfckmc: 5 } },
      { keyValue: { id: 12 }, entity: { ...VALID } },
      { keyValue: [12], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt Tên/Mã -> qua (Ent overlay giữ cũ)', async () => {
    const res = await post({ keyValue: '12', entity: { zt: '0', px: 2 } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '12',
      entity: { zt: '0', px: 2 },
    });
  });

  it('tạo hợp lệ: trim Tên/Mã, px chuỗi số nguyên ép số', async () => {
    const res = await post({
      entity: { yfckmc: '  Cửa sổ 1 ', yfckCode: ' CK01 ', px: '3', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { yfckmc: 'Cửa sổ 1', yfckCode: 'CK01', px: 3, zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { YFCKMC: ' Cửa sổ 1 ', YFCKCODE: ' CK01 ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { YFCKMC: 'Cửa sổ 1', YFCKCODE: 'CK01' },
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

  it('px/zt rỗng = vắng mặt như fieldSubmitValue UI; zt bool/0/1 hợp lệ', async () => {
    const blank = await post({ entity: { ...VALID, px: '', zt: '  ' } });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { yfckmc: VALID.yfckmc, yfckCode: VALID.yfckCode },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  yfckId: 1,
  yfckCode: 'CK01',
  yfckmc: 'Cửa sổ 1',
  px: null,
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  TopOrganizeId: null,
};

describe('dot2429 lưới PharmacyWindow typed fail-closed', () => {
  const schema = basePagedSchemaForAction('PharmacyWindow_GetWindowsInformation');

  it('registry typed paged chứa action lưới cửa sổ phát thuốc', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'PharmacyWindow_GetWindowsInformation',
    );
  });

  it('dòng VO đúng qua nguyên vẹn, trang rỗng thật giữ nguyên', () => {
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
      [{}],
      [{ ...GRID_ROW, yfckId: '1' }],
      [{ ...GRID_ROW, yfckId: 1.5 }],
      [{ ...GRID_ROW, yfckmc: 5 }],
      [{ ...GRID_ROW, zt: 1 }],
      [{ ...GRID_ROW, px: 1.5 }],
      [{ ...GRID_ROW, CreateTime: '  ' }],
      [{ ...GRID_ROW, CreateTime: null }],
      [{ ...GRID_ROW, TopOrganizeId: undefined }],
    ];
    for (const rows of bad) {
      expect(
        schema.safeParse({ rows, total: 1, page: 1, records: 1 }).success,
        JSON.stringify(rows),
      ).toBe(false);
    }
  });
});
