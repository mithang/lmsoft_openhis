import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2503 review vòng 68 slice 3 (PharmacyDepartment A408 Index /
 * A409 Form kế thừa ControllerBase, view thật cùng tên): đối chiếu
 * Views/PharmacyDepartment/Index.cshtml (lưới yfbmId ẩn/Tên yfbmmc/
 * Mã yfbmCode/Mã đầu chữ py/Mã khoa ksCode/Hiệu lực zt/Người tạo/
 * Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự px cuối, tìm
 * Tên/Mã/Mã đầu chữ + DDL tổ chức, chỉ Tạo mới + Sửa) + Form.cshtml
 * (Tổ chức*, Tên*, Mã* tự sinh khi focus tạo mới, Mã khoa tương
 * ứng*, Cờ trong/ngoài viện ynwbz checkbox Trong viện tích, Cấp
 * khoa dược yjbmjb* select 1/2, Cờ phát thuốc fybz checkbox Cho
 * phép phát thuốc tích, Cờ ngoại trú/nội trú mzzybz* select 0-3,
 * Mã đầu chữ py*, Thứ tự px, Trạng thái checkbox Hiệu lực zt tích)
 * + PharmacyDepartmentController gốc (GetGridJson(Pagination,
 * keyword, organizeId) sidx CreateTime desc, GetFormJson(int?
 * keyValue), submitForm chỉ kiểm OrganizeId/cơ sở y tế, ép 3 cờ
 * "true"->"1" còn lại "0") + HOSP.API BaseController.Pharmacy.cs:
 * lưới Page(r,"CreateTime desc") + GetPagintionList(pagination,
 * Org(r), Keyword(r)) select * xt_yfbm WHERE OrganizeId=@organizeId
 * tìm yfbmCode/yfbmmc/py, Keyword = FirstNonEmpty(keyword, keyWord,
 * P("key")) với P ép mảng->csv/bool->true-false/object->JSON thành
 * chuỗi tìm rác (lưới rỗng giả), page/rows rác Page() ép thầm
 * 1/15/cap 500; form FindEntity(KeyInt(r)), KeyInt =
 * PInt("keyValue","id") không phân biệt hoa/thường, thiếu/trắng/
 * 0/âm -> data null giả; submit Ent overlay + ApplyFlag zt/fybz/
 * ynwbz + RequireMedicalOrg(Org(r)) + ForceIdentity + repo
 * submitForm (keyValue>0 mới sửa, còn lại rơi nhánh tạo: Create()
 * đóng CreatorCode/CreateTime/zt="1" nhưng KHÔNG đóng
 * LastModifyTime nên client khai audit tương lai Insert thẳng; sửa
 * Modify() đóng LastModifyTime, repo khôi phục CreatorCode/
 * CreateTime cũ và ép yfbmId = keyValue; trùng yfbmCode cùng org
 * bị chặn).
 * dot-2428 đã ép required 6 trường + enum + cờ phía BFF nhưng
 * validator chỉ đọc đúng payload.keyValue và nhận 0/âm/thập phân/
 * chuỗi không số là "sửa" — keyValue=0 kèm entity thiếu trường qua
 * BFF rồi repo tạo xt_yfbm mồ côi, sửa qua id/KEYVALUE bị 400 oan
 * như tạo mới, keyValue/id lệch nhau + entity.yfbmId lệch khóa/
 * khai khi tạo + trùng khóa khác hoa/thường lệch giá trị (Ent
 * overlay lấy giá trị cuối lặng lẽ) + audit date client khai đều
 * lọt; 2 đường đọc hỗ trợ A408/A409 chưa validate; lưới
 * GetGridJson kind 'paged' chưa typed (record lỏng cho [{}]/
 * {yfbmId:"1"}/{yjbmjb:256} qua như dòng thật); trang Next nhãn
 * Tên/Mã khoa dược + thứ tự lưới ksCode trước py, px/zt trước
 * audit (Index gốc py trước ksCode, zt trước audit, px cuối).
 * Nay BFF fail-closed (tiền lệ dot-2495/2498/2500): lưới keyword
 * alias chuỗi ≤200 khớp nhau + page/rows nguyên hợp lệ, chỉ giữ
 * keyword/page/rows; form khóa bắt buộc nguyên dương int32 khớp
 * nhau; submit khóa cùng luật (trắng = tạo mới như P bỏ qua
 * trắng), entity.yfbmId khớp khóa sửa/cấm khi tạo, trùng khóa
 * khác case khớp giá trị chuẩn hoá, cắt audit client khai; lưới
 * typed tái dùng spec entity form dot-2367 (select * cùng entity,
 * không chặt hơn runtime: OrganizeId/strings nullable, yjbmjb
 * byte 0..255, CreateTime chuỗi không trắng); nhãn/thứ tự fields
 * khớp cả Index lẫn Form gốc bằng field cột-only/form-only.
 * callBase mock: không chạm upstream, không ghi DB thật.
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
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { validatePharmacyDepartmentRead } from '@/lib/pharmacy-department';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const GRID = 'PharmacyDepartment_GetGridJson';
const FORM = 'PharmacyDepartment_GetFormJson';
const SUBMIT = 'PharmacyDepartment_SubmitForm';
const VALID = {
  yfbmmc: 'Khoa dược trung tâm',
  yfbmCode: 'YF01',
  ksCode: 'KS01',
  ynwbz: '1',
  yjbmjb: '1',
  fybz: '1',
  mzzybz: '3',
  py: 'KDTT',
  px: 1,
  zt: '1',
};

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
  params: Record<string, string>,
): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action, ...params });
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

describe('dot2503 PharmacyDepartment lưới đọc fail-closed (A408)', () => {
  it('lưới hợp lệ: keyword trim + page/rows chuỗi UI thành số, field lạ bị bỏ', async () => {
    const res = await get(GRID, {
      keyword: '  YF01 ',
      page: '1',
      rows: '20',
      evil: 'x',
      zt: '1',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([
      GRID,
      { keyword: 'YF01', page: 1, rows: 20 },
      'paged',
    ]);
  });

  it('alias keyword/keyWord/key khớp nhau qua, lệch nhau -> 400 không upstream', async () => {
    const ok = await get(GRID, { keyword: 'YF01', keyWord: ' YF01 ', key: 'YF01' });
    expect(ok.status).toBe(200);
    expect(upstream()[1]).toEqual({ keyword: 'YF01' });

    callBaseMock.mockClear();
    const badAlias: Record<string, string>[] = [
      { keyword: 'YF01', key: 'YF02' },
      { keyword: 'YF01', keyWord: 'khac' },
      { keyword: 'x'.repeat(201) },
    ];
    for (const params of badAlias) {
      const res = await get(GRID, params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('page/rows rác -> 400 thay vì ép thầm 1/15/cap 500', async () => {
    const badPage: Record<string, string>[] = [
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: 'abc' },
      { page: '1000001' },
      { rows: '0' },
      { rows: '501' },
      { rows: 'x' },
    ];
    for (const params of badPage) {
      const res = await get(GRID, params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('validator trực tiếp: keyword mảng/bool/object + pagination lồng -> lỗi', () => {
    for (const payload of [
      { keyword: ['YF01'] },
      { keyword: true },
      { key: { v: 'YF01' } },
      { keyword: 12 },
      { pagination: { page: 2, rows: 20 } },
      { page: 1, PAGE: 2 },
      { rows: [20] },
    ]) {
      expect(
        validatePharmacyDepartmentRead(GRID, { ...payload }),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
    const ok: Record<string, unknown> = { keyword: ' YF01 ', page: '2', rows: 20, evil: 1 };
    expect(validatePharmacyDepartmentRead(GRID, ok)).toBeNull();
    expect(ok).toEqual({ keyword: 'YF01', page: 2, rows: 20 });
  });
});

describe('dot2503 PharmacyDepartment form đọc fail-closed (A409)', () => {
  it('khóa hợp lệ mọi alias khớp nhau, chuẩn hoá keyValue, bỏ field lạ', async () => {
    const res = await get(FORM, { keyValue: '12', id: '12', evil: 'x' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([FORM, { keyValue: '12' }, 'row']);
  });

  it('thiếu/trắng/0/âm/thập phân/không số/lệch alias -> 400, không null giả', async () => {
    const badKey: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: '1.5' },
      { keyValue: 'abc' },
      { keyValue: '2147483648' },
      { keyValue: '12', id: '13' },
    ];
    for (const params of badKey) {
      const res = await get(FORM, params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(
      validatePharmacyDepartmentRead(FORM, { KEYVALUE: 12 }),
    ).toBeNull();
    expect(
      validatePharmacyDepartmentRead(FORM, { keyValue: [12] }),
    ).not.toBeNull();
  });
});

describe('dot2503 PharmacyDepartment submit khóa/audit fail-closed', () => {
  it('keyValue 0/âm/thập phân/không số -> 400, không rơi nhánh tạo mồ côi', async () => {
    for (const keyValue of [0, '0', -1, 1.5, 'abc', '2147483648', true]) {
      const res = await post(SUBMIT, { keyValue, entity: { zt: '0' } });
      expect(res.status, String(keyValue)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa qua id/KEYVALUE alias như KeyInt, vắng trường giữ overlay cũ', async () => {
    const res = await post(SUBMIT, { KEYVALUE: 12, entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream()[1]).toEqual({ KEYVALUE: '12', entity: { zt: '0' } });

    callBaseMock.mockClear();
    const byId = await post(SUBMIT, { id: '12', entity: { px: 2 } });
    expect(byId.status).toBe(200);
    expect(upstream()[1]).toEqual({ id: '12', entity: { px: 2 } });
  });

  it('keyValue/id lệch nhau -> 400 mơ hồ, không sửa nhầm bản ghi', async () => {
    const res = await post(SUBMIT, {
      keyValue: '12',
      id: '13',
      entity: { zt: '0' },
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('entity.yfbmId khớp khóa sửa (UI gửi chuỗi) qua, lệch/khai khi tạo -> 400', async () => {
    const ok = await post(SUBMIT, {
      keyValue: '12',
      entity: { yfbmId: '12', zt: '0' },
    });
    expect(ok.status).toBe(200);
    expect(upstream()[1]).toEqual({
      keyValue: '12',
      entity: { yfbmId: 12, zt: '0' },
    });

    callBaseMock.mockClear();
    for (const body of [
      { keyValue: '12', entity: { yfbmId: 13, zt: '0' } },
      { entity: { ...VALID, yfbmId: 12 } },
      { keyValue: '12', entity: { yfbmId: 'abc', zt: '0' } },
    ]) {
      const res = await post(SUBMIT, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('audit client khai bị cắt khỏi entity, không Insert/overlay giả', async () => {
    const res = await post(SUBMIT, {
      entity: {
        ...VALID,
        CreatorCode: 'gia',
        CreateTime: '2099-01-01 00:00:00',
        LastModifierCode: 'gia',
        LastModifyTime: '2099-01-01 00:00:00',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()[1]).toEqual({ entity: VALID });
  });

  it('trùng khóa khác hoa/thường lệch giá trị -> 400, khớp nhau qua', async () => {
    for (const entity of [
      { ...VALID, YFBMMC: 'Tên khác' },
      { ...VALID, YJBMJB: '2' },
      { ...VALID, ZT: '0' },
      { ...VALID, PX: 9 },
    ]) {
      const res = await post(SUBMIT, { entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const ok = await post(SUBMIT, {
      entity: { ...VALID, YFBMMC: ` ${VALID.yfbmmc} `, ZT: true },
    });
    expect(ok.status).toBe(200);
  });

  it('nhãn lỗi required đúng Form gốc Tên/Mã/Mã khoa tương ứng', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...VALID, yfbmmc: '' }, 'Vui lòng nhập Tên'],
      [{ ...VALID, yfbmCode: '' }, 'Vui lòng nhập Mã'],
      [{ ...VALID, ksCode: '' }, 'Mã khoa tương ứng'],
    ];
    for (const [entity, label] of cases) {
      const res = await post(SUBMIT, { entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2503 PharmacyDepartment lưới typed fail-closed', () => {
  const ROW = {
    yfbmId: 12,
    yfbmCode: 'YF01',
    yfbmmc: 'Khoa dược trung tâm',
    OrganizeId: 'org-top',
    ksCode: 'KS01',
    ynwbz: '1',
    yjbmjb: 1,
    fybz: '1',
    mzzybz: '3',
    jsfs: null,
    py: 'KDTT',
    CreatorCode: '000000',
    CreateTime: '2026-12-24 10:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: null,
  };

  it('action lưới nằm trong registry typed paged', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(GRID);
  });

  it('dòng entity thật + []/paged 0 qua, không chặt hơn runtime', () => {
    const schema = basePagedSchemaForAction(GRID);
    expect(
      schema.safeParse({ rows: [ROW], total: 1, page: 1, records: 1 }).success,
    ).toBe(true);
    // String/OrganizeId null + yjbmjb byte ngoài select form vẫn qua
    // như runtime thật (form schema dot-2367, không siết enum).
    expect(
      schema.safeParse({
        rows: [{ ...ROW, OrganizeId: null, yfbmmc: null, yjbmjb: 0, zt: null }],
        total: 1,
        page: 1,
        records: 1,
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({ rows: [], total: 0, page: 1, records: 0 }).success,
    ).toBe(true);
  });

  it('dòng lỏng/sai kiểu -> fail-closed thay vì cột rỗng giả', () => {
    const schema = basePagedSchemaForAction(GRID);
    for (const row of [
      {},
      { ...ROW, yfbmId: '12' },
      { ...ROW, yjbmjb: 256 },
      { ...ROW, yjbmjb: '1' },
      { ...ROW, zt: 1 },
      { ...ROW, px: 1.5 },
      { ...ROW, CreateTime: null },
    ]) {
      expect(
        schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 }).success,
        JSON.stringify(row),
      ).toBe(false);
    }
  });
});

describe('dot2503 khoa-duoc nhãn/thứ tự Index + Form gốc', () => {
  const unitDir = dirname(fileURLToPath(import.meta.url));
  const appRoot = join(unitDir, '../..');
  const page = readFileSync(
    join(appRoot, 'src/app/du-lieu-co-ban/khoa-duoc/page.tsx'),
    'utf8',
  );
  const fieldsAt = page.indexOf('fields: [');
  const fieldsEnd = page.indexOf('], formAction', fieldsAt);
  const fieldSrc = page.slice(fieldsAt, fieldsEnd);
  const entries = [...fieldSrc.matchAll(/\{ name: '([^']+)', label: '([^']+)'([^}]*)\}/g)].map(
    (m) => ({ name: m[1], label: m[2], rest: m[3] }),
  );

  it('cột lưới đúng thứ tự/nhãn Index gốc, px cuối sau audit', () => {
    const cols = entries.filter((e) => !e.rest.includes('hideInTable'));
    expect(cols.map((e) => e.name)).toEqual([
      'yfbmmc',
      'yfbmCode',
      'py',
      'ksCode',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
      'px',
    ]);
    expect(cols.map((e) => e.label)).toEqual([
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Mã khoa',
      'Hiệu lực',
      'Người tạo',
      'Thời gian tạo',
      'Sửa cuối',
      'Thời gian sửa cuối',
      'Thứ tự',
    ]);
  });

  it('form đúng thứ tự/nhãn/required Form gốc', () => {
    const form = entries.filter((e) => !e.rest.includes('hideInForm'));
    expect(form.map((e) => e.name)).toEqual([
      'yfbmmc',
      'yfbmCode',
      'ksCode',
      'ynwbz',
      'yjbmjb',
      'fybz',
      'mzzybz',
      'py',
      'px',
      'zt',
    ]);
    expect(form.map((e) => e.label)).toEqual([
      'Tên',
      'Mã',
      'Mã khoa tương ứng',
      'Cờ trong/ngoài viện',
      'Cấp khoa dược',
      'Cờ phát thuốc',
      'Cờ ngoại trú/nội trú',
      'Mã đầu chữ',
      'Thứ tự',
      'Hiệu lực',
    ]);
    for (const name of ['yfbmmc', 'yfbmCode', 'ksCode', 'yjbmjb', 'mzzybz', 'py']) {
      const entry = form.find((e) => e.name === name);
      expect(entry?.rest, name).toContain('required: true');
    }
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(page).not.toContain('deleteAction');
  });
});
