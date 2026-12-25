import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2495 review vòng 66 slice 1 (PharmacyDepartment
 * A128 OpenMadicineForm/A129 OpenMedicineIndex/A130
 * OpenMedicineSubmitForm): đối chiếu OpenMedicineIndex.cshtml
 * (lưới Id ẩn/yfbmmc/dlmc/zt Hiệu lực/audit/px cuối, tìm
 * Tên/Mã/Mã đầu chữ, chỉ Tạo mới + Sửa) + OpenMadicineForm.cshtml
 * (Tổ chức*, Mã khoa dược yfbmCode*, Mã nhóm thu phí lớn dlCode*,
 * Thứ tự px TRƯỚC Trạng thái zt checkbox Hiệu lực) +
 * PharmacyDepartmentController gốc + HOSP.API
 * BaseController.Pharmacy.cs: lưới OpenMedicineIndex(Org(r),
 * Keyword(r)) với Keyword = FirstNonEmpty(keyword, keyWord,
 * P("key")) và P ép mảng->csv/bool->true-false/object->JSON
 * thành chuỗi tìm kiếm rác (lưới rỗng giả); form
 * FindEntity(Key(r)) Key = P("keyValue","id") thiếu/trắng/lệch
 * dạng -> FindEntity(null/"123") trả data null giả thay vì lỗi;
 * submit Ent overlay + ApplyFlag + ForceIdentity + repo
 * submitForm (tạo: Id Guid + Create() đóng CreatorCode/
 * CreateTime/zt="1" nhưng KHÔNG đóng LastModifyTime nên client
 * khai entity.LastModifyTime tương lai được Insert thẳng, audit
 * giả; sửa: Modify() đóng LastModifyTime + repo khôi phục
 * CreatorCode/CreateTime cũ; entity.yfbmmc/dlmc là tên VO lưới
 * không phải property SysPharmacyDepartmentOpenMedicineEntity
 * nên Ent bỏ qua lặng lẽ mà ack thành công). dot-2427/2460 đã
 * ép required mã/px/zt/khóa sửa phía BFF nhưng 2 đường đọc hỗ
 * trợ A128/A129 chưa validate và audit-date/tên VO chưa chặn.
 * Nay BFF fail-closed (tiền lệ dot-2486/2492/2493): lưới
 * keyword/keyWord/key nếu có phải chuỗi ≤200 khớp nhau, trim,
 * page nguyên ≥1/rows 1..500, chỉ giữ keyword/page/rows lên
 * upstream; form keyValue/id bắt buộc chuỗi không trắng khớp
 * nhau, chuẩn hoá keyValue; submit cắt CreateTime/
 * LastModifyTime khỏi entity (server đóng dấu), chặn
 * yfbmmc/dlmc. Trang: px form (hideInTable) trước zt như form
 * gốc, px cột (hideInForm) cuối lưới như Index gốc.
 * callBase mock: test không chạm upstream, không ghi DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

const GRID = 'PharmacyDepartment_GetOpenMedicineGridJson';
const FORM = 'PharmacyDepartment_GetOpenMedicineFormJson';
const SUBMIT = 'PharmacyDepartment_OpenMedicineSubmitForm';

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

describe('dot2495 OpenMedicine lưới/form đọc fail-closed (A128/A129)', () => {
  it('lưới hợp lệ: keyword trim + page/rows chuỗi UI thành số, field lạ bị bỏ', async () => {
    const res = await get(GRID, {
      keyword: '  YF01 ',
      page: '1',
      rows: '20',
      evil: 'x',
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([
      GRID,
      { keyword: 'YF01', page: 1, rows: 20 },
      'paged',
    ]);

    callBaseMock.mockClear();
    const bare = await get(GRID, { keyWord: 'Đông y' });
    expect(bare.status).toBe(200);
    expect(upstream()).toEqual([GRID, { keyword: 'Đông y' }, 'paged']);

    callBaseMock.mockClear();
    const empty = await get(GRID, { keyword: '   ' });
    expect(empty.status).toBe(200);
    expect(upstream()).toEqual([GRID, {}, 'paged']);
  });

  it('lưới keyword lệch dạng/lệch alias/quá dài hoặc page-rows rác -> 400, không upstream', async () => {
    for (const body of [
      { keyword: 'YF01', keyWord: 'DL01' },
      { keyword: 'YF01', KEY: 'DL01' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: 'abc' },
      { rows: '0' },
      { rows: '501' },
      { rows: '20.5' },
      { page: '1', PAGE: '2' },
    ]) {
      const res = await get(GRID, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('form hợp lệ: id/KEYVALUE chuẩn hoá keyValue, field lạ bị bỏ', async () => {
    const res = await get(FORM, { id: ' om-1 ', evil: '1' });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual([FORM, { keyValue: 'om-1' }, 'row']);
  });

  it('form thiếu/trắng/lệch dạng/lệch khóa -> 400 thay vì data null giả', async () => {
    for (const body of [
      {},
      { keyValue: '' },
      { keyValue: '   ' },
      { keyValue: 'om-1', id: 'om-2' },
      { keyValue: 'x'.repeat(201) },
    ]) {
      const res = await get(FORM, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2495 OpenMedicineSubmitForm audit/tên VO fail-closed (A130)', () => {
  it('tạo/sửa: CreateTime/LastModifyTime client khai bị cắt, phần còn lại nguyên', async () => {
    callBaseMock.mockResolvedValue('Thao tác thành công');
    const create = await post(SUBMIT, {
      entity: {
        yfbmCode: 'YF01',
        dlCode: 'DL01',
        zt: '1',
        px: 2,
        CreateTime: '2999-01-01T00:00:00',
        LastModifyTime: '2999-01-01T00:00:00',
      },
    });
    expect(create.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { entity: { yfbmCode: 'YF01', dlCode: 'DL01', zt: '1', px: 2 } },
      'ack',
    ]);

    callBaseMock.mockClear();
    const edit = await post(SUBMIT, {
      keyValue: 'om-1',
      entity: {
        Id: 'om-1',
        zt: '0',
        createtime: { bad: true },
        LASTMODIFYTIME: ['2999-01-01'],
      },
    });
    expect(edit.status).toBe(200);
    expect(upstream()).toEqual([
      SUBMIT,
      { keyValue: 'om-1', entity: { Id: 'om-1', zt: '0' } },
      'ack',
    ]);
  });

  it('entity.yfbmmc/dlmc (tên VO lưới, Ent bỏ qua lặng lẽ) -> 400', async () => {
    for (const entity of [
      { yfbmCode: 'YF01', dlCode: 'DL01', yfbmmc: 'Khoa dược' },
      { yfbmCode: 'YF01', dlCode: 'DL01', DLMC: 'Nhóm lớn' },
    ]) {
      const res = await post(SUBMIT, { entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hồi quy dot-2427/2460: thiếu mã/khóa số vẫn 400, tạo hợp lệ vẫn qua', async () => {
    for (const body of [
      { entity: { dlCode: 'DL01' } },
      { keyValue: 123, entity: {} },
      { entity: { yfbmCode: 'YF01', dlCode: 'DL01', zt: '2' } },
    ]) {
      const res = await post(SUBMIT, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    callBaseMock.mockResolvedValue('Thao tác thành công');
    const ok = await post(SUBMIT, {
      entity: { yfbmCode: 'YF01', dlCode: 'DL01' },
    });
    expect(ok.status).toBe(200);
    upstream();
  });
});

describe('dot2495 trang danh-sach-mo thứ tự px/zt đúng gốc (A128/A129)', () => {
  it('form px trước zt, cột px cuối lưới sau audit', () => {
    const unitDir = dirname(fileURLToPath(import.meta.url));
    const page = readFileSync(
      join(
        unitDir,
        '../../src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx',
      ),
      'utf8',
    );
    const formPx = page.indexOf("name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true");
    const zt = page.indexOf("{ name: 'zt', label: 'Hiệu lực' }");
    const tablePx = page.indexOf("name: 'px', label: 'Thứ tự', hideInForm: true");
    const lastAudit = page.indexOf("name: 'LastModifyTime'");
    expect(formPx).toBeGreaterThan(-1);
    expect(zt).toBeGreaterThan(formPx);
    expect(tablePx).toBeGreaterThan(lastAudit);
  });
});
