import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { catalogError, MajorClassSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

/**
 * Vòng 24 S4 — typed guards fail-closed cho họ nhóm thu phí
 * (catalog.ts MajorClassSchema), họ chưa siết sau vòng 21 S5
 * (dân tộc/quốc tịch) và vòng 23 S4 (khu bệnh/quan hệ khoa–khu).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs GetsysMajorClassList: OrganizeId trắng
 *   -> FAIL, còn lại SUCCESS vô điều kiện với
 *   List<SysChargeCategoryVEntity> (rỗng thật []).
 * - SysChargeCategoryDmnService.GetList lọc zt == "1" &&
 *   OrganizeId == orgId nên zt khác "1" (kể cả null/'0'/số/bool;
 *   SQL Server bỏ qua khoảng trắng cuối khi so sánh nên '1 ' vẫn
 *   là thật) và organizeId null/trắng là lệch hợp đồng đã chứng
 *   minh, không phải dữ liệu thật.
 * - SysChargeCategoryVEntity (view V_S_xt_sfdl): dlId int32,
 *   ParentId/dllb int32 nullable, dlCode/dlmc/OrganizeId/py/
 *   mzprintreportcode/mzprintbillcode/reportdlcode/zt string.
 *   Nullability cột chuỗi chưa chứng minh nên giữ null thật, chỉ
 *   chặn thiếu field/sai kiểu (tiền lệ vòng 21/23); Newtonsoft
 *   serialize mọi property kể cả null nên thiếu field là lệch
 *   hợp đồng. Mã danh tính chữ Infinity/NaN chặn như vòng
 *   19/21/23, tên Infinity giữ nguyên văn.
 *
 * Trước sửa mọi field qua optStr/optNum/looseStr: dòng {}/thiếu
 * danh tính/sai kiểu thành null lặng rồi qua thành nhóm thu phí
 * giả 200, parentId số bị ép thành chuỗi. Nay fail-closed:
 * ApiClient ném BAD_SCHEMA -> route catalogError 502 tiếng Việt
 * có dấu.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const majorReal = {
  dlId: 2700,
  dlCode: '104',
  dlmc: 'Phi xet nghiem',
  organizeId: DEMO_ORG,
  py: 'JYF',
  mzprintreportcode: '104',
  mzprintbillcode: '104',
  parentId: null,
  reportdlcode: null,
  dllb: 2,
  zt: '1',
};

describe('vòng 24 S4 — MajorClassSchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn', () => {
    expect(MajorClassSchema.parse(majorReal)).toEqual(majorReal);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(baseApiTypedRows(MajorClassSchema).parse([])).toEqual([]);
  });

  it('null thật giữ nguyên: mã/tên/py/mã in/reportdlcode/parentId/dllb', () => {
    const row = {
      ...majorReal,
      dlCode: null,
      dlmc: null,
      py: null,
      mzprintreportcode: null,
      mzprintbillcode: null,
      reportdlcode: null,
      dllb: null,
    };
    expect(MajorClassSchema.parse(row)).toEqual(row);
  });

  it('parentId/dllb số nguyên giữ nguyên kiểu số, không ép thành chuỗi', () => {
    const parsed = MajorClassSchema.parse({ ...majorReal, parentId: 2699, dllb: 1 });
    expect(parsed.parentId).toBe(2699);
    expect(parsed.dllb).toBe(1);
  });

  it('dlId 0 và biên int32 qua; zt "1 " (khoảng trắng cuối SQL) là thật; tên Infinity giữ nguyên văn', () => {
    expect(MajorClassSchema.parse({ ...majorReal, dlId: 0 }).dlId).toBe(0);
    expect(MajorClassSchema.parse({ ...majorReal, dlId: 2147483647 }).dlId).toBe(2147483647);
    expect(MajorClassSchema.parse({ ...majorReal, dlId: -2147483648 }).dlId).toBe(-2147483648);
    expect(MajorClassSchema.parse({ ...majorReal, zt: '1 ' }).zt).toBe('1 ');
    expect(MajorClassSchema.parse({ ...majorReal, dlmc: 'Infinity' }).dlmc).toBe('Infinity');
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = MajorClassSchema.parse({ ...majorReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 24 S4 — payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(MajorClassSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(majorReal)) {
      const row: Record<string, unknown> = { ...majorReal };
      delete row[key];
      expect(MajorClassSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('dlId sai kiểu/lẻ/ngoài int32/Infinity/NaN bị chặn, không thành null lặng', () => {
    for (const bad of ['2700', 1.5, 2147483648, -2147483649, Infinity, NaN, true, null, {}, []]) {
      expect(MajorClassSchema.safeParse({ ...majorReal, dlId: bad }).success).toBe(false);
    }
  });

  it('parentId/dllb sai kiểu (chuỗi/bool/lẻ/Infinity/object) bị chặn, không ép kiểu lặng', () => {
    for (const bad of ['2699', '2', 1.5, Infinity, NaN, true, false, {}, []]) {
      expect(MajorClassSchema.safeParse({ ...majorReal, parentId: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, dllb: bad }).success).toBe(false);
    }
  });

  it('zt lệch lọc gốc zt="1" bị chặn (null/0/số/bool/trắng), không hiện nhóm đã tắt', () => {
    for (const bad of [null, '0', '', ' ', '01', 1, true, {}, []]) {
      expect(MajorClassSchema.safeParse({ ...majorReal, zt: bad }).success).toBe(false);
    }
  });

  it('organizeId null/trắng/sai kiểu bị chặn (service lọc theo org không trắng)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(MajorClassSchema.safeParse({ ...majorReal, organizeId: bad }).success).toBe(false);
    }
  });

  it('chuỗi sai kiểu (số/bool/object/mảng) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(MajorClassSchema.safeParse({ ...majorReal, dlCode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, dlmc: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, py: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, mzprintreportcode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, mzprintbillcode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, reportdlcode: bad }).success).toBe(false);
    }
  });

  it('mã danh tính Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(MajorClassSchema.safeParse({ ...majorReal, dlCode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, mzprintreportcode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, mzprintbillcode: bad }).success).toBe(false);
      expect(MajorClassSchema.safeParse({ ...majorReal, reportdlcode: bad }).success).toBe(false);
    }
  });

  it('một dòng rác trong mảng làm cả danh sách fail, không lọc lặng dòng hỏng', () => {
    expect(baseApiTypedRows(MajorClassSchema).safeParse([majorReal, {}]).success).toBe(false);
    expect(baseApiTypedRows(MajorClassSchema).safeParse([majorReal, null]).success).toBe(false);
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách nhóm thu phí',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách nhóm thu phí');
    expect(body.kind).toBe('UPSTREAM');
  });
});
