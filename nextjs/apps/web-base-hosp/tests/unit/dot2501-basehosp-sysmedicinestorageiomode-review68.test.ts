import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2501 review vòng 68 slice 1 (SysMedicineStorageIOMode
 * A477 Index/A478 Form, Areas/PharmacyDrugStorage/Views/
 * SysMedicineStorageIOMode/{Index,Form}.cshtml gốc thật; A479
 * Details kế thừa chờ user ký, không đụng). Planning/DOD:
 * Index gốc keyword "Tên/Mã", cột Tên(crkfsmc)/Mã(crkfsCode)/
 * Cờ xuất/nhập kho(crkbz 0 Nhập kho, còn lại Xuất kho)/Thứ tự
 * (px)/Hiệu lực(zt toggle)/Thời gian tạo/Thời gian sửa cuối,
 * nút Tạo mới "Thêm phương thức nhập/xuất"/Sửa "Sửa phương
 * thức nhập/xuất"/Xóa. Form gốc Tên* + Mã* (tự sinh
 * GetNewFieldUniqueValue khi thêm — nhóm chờ user, không đụng)
 * + Cờ xuất/nhập kho* dropdown EnumCrkbz In=0/Out=1 + Thứ tự
 * + Trạng thái zt checkbox Hiệu lực mặc định tích; sửa nạp
 * GetFormJson?keyValue. HOSP.API BaseController.Catalog.cs:
 * GetGridJson GetList(Keyword(r)) mảng trần select *
 * xt_ypcrkfs tìm crkfsmc/crkfsCode (không phân trang thật,
 * client Next vẫn gửi page/rows), GetFormJson
 * FindEntity(KeyInt(r)) keyValue/id, SubmitForm Ent overlay +
 * ApplyFlag zt + chỉ Require crkfsCode (validator BFF dot-2438
 * đã ép required Tên/Mã/crkbz + px/zt, lưới/form typed
 * SysMedicineStorageIOModeFormSchema dot-2363/2438).
 * Còn thiếu: (1) đọc chưa validator — keyword alias
 * keyword/keyWord/key lệch ưu tiên lặng lẽ, mảng/số/bool P()
 * ép chuỗi, page/rows rác lên upstream, GetFormJson thiếu/
 * lệch khóa row null giả, field lạ (sidx/zt/crkbz/organizeId)
 * lên upstream. (2) submit khóa alias chưa khóa: keyValue/id
 * lệch nhau PInt ưu tiên lặng lẽ, entity.crkfsId lệch khóa sửa
 * hoặc khai khi tạo mới, trùng field khác hoa/thường giá trị
 * lệch nhau Ent overlay lấy sau lặng lẽ, audit client khai
 * CreateTime/LastModifyTime lọt entity (CreatorCode/
 * LastModifierCode sanitize toàn cục đã cắt). (3) trang Next
 * nhãn Tên phương thức/Mã phương thức lệch gốc Tên/Mã, px
 * đứng trước crkbz lệch thứ tự cột/form gốc, zt nhãn
 * "Trạng thái" lệch cột gốc "Hiệu lực". Schema lưới/form giữ
 * nguyên: select * + Newtonsoft không bỏ null nên audit luôn
 * có mặt, string null/trắng legacy (crkbz/zt) vẫn qua — không
 * chặt hơn payload runtime thật. callBase mock: không
 * upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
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

const VALID = {
  crkfsmc: 'Nhập từ nhà cung cấp',
  crkfsCode: 'NK01',
  crkbz: '0',
  zt: '1',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2501 SysMedicineStorageIOMode validator BFF đọc', () => {
  it('A477 GetGridJson hợp lệ: trim keyword, page/rows chuẩn, bỏ field lạ', async () => {
    const res = await get('SysMedicineStorageIOMode_GetGridJson', {
      keyword: '  Nhập ',
      page: '1',
      rows: '20',
      sidx: 'crkfsmc; DROP',
      zt: '0',
      crkbz: '1',
      organizeId: 'org-khac',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineStorageIOMode_GetGridJson', 'paged')).toEqual({
      keyword: 'Nhập',
      page: 1,
      rows: 20,
    });
  });

  it('A477 GetGridJson alias keyword nhất quán qua, lệch/dài/page rác -> 400', async () => {
    const ok = await get('SysMedicineStorageIOMode_GetGridJson', {
      keyword: 'NK01',
      keyWord: ' NK01 ',
      key: 'NK01',
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysMedicineStorageIOMode_GetGridJson', 'paged')).toEqual({
      keyword: 'NK01',
    });

    const bad: Record<string, string>[] = [
      { keyword: 'Nhập', key: 'Xuất' },
      { keyword: 'Nhập', keyWord: 'Xuất' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: 'abc' },
      { page: '1.5' },
      { rows: '501' },
      { rows: '-1' },
      { rows: 'abc' },
    ];
    for (const params of bad) {
      callBaseMock.mockClear();
      const res = await get('SysMedicineStorageIOMode_GetGridJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A477 GetGridJson keyword mảng/số/bool qua POST -> 400, không ép chuỗi', async () => {
    for (const keyword of [['Nhập'], 123, true, { v: 'Nhập' }]) {
      callBaseMock.mockClear();
      const res = await post('SysMedicineStorageIOMode_GetGridJson', {
        keyword,
      });
      // Mảng bị sanitize/BFF chặn 403 trước validator; số/bool 400.
      expect([400, 403], JSON.stringify(keyword)).toContain(res.status);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A478 GetFormJson khóa nhất quán qua, thiếu/lệch/rác -> 400', async () => {
    const ok = await get('SysMedicineStorageIOMode_GetFormJson', {
      keyValue: '5',
      id: '5',
      foo: 'bar',
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysMedicineStorageIOMode_GetFormJson', 'row')).toEqual({
      keyValue: 5,
    });

    const bad: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: '5', id: '6' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: 'abc' },
      { id: '1.5' },
    ];
    for (const params of bad) {
      callBaseMock.mockClear();
      const res = await get('SysMedicineStorageIOMode_GetFormJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

describe('dot-2501 SysMedicineStorageIOMode submit khóa alias + audit', () => {
  it('keyValue/id lệch nhau hoặc khác hoa/thường lệch -> 400', async () => {
    for (const body of [
      { keyValue: 5, id: 6, entity: { ...VALID } },
      { KeyValue: '5', ID: '6', entity: { ...VALID } },
      { keyValue: '5', keyvalue: '6', entity: { ...VALID } },
    ]) {
      callBaseMock.mockClear();
      const res = await post('SysMedicineStorageIOMode_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('entity.crkfsId lệch khóa sửa / khai khi tạo mới -> 400; khớp thì qua', async () => {
    for (const body of [
      { keyValue: 5, entity: { ...VALID, crkfsId: 6 } },
      { keyValue: 5, entity: { ...VALID, CRKFSID: '6' } },
      { entity: { ...VALID, crkfsId: 5 } },
      { keyValue: '', entity: { ...VALID, crkfsId: '5' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post('SysMedicineStorageIOMode_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }

    const ok = await post('SysMedicineStorageIOMode_SubmitForm', {
      keyValue: '5',
      id: 5,
      entity: { crkfsId: 5, zt: '0' },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysMedicineStorageIOMode_SubmitForm', 'ack')).toEqual({
      keyValue: 5,
      entity: { crkfsId: 5, zt: '0' },
    });
  });

  it('audit client khai bị cắt khỏi entity trước upstream', async () => {
    const res = await post('SysMedicineStorageIOMode_SubmitForm', {
      entity: {
        ...VALID,
        CreatorCode: 'gia-mao',
        CreateTime: '2099-01-01 00:00:00',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2099-01-01 00:00:00',
        createtime: '2099-01-01',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysMedicineStorageIOMode_SubmitForm', 'ack')).toEqual({
      entity: { ...VALID },
    });
  });

  it('trùng field khác hoa/thường giá trị lệch -> 400, cùng giá trị qua', async () => {
    for (const entity of [
      { ...VALID, CRKFSMC: 'Tên khác' },
      { ...VALID, crkfscode: 'NK02' },
      { ...VALID, CRKBZ: '1' },
      { ...VALID, px: 1, PX: 2 },
      { ...VALID, ZT: '0' },
    ]) {
      callBaseMock.mockClear();
      const res = await post('SysMedicineStorageIOMode_SubmitForm', {
        entity,
      });
      expect(res.status, JSON.stringify(entity)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }

    const ok = await post('SysMedicineStorageIOMode_SubmitForm', {
      entity: { ...VALID, CRKFSMC: ` ${VALID.crkfsmc} `, CRKBZ: 0 },
    });
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });
});

describe('dot-2501 trang + schema lưới đúng gốc, không chặt hơn runtime', () => {
  it('trang nhãn/thứ tự cột-form đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(
        process.cwd(),
        'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
      ),
      'utf8',
    );
    expect(page).not.toContain('Tên phương thức');
    expect(page).not.toContain('Mã phương thức');
    const order = [
      "name: 'crkfsmc', label: 'Tên'",
      "name: 'crkfsCode', label: 'Mã'",
      "name: 'crkbz', label: 'Cờ xuất/nhập kho'",
      "name: 'px', label: 'Thứ tự'",
      "name: 'zt', label: 'Hiệu lực'",
      "name: 'CreateTime', label: 'Thời gian tạo'",
      "name: 'LastModifyTime', label: 'Thời gian sửa cuối'",
    ];
    let last = -1;
    for (const needle of order) {
      const idx = page.indexOf(needle);
      expect(idx, needle).toBeGreaterThan(last);
      last = idx;
    }
  });

  it('schema lưới: audit/px/crkbz/zt null legacy qua, sai kiểu chặn', () => {
    const schema = basePagedSchemaForAction(
      'SysMedicineStorageIOMode_GetGridJson',
    );
    const row = {
      crkfsId: 5,
      crkfsCode: null,
      crkfsmc: null,
      crkbz: null,
      zt: null,
      CreatorCode: null,
      CreateTime: '2026-12-01 08:00:00',
      LastModifierCode: null,
      LastModifyTime: null,
      px: null,
    };
    expect(schema.parse([row])).toEqual({
      rows: [row],
      total: 1,
      page: 1,
      records: 1,
    });
    for (const bad of [
      [{}],
      [{ ...row, crkfsId: '5' }],
      [{ ...row, crkbz: 0 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});
