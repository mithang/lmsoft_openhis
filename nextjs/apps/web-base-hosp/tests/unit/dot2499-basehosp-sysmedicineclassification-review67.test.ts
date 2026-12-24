import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2499 review vòng 67 slice 2 (SysMedicineClassification
 * A471 Index/A472 Form, Areas/PharmacyDrugStorage/Views/
 * SysMedicineClassification/{Index,Form}.cshtml gốc thật tồn tại
 * — ghi chú route chết trong matrix là stale như tiền lệ
 * ChargeCategory r66; A473 Details kế thừa chờ user ký, không
 * đụng): Index gốc keyword "Tên/Mã/Mã đầu chữ", cột Tên/Mã/Mã
 * đầu chữ/Ghi chú/Hiệu lực (toggle icon zt)/Người tạo/Thời
 * gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự (px cuối), nút
 * Tạo mới "Thêm phân loại thuốc"/Sửa "Sửa phân loại thuốc"
 * (chưa chọn dòng chặn "Vui lòng chọn một bản ghi"). Form gốc
 * Tên* + Mã* + Mã đầu chữ* + Ghi chú (required class) + Thứ tự
 * + Trạng thái zt checkbox Hiệu lực mặc định tích; sửa nạp
 * GetFormJson?keyValue. HOSP.API BaseController.Catalog.cs:
 * GetGridJson Page(r,"CreateTime desc") + Keyword(r)
 * (keyword/keyWord/key ưu tiên lặng lẽ), repo GetPagintionList
 * lọc zt='1' tìm ypflCode/ypflmc/py; GetListSelectJson
 * GetValidList(Keyword(r)) select * xt_ypfl zt='1' (selector
 * Phân loại thuốc của danh mục thuốc/thư viện chung, value
 * ypflCode label ypflmc); GetFormJson FindEntity(KeyInt(r))
 * (keyValue/id; thiếu khóa -> row null giả). SubmitForm đã có
 * validator BFF dot-2437, form row + lưới paged typed dot-2437.
 * Còn thiếu: (1) đọc chưa validator — keyword alias lệch nhau
 * ưu tiên lặng lẽ, keyword mảng/số/bool P() ép chuỗi, page/rows
 * rác Page() ép thầm (rows>500 cắt 500), field lạ (sidx/zt/
 * organizeId) lên upstream, GetFormJson thiếu/lệch khóa row
 * null giả như không có bản ghi. (2) GetListSelectJson chưa
 * typed trong registry rows — [{}]/{ypflId:"7"}/{zt:1} qua BFF
 * như selector thật. (3) trang Next nhãn Tên phân loại/Mã phân
 * loại lệch gốc Tên/Mã, px đứng trước zt/audit lệch cột gốc
 * (px cuối), zt nhãn "Trạng thái" lệch cột gốc "Hiệu lực".
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseRowsSchemaForAction } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(
  action: string,
  params: Record<string, string>,
): Promise<Response> {
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: cookie() },
    }),
  );
}

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      headers: { cookie: cookie(), 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2499 SysMedicineClassification validator BFF đọc', () => {
  it('A471 GetGridJson hợp lệ: trim keyword, page/rows chuẩn, bỏ field lạ', async () => {
    const res = await get('SysMedicineClassification_GetGridJson', {
      keyword: '  Thuốc ',
      page: '1',
      rows: '20',
      sidx: 'ypflmc; DROP',
      zt: '0',
      organizeId: 'org-khac',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineClassification_GetGridJson', 'paged')).toEqual({
      keyword: 'Thuốc',
      page: 1,
      rows: 20,
    });
  });

  it('A471 GetGridJson keyword alias lệch/dài/page rác -> 400, không upstream', async () => {
    const badGrid: Record<string, string>[] = [
      { keyword: 'Thuốc', key: 'Khám' },
      { keyword: 'Thuốc', keyWord: 'Khám' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: 'abc' },
      { rows: '501' },
      { rows: '1.5' },
    ];
    for (const params of badGrid) {
      callBaseMock.mockClear();
      const res = await get('SysMedicineClassification_GetGridJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
    // keyword không phải chuỗi (POST) cũng chặn (action đọc
    // không nhận POST -> 403 trước validator), không ép chuỗi P()
    callBaseMock.mockClear();
    const res = await post('SysMedicineClassification_GetGridJson', {
      keyword: ['Thuốc'],
    });
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('A472 GetFormJson khóa hợp lệ chuẩn hoá keyValue; thiếu/lệch khóa -> 400', async () => {
    callBaseMock.mockResolvedValue({ ypflId: 7 });
    let res = await get('SysMedicineClassification_GetFormJson', {
      id: ' 7 ',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineClassification_GetFormJson', 'row')).toEqual({
      keyValue: 7,
    });

    const badForm: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: 'abc' },
      { keyValue: '7', id: '8' },
    ];
    for (const params of badForm) {
      callBaseMock.mockClear();
      res = await get('SysMedicineClassification_GetFormJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('GetListSelectJson keyword hợp lệ trim + bỏ field lạ; alias lệch -> 400', async () => {
    let res = await get('SysMedicineClassification_GetListSelectJson', {
      keyword: '  Thuốc ',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(
      upstream('SysMedicineClassification_GetListSelectJson', 'rows'),
    ).toEqual({ keyword: 'Thuốc' });

    callBaseMock.mockClear();
    res = await get('SysMedicineClassification_GetListSelectJson', {
      keyword: 'Thuốc',
      key: 'Khám',
    });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

const SELECT_ROW = {
  ypflId: 7,
  ypflCode: 'PL07',
  ypflmc: 'Thuốc kháng sinh',
  py: 'TKS',
  bz: null,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
};

describe('dot-2499 SysMedicineClassification selector typed', () => {
  it('entity xt_ypfl đúng gốc qua; dòng lệch kiểu bị chặn, [] thật giữ nguyên', () => {
    const schema = baseRowsSchemaForAction(
      'SysMedicineClassification_GetListSelectJson',
    );
    expect(schema.safeParse([SELECT_ROW]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...SELECT_ROW, ypflId: '7' }],
      [{ ...SELECT_ROW, zt: 1 }],
      [{ ...SELECT_ROW, CreateTime: null }],
      [{ ...SELECT_ROW, px: '1' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('dot-2499 trang Phân loại thuốc nhãn/thứ tự cột gốc', () => {
  it('cột Tên/Mã/Mã đầu chữ/Ghi chú/Hiệu lực/audit/Thứ tự đúng Index gốc', () => {
    const page = readFileSync(
      join(
        process.cwd(),
        'src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx',
      ),
      'utf8',
    );
    const order = [
      "name: 'ypflmc', label: 'Tên'",
      "name: 'ypflCode', label: 'Mã'",
      "name: 'py', label: 'Mã đầu chữ'",
      "name: 'bz', label: 'Ghi chú'",
      "name: 'zt', label: 'Hiệu lực'",
      "name: 'CreatorCode'",
      "name: 'CreateTime'",
      "name: 'LastModifierCode'",
      "name: 'LastModifyTime'",
      "name: 'px', label: 'Thứ tự'",
    ].map((needle) => page.indexOf(needle));
    expect(order.every((idx) => idx >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page).not.toContain('Tên phân loại');
    expect(page).not.toContain('Mã phân loại');
  });
});
