import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2438 review vòng 37 (SysMedicineStorageIOMode Phương thức
 * nhập/xuất thuốc, A304 DeleteForm/A305 GetFormJson/A306
 * GetGridJson/A307 submitForm PASS tĩnh + A477–A479
 * Index/Form/Details PARTIAL): Form gốc Areas
 * PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Form.cshtml
 * bắt buộc Tên* (crkfsmc) + Mã* (crkfsCode, tự sinh
 * GetNewFieldUniqueValue khi thêm — nhóm BLOCKED, không đụng) +
 * Cờ xuất/nhập kho* (crkbz dropdown EnumCrkbz In=0 Nhập kho /
 * Out=1 Xuất kho; bản non-Areas Base.Web Form mang class
 * required), px Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định
 * tích. Controller gốc chỉ kiểm crkfsCode, zt "true"->"1" còn
 * lại "0" lặng lẽ. HOSP.API SysMedicineStorageIOMode_SubmitForm
 * (BaseController.Catalog.cs) lấy khóa KeyInt(r)=keyValue/id,
 * Ent overlay entity cũ khi sửa, ApplyFlag zt — nhưng chỉ
 * Require crkfsCode, KHÔNG Require crkfsmc/crkbz; repo
 * SubmitForm chỉ chặn trùng crkfsCode, GetList tìm theo
 * crkfsmc/crkfsCode (không lọc zt), GetValidList lọc zt='1',
 * lưới Index formatter crkbz=="0" ? "Nhập kho" : "Xuất kho" nên
 * crkbz rỗng/lạ hiển thị sai thành Xuất kho. UI Next required
 * đủ Tên/Mã/crkbz nhưng gọi thẳng POST /api/base bỏ qua UI tạo
 * được xt_ypcrkfs crkfsmc/crkbz null/rỗng/lạ, sửa explicit rỗng
 * xóa Tên/Mã/crkbz cũ, zt lạ thành "0" lặng lẽ (bản ghi biến
 * mất khỏi GetValidList), px lệch dạng lọt tới Ent. Lưới
 * GetGridJson kind 'paged' trả List<SysMedicineStorageIOModeEntity>
 * mảng trần nhưng chưa typed — BasePagedSchema cho [{}]/
 * {crkfsId:"1"} qua như lưới thật (form 'row' đã typed
 * SysMedicineStorageIOModeFormSchema). Fix: BFF ép required
 * Tên/Mã + crkbz 0/1 + zt/px phía server (tiền lệ
 * dot-2427/28/29/2433/2434/2435/2436/2437) + typed schema dòng
 * lưới fail-closed tái dùng spec entity form. callBase mock:
 * không chạm upstream, không ghi DB thật.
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

const ACTION = 'SysMedicineStorageIOMode_SubmitForm';
const VALID = {
  crkfsmc: 'Nhập từ nhà cung cấp',
  crkfsCode: 'NK01',
  crkbz: '0',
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

describe('dot2438 SysMedicineStorageIOMode_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/crkbz -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { crkfsCode: 'NK01', crkbz: '0' } },
      { entity: { crkfsmc: 'Nhập kho', crkbz: '0' } },
      { entity: { crkfsmc: 'Nhập kho', crkfsCode: 'NK01' } },
      { entity: { ...VALID, crkfsmc: '   ' } },
      { entity: { ...VALID, crkfsCode: '' } },
      { entity: { ...VALID, crkbz: null } },
      { entity: { ...VALID, crkbz: '' } },
      { entity: { ...VALID, crkbz: '2' } },
      { entity: { ...VALID, crkbz: 'abc' } },
      { entity: { ...VALID, crkbz: true } },
      { entity: { ...VALID, crkfsmc: 123 } },
      { entity: { ...VALID, crkbz: ['0'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'NK01' },
      // entity.crkfsId không phải khóa API (KeyInt chỉ keyValue/id):
      // vẫn là tạo mới, thiếu crkbz vẫn bị chặn.
      { entity: { crkfsId: 5, crkfsmc: 'Nhập kho', crkfsCode: 'NK01' } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc Tên/Mã/Cờ xuất/nhập kho', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, crkfsmc: '' }, 'Tên'],
      [{ ...VALID, crkfsCode: '' }, 'Mã'],
      [{ ...VALID, crkbz: '' }, 'Cờ xuất/nhập kho'],
      [{ ...VALID, crkbz: '9' }, 'Cờ xuất/nhập kho'],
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
      { keyValue: '5', entity: { crkfsmc: '' } },
      { id: 5, entity: { crkbz: '  ' } },
      { keyValue: '5', entity: { crkbz: '2' } },
      { keyValue: '5', entity: { crkfsCode: 5 } },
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

  it('sửa vắng mặt Tên/Mã/crkbz -> qua (Ent overlay giữ cũ), cả keyValue lẫn id', async () => {
    const res = await post({ keyValue: '5', entity: { crkfsId: 5, zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '5',
      entity: { crkfsId: 5, zt: '0' },
    });

    callBaseMock.mockClear();
    const res2 = await post({ id: 6, entity: { px: 3 } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ id: 6, entity: { px: 3 } });
  });

  it('tạo hợp lệ: trim Tên/Mã, crkbz số 0/1 chuẩn hóa chuỗi, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: {
        crkfsmc: '  Nhập từ nhà cung cấp ',
        crkfsCode: ' NK01 ',
        crkbz: 0,
        px: '2',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: { ...VALID, px: 2 },
    });

    callBaseMock.mockClear();
    const res2 = await post({ entity: { ...VALID, crkbz: ' 1 ' } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, crkbz: '1' } });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { CRKFSMC: ' Nhập kho ', crkfscode: ' NK01 ', CRKBZ: ' 0 ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { CRKFSMC: 'Nhập kho', crkfscode: 'NK01', CRKBZ: '0' },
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
        crkfsmc: VALID.crkfsmc,
        crkfsCode: VALID.crkfsCode,
        crkbz: VALID.crkbz,
      },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  crkfsId: 5,
  crkfsCode: 'NK01',
  crkfsmc: 'Nhập từ nhà cung cấp',
  crkbz: '0',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2438 lưới SysMedicineStorageIOMode typed fail-closed', () => {
  const schema = basePagedSchemaForAction(
    'SysMedicineStorageIOMode_GetGridJson',
  );

  it('registry typed paged chứa action lưới phương thức nhập/xuất', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'SysMedicineStorageIOMode_GetGridJson',
    );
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
      [{ ...GRID_ROW, crkfsId: '5' }],
      [{ ...GRID_ROW, crkbz: 0 }],
      [{ ...GRID_ROW, zt: 1 }],
      [{ ...GRID_ROW, px: 1.5 }],
      [{ ...GRID_ROW, CreateTime: null }],
      [{ ...GRID_ROW, crkbz: undefined }],
      { rows: [{}], total: 1, page: 1, records: 1 },
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
