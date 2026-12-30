import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { catalogError, NationalitySchema, NationSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

/**
 * Vòng 21 S5 — typed guards fail-closed cho họ dân tộc/quốc tịch
 * (catalog.ts NationSchema/NationalitySchema).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - SystemController.cs:114-130 GetsysNationalityList/GetsysNationList
 *   trả BusResult<List<SysNationalityVEntity/SysNationVEntity>> SUCCESS
 *   vô điều kiện, Data là List (rỗng thật []).
 * - SysNationDmnService.cs:16-17 chỉ select mzCode, mzmc, py từ
 *   V_S_xt_mz where zt='1' → mzId mặc định 0, zt null, audit mặc định
 *   (createTime '0001-01-01T00:00:00', creatorCode/lastModifyTime/
 *   lastModifierCode null) là dữ liệu THẬT (probe dot-55).
 * - SysNationalityDmnService.cs:16-17 select gjId, gjCode, py, gjmc
 *   where zt='1' → zt null thật, gjId int.
 * - Entity SysNationVEntity/SysNationalityVEntity: Id int32, Code/Name/
 *   py/zt string; Newtonsoft serialize mọi property (kể cả null) nên
 *   thiếu field là lệch hợp đồng. Nullability cột chưa chứng minh nên
 *   code/name/py/zt giữ null thật, chỉ chặn thiếu field/sai kiểu
 *   (tiền lệ intPkDictSchema dot-2376, DepartSchema dot-2315).
 *
 * Trước sửa mọi field qua optStr/optNum/looseStr: dòng {}/thiếu danh
 * tính/sai kiểu (bool/object/mảng/Infinity) thành null lặng rồi qua
 * thành dân tộc/quốc tịch giả 200. Nay fail-closed: ApiClient ném
 * BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu.
 */

const nationReal = {
  mzId: 0,
  mzCode: '000000011',
  mzmc: 'Bo Y',
  py: 'BYZ',
  zt: null,
  createTime: '0001-01-01T00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};
const nationalityReal = {
  gjId: 1,
  gjCode: 'cn',
  gjmc: 'Trung Quoc',
  py: 'zg',
  zt: null,
  createTime: '0001-01-01T00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

describe('vòng 21 S5 — NationSchema/NationalitySchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn: mzId 0, zt/audit null', () => {
    expect(NationSchema.parse(nationReal)).toEqual(nationReal);
    expect(NationalitySchema.parse(nationalityReal)).toEqual(nationalityReal);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(baseApiTypedRows(NationSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(NationalitySchema).parse([])).toEqual([]);
  });

  it('null thật ở code/name/py/zt giữ nguyên, không bịa giá trị', () => {
    const row = { ...nationReal, mzCode: null, mzmc: null, py: null };
    expect(NationSchema.parse(row)).toEqual(row);
    const row2 = { ...nationalityReal, gjCode: null, gjmc: null, py: null };
    expect(NationalitySchema.parse(row2)).toEqual(row2);
  });

  it('tên Infinity/NaN là chuỗi thật giữ nguyên văn (chỉ mã danh tính bị chặn)', () => {
    expect(NationSchema.parse({ ...nationReal, mzmc: 'Infinity' }).mzmc).toBe('Infinity');
    expect(NationalitySchema.parse({ ...nationalityReal, gjmc: 'NaN' }).gjmc).toBe('NaN');
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = NationSchema.parse({ ...nationReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 21 S5 — payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(NationSchema.safeParse({}).success).toBe(false);
    expect(NationalitySchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(nationReal)) {
      const row: Record<string, unknown> = { ...nationReal };
      delete row[key];
      expect(NationSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
    for (const key of Object.keys(nationalityReal)) {
      const row: Record<string, unknown> = { ...nationalityReal };
      delete row[key];
      expect(NationalitySchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('id sai kiểu/lẻ/ngoài int32/Infinity/NaN bị chặn, 0 và biên int32 qua', () => {
    for (const bad of ['0', 0.5, 2147483648, -2147483649, Infinity, NaN, true, null, {}, []]) {
      expect(NationSchema.safeParse({ ...nationReal, mzId: bad }).success).toBe(false);
      expect(NationalitySchema.safeParse({ ...nationalityReal, gjId: bad }).success).toBe(false);
    }
    expect(NationSchema.parse({ ...nationReal, mzId: 2147483647 }).mzId).toBe(2147483647);
    expect(NationalitySchema.parse({ ...nationalityReal, gjId: -2147483648 }).gjId).toBe(-2147483648);
  });

  it('code/name/py/zt sai kiểu (số/bool/object/mảng) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(NationSchema.safeParse({ ...nationReal, mzCode: bad }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationReal, mzmc: bad }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationReal, py: bad }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationReal, zt: bad }).success).toBe(false);
      expect(NationalitySchema.safeParse({ ...nationalityReal, gjCode: bad }).success).toBe(false);
      expect(NationalitySchema.safeParse({ ...nationalityReal, gjmc: bad }).success).toBe(false);
    }
  });

  it('mã danh tính Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', '+Infinity', ' NaN ', 'NAN']) {
      expect(NationSchema.safeParse({ ...nationReal, mzCode: bad }).success).toBe(false);
      expect(NationalitySchema.safeParse({ ...nationalityReal, gjCode: bad }).success).toBe(false);
    }
  });

  it('audit sai kiểu/createTime trắng bị chặn', () => {
    expect(NationSchema.safeParse({ ...nationReal, createTime: null }).success).toBe(false);
    expect(NationSchema.safeParse({ ...nationReal, createTime: '   ' }).success).toBe(false);
    expect(NationSchema.safeParse({ ...nationReal, createTime: 0 }).success).toBe(false);
    expect(NationalitySchema.safeParse({ ...nationalityReal, creatorCode: true }).success).toBe(false);
    expect(NationalitySchema.safeParse({ ...nationalityReal, lastModifyTime: {} }).success).toBe(false);
    expect(NationalitySchema.safeParse({ ...nationalityReal, lastModifierCode: [] }).success).toBe(false);
  });

  it('một dòng rác trong mảng làm cả danh sách fail, không lọc lặng thành tổng thiếu giả', () => {
    expect(baseApiTypedRows(NationSchema).safeParse([nationReal, {}]).success).toBe(false);
    expect(baseApiTypedRows(NationalitySchema).safeParse([nationalityReal, null]).success).toBe(false);
  });
});

describe('vòng 21 S5 — lỗi hiện rõ tiếng Việt có dấu', () => {
  it('catalogError với BAD_SCHEMA trả 502, error/detail tiếng Việt có dấu', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 200 }),
      'danh sách dân tộc',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; detail: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách dân tộc');
    expect(body.detail).toBe('Dữ liệu trả về không đúng định dạng');
  });
});
