import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2435 review vòng 34 (SysMedicineFormulation Dạng bào chế,
 * A297 CorrelationUsage/A474-A476 Index/Form/Details PARTIAL +
 * A300 GetGridJson/A302 SubmitForm): Areas
 * PharmacyDrugStorage/Views/SysMedicineFormulation/Form.cshtml gốc
 * bắt buộc Tên* (jxmc) + Mã* (jxCode) + Mã đầu chữ* (py), px Thứ
 * tự tùy chọn, zt checkbox Hiệu lực mặc định tích. Controller gốc
 * ép zt "true"->"1" còn lại "0" lặng lẽ và chỉ kiểm jxCode/jxmc;
 * HOSP.API SysMedicineFormulation_SubmitForm lấy khóa
 * KeyInt(r) = keyValue/id, Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, Require jxCode/jxmc — nhưng KHÔNG Require py;
 * repo submitForm chỉ chặn trùng jxCode/jxmc. UI Next required đủ
 * 3 trường nhưng gọi thẳng POST /api/base bỏ qua UI tạo được
 * xt_ypjx py null/rỗng (mất tra cứu theo mã đầu chữ ở
 * GetValidList/GetPagintionList), sửa explicit rỗng xóa py cũ,
 * zt lạ thành "0" lặng lẽ (ghi chú: lưới gốc chỉ hiện zt='1' nên
 * bản ghi tắt biến mất khỏi lưới), px lệch dạng lọt tới Ent.
 * Lưới GetGridJson kind 'paged' trả
 * Paged(List<SysMedicineFormulationEntity>) (repo QueryWithPage
 * xt_ypjx) nhưng chưa typed — BasePagedSchema cho [{}]/{jxId:"1"}
 * qua như lưới thật (form 'row' đã typed
 * SysMedicineFormulationFormSchema). Fix: BFF ép required
 * Tên/Mã/Mã đầu chữ + zt/px phía server (tiền lệ
 * dot-2427/28/29/2433/2434) + typed schema dòng lưới fail-closed
 * tái dùng spec entity form. callBase mock: không chạm upstream,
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

const ACTION = 'SysMedicineFormulation_SubmitForm';
const VALID = { jxmc: 'Viên nén', jxCode: 'VN01', py: 'VN', zt: '1' };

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

describe('dot2435 SysMedicineFormulation_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/Mã đầu chữ -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { jxCode: 'VN01', py: 'VN' } },
      { entity: { jxmc: 'Viên nén', py: 'VN' } },
      { entity: { jxmc: 'Viên nén', jxCode: 'VN01' } },
      { entity: { ...VALID, jxmc: '   ' } },
      { entity: { ...VALID, jxCode: '' } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, py: '' } },
      { entity: { ...VALID, jxmc: 123 } },
      { entity: { ...VALID, jxCode: ['VN01'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'VN01' },
      // entity.jxId không phải khóa API (KeyInt chỉ keyValue/id):
      // vẫn là tạo mới, thiếu py vẫn bị chặn.
      { entity: { jxId: 5, jxmc: 'Viên nén', jxCode: 'VN01' } },
    ];
    for (const body of bodies) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('lỗi nêu đúng nhãn form gốc Tên/Mã/Mã đầu chữ', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, jxmc: '' }, 'Tên'],
      [{ ...VALID, jxCode: '' }, 'Mã'],
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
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
      { keyValue: '5', entity: { jxCode: '' } },
      { id: 5, entity: { jxmc: '  ' } },
      { keyValue: '5', entity: { py: '' } },
      { keyValue: '5', entity: { py: 5 } },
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

  it('sửa vắng mặt 3 trường -> qua (Ent overlay giữ cũ), cả keyValue lẫn id', async () => {
    const res = await post({ keyValue: '5', entity: { jxId: 5, zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '5',
      entity: { jxId: 5, zt: '0' },
    });

    callBaseMock.mockClear();
    const res2 = await post({ id: 6, entity: { px: 3 } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ id: 6, entity: { px: 3 } });
  });

  it('tạo hợp lệ: trim Tên/Mã/py, khóa rỗng = tạo mới', async () => {
    const res = await post({
      keyValue: '',
      entity: { jxmc: '  Viên nén ', jxCode: ' VN01 ', py: ' VN ', px: '2', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: '',
      entity: { jxmc: 'Viên nén', jxCode: 'VN01', py: 'VN', px: 2, zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { JXMC: ' Viên nén ', jxcode: ' VN01 ', PY: ' VN ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { JXMC: 'Viên nén', jxcode: 'VN01', PY: 'VN' },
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
      entity: { jxmc: VALID.jxmc, jxCode: VALID.jxCode, py: VALID.py },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  jxId: 5,
  jxCode: 'VN01',
  jxmc: 'Viên nén',
  py: 'VN',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2435 lưới SysMedicineFormulation typed fail-closed', () => {
  const schema = basePagedSchemaForAction('SysMedicineFormulation_GetGridJson');

  it('registry typed paged chứa action lưới dạng bào chế', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'SysMedicineFormulation_GetGridJson',
    );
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
      { rows: [{ ...GRID_ROW, jxId: '5' }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, jxmc: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, zt: 1 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, px: 1.5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, CreateTime: null }], total: 1, page: 1, records: 1 },
      { rows: [{ ...GRID_ROW, py: undefined }], total: 1, page: 1, records: 1 },
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
