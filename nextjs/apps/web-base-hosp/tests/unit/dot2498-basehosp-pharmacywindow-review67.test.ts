import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2498 review vòng 67 slice 1 (PharmacyWindow A411 Index /
 * A412 Form, view thật): đối chiếu Views/PharmacyWindow/Index.cshtml
 * (lưới yfckId ẩn/Tên yfckmc/Mã yfckCode/Thứ tự px/Hiệu lực zt/
 * Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối, tìm Tên/Mã,
 * chỉ Tạo mới + Sửa) + Form.cshtml (Tổ chức*, Tên*, Mã* tự sinh khi
 * focus tạo mới, Thứ tự px, Trạng thái checkbox Hiệu lực mặc định
 * tích) + PharmacyWindowController gốc (GetWindowsInformation
 * (Pagination, keyword, organizeId), GetFormJson(int? keyValue),
 * submitForm chỉ kiểm OrganizeId/cơ sở y tế, ép zt "true"->"1" còn
 * lại "0") + HOSP.API BaseController.Pharmacy.cs: lưới
 * Page(r,"CreateTime desc") + GetPagintionList(Org(r), Keyword(r))
 * với Keyword = FirstNonEmpty(keyword, keyWord, P("key")) và P ép
 * mảng->csv/bool->true-false/object->JSON thành chuỗi tìm kiếm rác
 * (lưới rỗng giả), page/rows rác Page() ép thầm về 1/15/cap 500;
 * form FindEntity(KeyInt(r)), KeyInt = PInt("keyValue","id")
 * thiếu/trắng/0/âm -> FindEntity(null/<=0) trả data null giả;
 * submit Ent overlay + ApplyFlag zt + RequireMedicalOrg +
 * ForceIdentity + repo.submitForm (keyValue>0 mới sửa, còn lại rơi
 * nhánh tạo: Create() đóng CreatorCode/CreateTime/zt="1" nhưng
 * KHÔNG đóng LastModifyTime nên client khai audit tương lai được
 * Insert thẳng; sửa Modify() đóng LastModifyTime + repo khôi phục
 * CreatorCode/CreateTime cũ, entity.yfckId bị ép = keyValue).
 * dot-2429 đã ép required Tên/Mã + px/zt phía BFF nhưng validator
 * chỉ đọc đúng payload.keyValue và nhận 0/âm/số thập phân/chuỗi
 * không số là "sửa" — keyValue=0 kèm entity thiếu Tên/Mã qua BFF
 * rồi repo tạo xt_yfck mồ côi, sửa qua id/KEYVALUE bị 400 oan như
 * tạo mới, entity.yfckId lệch khóa/khai khi tạo và trùng khóa khác
 * hoa/thường lệch giá trị (Ent overlay lấy giá trị cuối lặng lẽ)
 * đều lọt; 2 đường đọc hỗ trợ A411/A412 chưa validate.
 * Nay BFF fail-closed (tiền lệ dot-2495): lưới keyword/keyWord/key
 * nếu có phải chuỗi ≤200 khớp nhau + page/rows nguyên hợp lệ, chỉ
 * giữ keyword/page/rows; form keyValue/id bắt buộc nguyên dương
 * int32 khớp nhau, chuẩn hoá keyValue; submit khóa sửa cùng luật
 * (trắng = tạo mới như P bỏ qua trắng), entity.yfckId nếu có phải
 * khớp khóa sửa và cấm khi tạo, trùng khóa khác case phải khớp
 * giá trị đã chuẩn hoá, cắt CreateTime/LastModifyTime khỏi entity
 * (server đóng dấu). callBase mock: không chạm upstream, không
 * ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { validatePharmacyWindowRead } from '@/lib/pharmacy-window';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const GRID = 'PharmacyWindow_GetWindowsInformation';
const FORM = 'PharmacyWindow_GetFormJson';
const SUBMIT = 'PharmacyWindow_SubmitForm';
const VALID = { yfckmc: 'Cửa sổ 1', yfckCode: 'CK01', px: 1, zt: '1' };

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(
  action: string,
  params: Record<string, string | undefined>,
): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, v);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): [string, Record<string, unknown>, string] {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(ctx.organizeId).toBe('org-top');
  return [action, payload, kind];
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot2498 PharmacyWindow lưới đọc fail-closed (A411)', () => {
  it('lưới hợp lệ: keyword trim + page/rows chuỗi UI thành số, field lạ bị bỏ', async () => {
    const res = await get(GRID, {
      keyword: '  CK01 ',
      page: '1',
      rows: '20',
      evil: 'x',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([
      GRID,
      { keyword: 'CK01', page: 1, rows: 20 },
      'paged',
    ]);

    callBaseMock.mockClear();
    const alias = await get(GRID, { keyWord: 'Cửa sổ', key: 'Cửa sổ' });
    expect(alias.status).toBe(200);
    expect(upstream()).toEqual([GRID, { keyword: 'Cửa sổ' }, 'paged']);

    callBaseMock.mockClear();
    const empty = await get(GRID, { keyword: '   ' });
    expect(empty.status).toBe(200);
    expect(upstream()).toEqual([GRID, {}, 'paged']);
  });

  it('keyword lệch alias/quá dài/lệch dạng hoặc page-rows rác -> 400, không upstream', async () => {
    for (const params of [
      { keyword: 'CK01', keyWord: 'CK02' },
      { keyword: 'CK01', KEY: 'CK02' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: 'abc' },
      { rows: '0' },
      { rows: '501' },
      { rows: '1.5' },
    ]) {
      const res = await get(GRID, params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    // Lệch dạng không phải chuỗi không tới được qua GET (param luôn
    // chuỗi, POST action đọc bị allowlist 403) — kiểm trực tiếp
    // validator để giữ fail-closed nếu dispatch đổi.
    for (const body of [
      { keyword: ['CK01', 'CK02'] },
      { keyword: true },
      { keyword: { q: 'CK01' } },
      { page: true },
      { rows: [20] },
      { pagination: { page: 1, rows: 20 } },
    ]) {
      expect(
        validatePharmacyWindowRead(GRID, { ...body }),
        JSON.stringify(body),
      ).not.toBeNull();
    }
  });
});

describe('dot2498 PharmacyWindow form đọc fail-closed (A412)', () => {
  it('form hợp lệ: keyValue/id nguyên dương khớp nhau, chuẩn hoá keyValue', async () => {
    const res = await get(FORM, { keyValue: '12' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([FORM, { keyValue: '12' }, 'row']);

    callBaseMock.mockClear();
    const byId = await get(FORM, { id: '12', evil: 'x' });
    expect(byId.status).toBe(200);
    expect(upstream()).toEqual([FORM, { keyValue: '12' }, 'row']);

    callBaseMock.mockClear();
    const both = await get(FORM, { KEYVALUE: ' 012 ', id: '12' });
    expect(both.status).toBe(200);
    expect(upstream()).toEqual([FORM, { keyValue: '12' }, 'row']);
  });

  it('thiếu/trắng/0/âm/lệch dạng/lệch alias -> 400 thay vì data null giả', async () => {
    for (const params of [
      {},
      { keyValue: '   ' },
      { keyValue: '0' },
      { keyValue: '-1' },
      { keyValue: 'abc' },
      { keyValue: '1.5' },
      { keyValue: '2147483648' },
    ]) {
      const res = await get(FORM, params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    const mismatch = await get(FORM, { keyValue: '12', id: '13' });
    expect(mismatch.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    for (const body of [
      { keyValue: 1.5 },
      { keyValue: true },
      { keyValue: [12] },
      { keyValue: { id: 12 } },
    ]) {
      expect(
        validatePharmacyWindowRead(FORM, { ...body }),
        JSON.stringify(body),
      ).not.toBeNull();
    }
  });
});

describe('dot2498 PharmacyWindow submit khóa/audit fail-closed', () => {
  it('keyValue 0/âm/không số kèm entity thiếu Tên/Mã -> 400, không tạo mồ côi', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    for (const body of [
      { keyValue: 0, entity: { zt: '0' } },
      { keyValue: '0', entity: { zt: '0' } },
      { keyValue: -1, entity: { px: 2 } },
      { keyValue: '-2', entity: { ...VALID } },
      { keyValue: 'abc', entity: { ...VALID } },
      { keyValue: 1.5, entity: { ...VALID } },
      { keyValue: '12', id: '13', entity: { ...VALID } },
    ]) {
      const res = await post(SUBMIT, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa qua id/KEYVALUE vắng mặt Tên/Mã -> qua, khóa chuẩn hoá chuỗi', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    const res = await post(SUBMIT, { id: 12, entity: { zt: '0', px: 2 } });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { id: '12', entity: { zt: '0', px: 2 } },
      'ack',
    ]);

    callBaseMock.mockClear();
    const upper = await post(SUBMIT, {
      KEYVALUE: ' 12 ',
      entity: { yfckmc: 'Cửa sổ 2' },
    });
    expect(upper.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { KEYVALUE: '12', entity: { yfckmc: 'Cửa sổ 2' } },
      'ack',
    ]);
  });

  it('cắt CreateTime/LastModifyTime client khai khỏi entity tạo + sửa', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    const create = await post(SUBMIT, {
      entity: {
        ...VALID,
        CreateTime: '2999-01-01 00:00:00',
        lastmodifytime: '2999-01-01 00:00:00',
      },
    });
    expect(create.status).toBe(200);
    expect(upstream()).toEqual([SUBMIT, { entity: VALID }, 'ack']);

    callBaseMock.mockClear();
    const edit = await post(SUBMIT, {
      keyValue: '12',
      entity: { zt: '1', LastModifyTime: 'không-phải-ngày' },
    });
    expect(edit.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { keyValue: '12', entity: { zt: '1' } },
      'ack',
    ]);
  });

  it('entity.yfckId khai khi tạo/lệch khóa sửa -> 400; khớp khóa -> qua chuẩn hoá số', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    for (const body of [
      { entity: { ...VALID, yfckId: 99 } },
      { entity: { ...VALID, YFCKID: '99' } },
      { keyValue: '12', entity: { ...VALID, yfckId: '13' } },
      { keyValue: '12', entity: { ...VALID, yfckId: 'abc' } },
    ]) {
      const res = await post(SUBMIT, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const ok = await post(SUBMIT, {
      keyValue: '12',
      entity: { ...VALID, yfckId: '12' },
    });
    expect(ok.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { keyValue: '12', entity: { ...VALID, yfckId: 12 } },
      'ack',
    ]);
  });

  it('trùng khóa khác hoa/thường lệch giá trị -> 400; khớp giá trị -> qua', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    for (const entity of [
      { ...VALID, YFCKMC: 'Cửa sổ khác' },
      { ...VALID, YFCKCODE: 'CK02' },
      { ...VALID, PX: 2 },
      { ...VALID, ZT: '0' },
    ]) {
      const res = await post(SUBMIT, { entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const ok = await post(SUBMIT, {
      entity: { ...VALID, YFCKMC: ' Cửa sổ 1 ', ZT: true },
    });
    expect(ok.status).toBe(200);
    // dot-2607: alias trùng khớp giá trị được gộp canonical
    // (yfckmc/zt '1') trước upstream thay vì giữ cả hai khóa.
    expect(upstream()).toEqual([SUBMIT, { entity: { ...VALID } }, 'ack']);
  });

  it('hồi quy dot-2429: tạo hợp lệ + sửa vắng mặt Tên/Mã vẫn qua', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    const create = await post(SUBMIT, {
      entity: { yfckmc: ' Cửa sổ 1 ', yfckCode: ' CK01 ', px: '3', zt: '1' },
    });
    expect(create.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { entity: { yfckmc: 'Cửa sổ 1', yfckCode: 'CK01', px: 3, zt: '1' } },
      'ack',
    ]);

    callBaseMock.mockClear();
    const missing = await post(SUBMIT, { entity: { yfckCode: 'CK01' } });
    expect(missing.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});
