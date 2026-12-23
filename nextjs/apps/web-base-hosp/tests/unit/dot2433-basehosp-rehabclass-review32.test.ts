import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2433 review vòng 32 (RehabChargeClassification A169 Form
 * PARTIAL + A171 list + A172 SubmitForm): Form.cshtml gốc bắt buộc
 * Tổ chức* (OrganizeId select cây con) + Tên* (Name) + Mã* (Code)
 * + Mã đầu chữ* (py); px Thứ tự text, zt checkbox Hiệu lực mặc
 * định tích. Controller gốc SubmitForm chỉ ép zt "true"->"1" còn
 * lại "0" lặng lẽ; HOSP.API RehabChargeClassification_SubmitForm
 * lấy khóa Key(r,"sfflId","keyValue"), Ent overlay entity cũ khi
 * sửa, ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai (sanitize bỏ), nhưng
 * KHÔNG Require Name/Code/py; repo chỉ chặn trùng Code (mã
 * null/rỗng không khớp equality nên lọt). UI Next required đủ
 * Name/Code/py nhưng gọi thẳng POST /api/base bỏ qua UI tạo được
 * kf_sffl mồ côi (tên/mã/py null), sửa explicit rỗng xóa tên/mã
 * cũ, zt lạ thành "0" lặng lẽ, px lệch dạng lỗi binding khó hiểu.
 * Lưới GetRehabChargeClassificationList kind 'paged' trả
 * List<RehabChargeClassificationEntity> (mảng trần, repo lọc
 * OrganizeId==Org(r)) nhưng chưa typed — BasePagedSchema cho
 * [{}]/{sfflId:1}/{zt:1} qua như lưới thật (form 'row' đã typed
 * dot-2364 cùng entity). Fix: BFF ép required + px/zt phía server
 * (tiền lệ dot-2427/28/29) + typed schema dòng lưới fail-closed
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

const ACTION = 'RehabChargeClassification_SubmitForm';
const VALID = { Name: 'Phân loại 1', Code: 'PL01', py: 'PL', px: 1, zt: '1' };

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

describe('dot2433 RehabChargeClassification_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/không phải chuỗi Tên/Mã/Mã đầu chữ -> 400, không upstream', async () => {
    const bodies: Record<string, unknown>[] = [
      {},
      { entity: {} },
      { entity: { Code: 'PL01', py: 'PL' } },
      { entity: { Name: 'Phân loại 1', py: 'PL' } },
      { entity: { Name: 'Phân loại 1', Code: 'PL01' } },
      { entity: { ...VALID, Name: '   ' } },
      { entity: { ...VALID, Code: '' } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, Name: 123 } },
      { entity: { ...VALID, Code: ['PL01'] } },
      // Trường phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'PL01' },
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
      [{ ...VALID, Name: '' }, 'Tên'],
      [{ ...VALID, Code: '' }, 'Mã'],
      [{ ...VALID, py: '' }, 'Mã đầu chữ'],
    ];
    for (const [entity, label] of cases) {
      const res = await post({ entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/không phải chuỗi -> 400; khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'id-1', entity: { Code: '' } },
      { sfflId: 'id-1', entity: { Name: '  ' } },
      { keyValue: 'id-1', entity: { py: 5 } },
      { keyValue: { id: 1 }, entity: { ...VALID } },
      { sfflId: ['id-1'], entity: { ...VALID } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa vắng mặt Tên/Mã/py -> qua (Ent overlay giữ cũ), cả keyValue lẫn sfflId', async () => {
    const res = await post({ keyValue: 'id-1', entity: { sfflId: 'id-1', zt: '0', px: 2 } });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      keyValue: 'id-1',
      entity: { sfflId: 'id-1', zt: '0', px: 2 },
    });

    callBaseMock.mockClear();
    const res2 = await post({ sfflId: 'id-2', entity: { zt: '1' } });
    expect(res2.status).toBe(200);
    expect(upstreamPayload()).toEqual({ sfflId: 'id-2', entity: { zt: '1' } });
  });

  it('tạo hợp lệ: trim Tên/Mã/py, px chuỗi số nguyên ép số', async () => {
    const res = await post({
      entity: { Name: '  Phân loại 1 ', Code: ' PL01 ', py: ' PL ', px: '3', zt: '1' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { Name: 'Phân loại 1', Code: 'PL01', py: 'PL', px: 3, zt: '1' },
    });
  });

  it('khóa entity khác hoa/thường như Ent/Newtonsoft vẫn kiểm + trim', async () => {
    const res = await post({
      entity: { NAME: ' Phân loại 1 ', code: ' PL01 ', PY: ' PL ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { NAME: 'Phân loại 1', code: 'PL01', PY: 'PL' },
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

  it('px/zt rỗng = vắng mặt như fieldSubmitValue UI; zt bool hợp lệ', async () => {
    const blank = await post({ entity: { ...VALID, px: '', zt: '  ' } });
    expect(blank.status).toBe(200);
    expect(upstreamPayload()).toEqual({
      entity: { Name: VALID.Name, Code: VALID.Code, py: VALID.py },
    });

    callBaseMock.mockClear();
    const flag = await post({ entity: { ...VALID, zt: false } });
    expect(flag.status).toBe(200);
    expect(upstreamPayload()).toEqual({ entity: { ...VALID, zt: false } });
  });
});

const GRID_ROW = {
  sfflId: 'id-1',
  OrganizeId: 'org-top',
  Code: 'PL01',
  Name: 'Phân loại 1',
  py: 'PL',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
};

describe('dot2433 lưới RehabChargeClassification typed fail-closed', () => {
  const schema = basePagedSchemaForAction(
    'RehabChargeClassification_GetRehabChargeClassificationList',
  );

  it('registry typed paged chứa action lưới phân loại phí phục hồi', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'RehabChargeClassification_GetRehabChargeClassificationList',
    );
  });

  it('mảng trần entity đúng -> chuẩn hóa paged; rỗng thật giữ nguyên', () => {
    expect(schema.parse([GRID_ROW])).toEqual({
      rows: [GRID_ROW],
      total: 1,
      page: 1,
      records: 1,
    });
    expect(schema.parse([])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

  it('dòng rác/sai kiểu/thiếu field bị chặn', () => {
    const bad: unknown[] = [
      [{}],
      [{ ...GRID_ROW, sfflId: 1 }],
      [{ ...GRID_ROW, sfflId: '  ' }],
      [{ ...GRID_ROW, OrganizeId: null }],
      [{ ...GRID_ROW, Name: 5 }],
      [{ ...GRID_ROW, zt: 1 }],
      [{ ...GRID_ROW, px: 1.5 }],
      [{ ...GRID_ROW, CreateTime: null }],
      [{ ...GRID_ROW, px: undefined }],
    ];
    for (const rows of bad) {
      expect(schema.safeParse(rows).success, JSON.stringify(rows)).toBe(false);
    }
  });
});
