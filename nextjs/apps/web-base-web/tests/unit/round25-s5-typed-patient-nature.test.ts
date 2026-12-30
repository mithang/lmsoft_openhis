import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { catalogError, PatientNatureSchema } from '@/lib/catalog';
import { baseApiTypedRows } from '@/lib/baseapi';

/**
 * Vòng 25 S5 — typed guards fail-closed cho họ tính chất bệnh nhân
 * (catalog.ts PatientNatureSchema), họ chưa siết sau vòng 21 S5
 * (dân tộc/quốc tịch), vòng 23 S4 (khu bệnh/quan hệ khoa–khu) và
 * vòng 24 S4 (nhóm thu phí).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs GetsysPatientNatureList: OrganizeId
 *   trắng -> FAIL, còn lại SUCCESS vô điều kiện với
 *   List<SysPatientNatureEntity> (rỗng thật []).
 * - SysPatBasicInfoAppDmnService.GetBRXZListAsync lọc
 *   zt == "1" && OrganizeId == orgId nên zt khác "1" (kể cả
 *   null/'0'/số/bool; SQL Server bỏ qua khoảng trắng cuối khi so
 *   sánh nên '1 ' vẫn là thật) và organizeId null/trắng là lệch
 *   hợp đồng đã chứng minh, không phải dữ liệu thật.
 * - SysPatientNatureEntity: brxzbh int32, bzs/px/ParentId int32
 *   nullable, CreateTime DateTime, LastModifyTime DateTime?,
 *   còn lại string. Nullability cột chuỗi chưa chứng minh nên
 *   giữ null thật, chỉ chặn thiếu field/sai kiểu (tiền lệ vòng
 *   21/23/24); Newtonsoft serialize mọi property kể cả null nên
 *   thiếu field là lệch hợp đồng. Mã danh tính brxz/insutype chữ
 *   Infinity/NaN chặn như vòng 19/21/23/24, tên Infinity giữ
 *   nguyên văn.
 *
 * Trước sửa mọi field qua optStr/optNum/looseStr/looseCode: dòng
 * {}/thiếu danh tính/sai kiểu thành null lặng rồi qua thành tính
 * chất giả 200, bzs/parentId số bị ép thành chuỗi. Nay
 * fail-closed: ApiClient ném BAD_SCHEMA -> route catalogError
 * 502 tiếng Việt có dấu.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const natureReal = {
  brxzbh: 386,
  organizeId: DEMO_ORG,
  brxz: '11',
  brxzmc: 'Bao hiem y te cong nhan vien',
  py: 'ZGPTMZ',
  brxzlb: '1',
  ybjylx: null,
  ybtsdy: null,
  jyfyfw: null,
  pzbz: '0',
  mzzybz: '0',
  bzs: null,
  sqjmbz: null,
  zhxz: null,
  zt: '1',
  syybbf: null,
  brxxpz: null,
  fpdymb: null,
  fpdyghmb: null,
  creatorCode: '000000',
  createTime: '2021-09-29T12:53:18.683',
  lastModifyTime: '2024-03-29T15:31:02.627',
  lastModifierCode: '000000',
  px: null,
  bz: null,
  parentId: null,
  insutype: '310',
};

describe('vòng 25 S5 — PatientNatureSchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn', () => {
    expect(PatientNatureSchema.parse(natureReal)).toEqual(natureReal);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(baseApiTypedRows(PatientNatureSchema).parse([])).toEqual([]);
  });

  it('null thật giữ nguyên: mã/tên/py/cờ/bzs/px/parentId/insutype/audit', () => {
    const row = {
      ...natureReal,
      brxz: null,
      brxzmc: null,
      py: null,
      brxzlb: null,
      pzbz: null,
      mzzybz: null,
      creatorCode: null,
      lastModifyTime: null,
      lastModifierCode: null,
      insutype: null,
    };
    expect(PatientNatureSchema.parse(row)).toEqual(row);
  });

  it('bzs/px/parentId số nguyên giữ nguyên kiểu số, không ép thành chuỗi; 0 giữ nguyên', () => {
    const parsed = PatientNatureSchema.parse({ ...natureReal, bzs: 0, px: 3, parentId: 360 });
    expect(parsed.bzs).toBe(0);
    expect(parsed.px).toBe(3);
    expect(parsed.parentId).toBe(360);
  });

  it('brxzbh 0 và biên int32 qua; zt "1 " (khoảng trắng cuối SQL) là thật; tên Infinity giữ nguyên văn', () => {
    expect(PatientNatureSchema.parse({ ...natureReal, brxzbh: 0 }).brxzbh).toBe(0);
    expect(PatientNatureSchema.parse({ ...natureReal, brxzbh: 2147483647 }).brxzbh).toBe(2147483647);
    expect(PatientNatureSchema.parse({ ...natureReal, brxzbh: -2147483648 }).brxzbh).toBe(-2147483648);
    expect(PatientNatureSchema.parse({ ...natureReal, zt: '1 ' }).zt).toBe('1 ');
    expect(PatientNatureSchema.parse({ ...natureReal, brxzmc: 'Infinity' }).brxzmc).toBe('Infinity');
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = PatientNatureSchema.parse({ ...natureReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 25 S5 — payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(PatientNatureSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(natureReal)) {
      const row: Record<string, unknown> = { ...natureReal };
      delete row[key];
      expect(PatientNatureSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('brxzbh sai kiểu/lẻ/ngoài int32/Infinity/NaN bị chặn, không thành null lặng', () => {
    for (const bad of ['386', 1.5, 2147483648, -2147483649, Infinity, NaN, true, null, {}, []]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, brxzbh: bad }).success).toBe(false);
    }
  });

  it('bzs/px/parentId sai kiểu (chuỗi/bool/lẻ/Infinity/object) bị chặn, không ép kiểu lặng', () => {
    for (const bad of ['0', '3', 1.5, Infinity, NaN, true, false, {}, []]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, bzs: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, px: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, parentId: bad }).success).toBe(false);
    }
  });

  it('zt lệch lọc gốc zt="1" bị chặn (null/0/số/bool/trắng), không hiện tính chất đã tắt', () => {
    for (const bad of [null, '0', '', ' ', '01', 1, true, {}, []]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, zt: bad }).success).toBe(false);
    }
  });

  it('organizeId null/trắng/sai kiểu bị chặn (service lọc theo org không trắng)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, organizeId: bad }).success).toBe(false);
    }
  });

  it('chuỗi sai kiểu (số/bool/object/mảng) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, brxz: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, brxzmc: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, py: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, brxzlb: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, pzbz: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, mzzybz: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, insutype: bad }).success).toBe(false);
    }
  });

  it('createTime null/trắng/sai kiểu bị chặn (DateTime non-nullable gốc)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, createTime: bad }).success).toBe(false);
    }
  });

  it('mã danh tính Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(PatientNatureSchema.safeParse({ ...natureReal, brxz: bad }).success).toBe(false);
      expect(PatientNatureSchema.safeParse({ ...natureReal, insutype: bad }).success).toBe(false);
    }
  });

  it('một dòng rác trong mảng làm cả danh sách fail, không lọc lặng dòng hỏng', () => {
    expect(baseApiTypedRows(PatientNatureSchema).safeParse([natureReal, {}]).success).toBe(false);
    expect(baseApiTypedRows(PatientNatureSchema).safeParse([natureReal, null]).success).toBe(false);
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách tính chất bệnh nhân',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách tính chất bệnh nhân');
    expect(body.kind).toBe('UPSTREAM');
  });
});
