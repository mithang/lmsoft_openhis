import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { catalogError, PatiAreaSchema, WardDeptRelationSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

/**
 * Vòng 23 S4 — typed guards fail-closed cho họ khu bệnh / quan hệ
 * khoa–khu (catalog.ts PatiAreaSchema/WardDeptRelationSchema), họ
 * chưa siết sau vòng 18–22 (cơ sở/ứng dụng/ủy quyền, dân tộc/quốc
 * tịch, trang thuốc).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs GetsysPatiAreaList/GetsysWardDeptRelation:
 *   OrganizeId trắng -> FAIL, còn lại SUCCESS vô điều kiện với
 *   List<SysWardVEntity>/List<SysDepartmentWardRelationVO> (rỗng
 *   thật []).
 * - SysWardVEntity: bqId int32, bqCode/bqmc/OrganizeId/py/zt string;
 *   SysWardDmnService.GetbqList lọc zt == "1" && OrganizeId == orgId
 *   nên zt khác "1" (kể cả null/'0'/số/bool) và OrganizeId
 *   null/trắng là lệch hợp đồng đã chứng minh, không phải dữ liệu
 *   thật. Nullability cột bqCode/bqmc/py chưa chứng minh nên giữ
 *   null thật, chỉ chặn thiếu field/sai kiểu (tiền lệ vòng 21 S5).
 * - SysWardDmnService.GetWardbyDept SQL chỉ select a.bqCode bq,
 *   a.bqmc, c.Code ks, c.Name ksmc với LEFT JOIN quan hệ/khoa nên
 *   ks/ksmc null là thật (khu chưa gắn khoa); kspy/bqpy của VO
 *   không được select nên luôn null (probe dot-55 xác nhận).
 *   Newtonsoft serialize mọi property kể cả null nên thiếu field
 *   là lệch hợp đồng.
 *
 * Trước sửa mọi field qua optStr/optNum/looseStr: dòng {}/thiếu
 * danh tính/sai kiểu thành null lặng rồi qua thành khu bệnh/quan
 * hệ giả 200. Nay fail-closed: ApiClient ném BAD_SCHEMA -> route
 * catalogError 502 tiếng Việt có dấu.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const wardReal = {
  bqId: 1,
  bqCode: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  organizeId: DEMO_ORG,
  py: 'NKyiBQ',
  zt: '1',
};
const relationReal = {
  ks: 'KS09',
  ksmc: 'Khoa Noi tru tong hop',
  kspy: null,
  bq: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  bqpy: null,
};

describe('vòng 23 S4 — PatiAreaSchema/WardDeptRelationSchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn', () => {
    expect(PatiAreaSchema.parse(wardReal)).toEqual(wardReal);
    expect(WardDeptRelationSchema.parse(relationReal)).toEqual(relationReal);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(baseApiTypedRows(PatiAreaSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(WardDeptRelationSchema).parse([])).toEqual([]);
  });

  it('null thật giữ nguyên: bqCode/bqmc/py và ks/ksmc khi khu chưa gắn khoa (LEFT JOIN)', () => {
    const ward = { ...wardReal, bqCode: null, bqmc: null, py: null };
    expect(PatiAreaSchema.parse(ward)).toEqual(ward);
    const rel = { ...relationReal, ks: null, ksmc: null, bq: null, bqmc: null };
    expect(WardDeptRelationSchema.parse(rel)).toEqual(rel);
  });

  it('bqId 0 và biên int32 qua; tên Infinity/NaN là chuỗi thật giữ nguyên văn', () => {
    expect(PatiAreaSchema.parse({ ...wardReal, bqId: 0 }).bqId).toBe(0);
    expect(PatiAreaSchema.parse({ ...wardReal, bqId: 2147483647 }).bqId).toBe(2147483647);
    expect(PatiAreaSchema.parse({ ...wardReal, bqId: -2147483648 }).bqId).toBe(-2147483648);
    expect(PatiAreaSchema.parse({ ...wardReal, bqmc: 'Infinity' }).bqmc).toBe('Infinity');
    expect(WardDeptRelationSchema.parse({ ...relationReal, ksmc: 'NaN' }).ksmc).toBe('NaN');
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = PatiAreaSchema.parse({ ...wardReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
    const parsedRel = WardDeptRelationSchema.parse({ ...relationReal, cotLaVendorThem: 2 });
    expect((parsedRel as Record<string, unknown>)['cotLaVendorThem']).toBe(2);
  });
});

describe('vòng 23 S4 — payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(PatiAreaSchema.safeParse({}).success).toBe(false);
    expect(WardDeptRelationSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(wardReal)) {
      const row: Record<string, unknown> = { ...wardReal };
      delete row[key];
      expect(PatiAreaSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
    for (const key of Object.keys(relationReal)) {
      const row: Record<string, unknown> = { ...relationReal };
      delete row[key];
      expect(WardDeptRelationSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('bqId sai kiểu/lẻ/ngoài int32/Infinity/NaN bị chặn, không thành null lặng', () => {
    for (const bad of ['1', 1.5, 2147483648, -2147483649, Infinity, NaN, true, null, {}, []]) {
      expect(PatiAreaSchema.safeParse({ ...wardReal, bqId: bad }).success).toBe(false);
    }
  });

  it('zt lệch lọc gốc zt="1" bị chặn (null/0/số/bool/trắng), không hiện khu đã tắt', () => {
    for (const bad of [null, '0', '', ' ', 1, true, {}, []]) {
      expect(PatiAreaSchema.safeParse({ ...wardReal, zt: bad }).success).toBe(false);
    }
  });

  it('organizeId null/trắng/sai kiểu bị chặn (service lọc theo org không trắng)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(PatiAreaSchema.safeParse({ ...wardReal, organizeId: bad }).success).toBe(false);
    }
  });

  it('chuỗi sai kiểu (số/bool/object/mảng) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(PatiAreaSchema.safeParse({ ...wardReal, bqCode: bad }).success).toBe(false);
      expect(PatiAreaSchema.safeParse({ ...wardReal, bqmc: bad }).success).toBe(false);
      expect(PatiAreaSchema.safeParse({ ...wardReal, py: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, ks: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, ksmc: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, bq: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, bqmc: bad }).success).toBe(false);
    }
  });

  it('kspy/bqpy không được SQL gốc select nên khác null là lệch spec', () => {
    for (const bad of ['NK', '', 1, true, {}, []]) {
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, kspy: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, bqpy: bad }).success).toBe(false);
    }
  });

  it('mã danh tính Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(PatiAreaSchema.safeParse({ ...wardReal, bqCode: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, ks: bad }).success).toBe(false);
      expect(WardDeptRelationSchema.safeParse({ ...relationReal, bq: bad }).success).toBe(false);
    }
  });

  it('một dòng rác trong mảng làm cả danh sách fail, không lọc lặng dòng hỏng', () => {
    expect(baseApiTypedRows(PatiAreaSchema).safeParse([wardReal, {}]).success).toBe(false);
    expect(baseApiTypedRows(WardDeptRelationSchema).safeParse([relationReal, null]).success).toBe(false);
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách khu bệnh',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách khu bệnh');
    expect(body.kind).toBe('UPSTREAM');
  });
});
