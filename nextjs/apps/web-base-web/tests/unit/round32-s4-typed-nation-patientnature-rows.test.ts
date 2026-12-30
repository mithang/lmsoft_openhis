import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  NationRowsSchema,
  NationSchema,
  NationalityRowsSchema,
  NationalitySchema,
  PatientNatureRowsSchema,
  PatientNatureSchema,
  catalogError,
} from '@/lib/catalog';

/**
 * Vòng 32 S4 — typed guards tầng mảng cho họ dân tộc/quốc tịch và
 * tính chất bệnh nhân (catalog.ts NationSchema/NationalitySchema/
 * PatientNatureSchema, route GET /api/danh-muc/dan-toc, /quoc-tich,
 * /tinh-chat-benh-nhan), các họ catalog còn lỏng ở tầng mảng sau
 * khi field-level đã siết vòng 21/25 S5 và các họ khác đã chốt
 * tầng mảng vòng 26–31 (residual vòng 30/31 S4 nêu tên).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - SystemController.cs GetsysNationList/GetsysNationalityList
 *   SUCCESS vô điều kiện List<SysNationVEntity/
 *   SysNationalityVEntity> (view V_S_xt_mz/V_S_xt_gj).
 * - SysNationDmnService.GetmzList chỉ select mzCode, mzmc, py
 *   (zt = '1'), KHÔNG select mzId — mzId luôn 0 ở mọi dòng thật
 *   (71 dòng probe dot-55) dù bảng gốc xt_mz mzId là
 *   [SugarColumn(IsPrimaryKey = true, IsIdentity = true)].
 *   Không chốt trùng mzId được (trùng 0 là thật), mzCode không
 *   chứng minh duy nhất (không unique constraint trong entity,
 *   SQL gốc không DISTINCT) nên họ dân tộc chỉ chốt mảng thưa.
 * - SysNationalityDmnService.GetgjList select gjId, gjCode, py,
 *   gjmc (zt = '1') — gjId có mặt thật; bảng gốc xt_gj gjId là
 *   [SugarColumn(IsPrimaryKey = true, IsIdentity = true)] nên
 *   trùng gjId trong một payload là lệch spec. Trùng gjCode khác
 *   gjId không chặn (gjCode không chứng minh duy nhất).
 * - OrgServiceController.cs GetsysPatientNatureList chặn
 *   OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysPatientNatureEntity>; SysPatBasicInfoAppDmnService
 *   .GetBRXZListAsync lọc zt == "1" && OrganizeId == orgId.
 *   Entity xt_brxz: brxzbh [Key]
 *   [DatabaseGenerated(DatabaseGeneratedOption.None)] nên trùng
 *   brxzbh trong một payload là lệch spec. Trùng brxz khác
 *   brxzbh không chặn (brxz không chứng minh duy nhất).
 * - Mảng thưa có lỗ là payload lệch spec (mẫu vòng 26–31): từng
 *   bị bỏ lặng thành danh sách thiếu dòng.
 *
 * Trước sửa ba route chỉ truyền schema dòng cho fetchCatalog
 * (baseApiTypedRows = z.array trần): trùng gjId/brxzbh qua thành
 * tổng giả 200, mảng thưa qua thành thiếu dòng lặng. Nay
 * NationRowsSchema/NationalityRowsSchema/PatientNatureRowsSchema
 * fail-closed: ApiClient ném BAD_SCHEMA -> route catalogError
 * 502 tiếng Việt có dấu; [] rỗng thật, mzId/gjId/brxzbh 0/biên
 * int32, null cột nullable/audit và passthrough field lạ giữ
 * nguyên.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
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

describe('vòng 32 S4 — NationRowsSchema giữ dữ liệu thật, chốt mảng thưa', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(NationRowsSchema.parse([nationReal])).toEqual([nationReal]);
    expect(NationRowsSchema.parse([])).toEqual([]);
  });

  it('trùng mzId 0 không chặn (service không select mzId, mọi dòng thật đều 0)', () => {
    const rows = NationRowsSchema.parse([
      nationReal,
      { ...nationReal, mzCode: '000000012', mzmc: 'Kinh' },
      { ...nationReal, mzCode: null, mzmc: null, py: null },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.mzId === 0)).toBe(true);
  });

  it('trùng mzCode không chặn (không chứng minh duy nhất, SQL gốc không DISTINCT)', () => {
    expect(NationRowsSchema.parse([nationReal, nationReal])).toHaveLength(2);
  });

  it('mzId biên int32 / null cột nullable / field lạ passthrough giữ nguyên', () => {
    const parsed = NationRowsSchema.parse([
      { ...nationReal, mzId: 2147483647, cotLa: 'x' },
      { ...nationReal, mzId: -2147483648 },
    ]);
    expect(parsed[0]?.mzId).toBe(2147483647);
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.mzId).toBe(-2147483648);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu dân tộc', () => {
    const sparse: unknown[] = [nationReal];
    sparse.length = 2;
    expect(NationRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = nationReal;
    expect(NationRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / mzId NaN-Infinity-ngoài int32 / payload không phải mảng vẫn bị chặn', () => {
    expect(NationRowsSchema.safeParse([nationReal, null]).success).toBe(false);
    expect(NationRowsSchema.safeParse([{}]).success).toBe(false);
    expect(NationRowsSchema.safeParse([{ ...nationReal, mzId: Number.NaN }]).success).toBe(false);
    expect(
      NationRowsSchema.safeParse([{ ...nationReal, mzId: Number.POSITIVE_INFINITY }]).success,
    ).toBe(false);
    expect(NationRowsSchema.safeParse([{ ...nationReal, mzId: 2147483648 }]).success).toBe(false);
    expect(NationRowsSchema.safeParse(null).success).toBe(false);
    expect(NationRowsSchema.safeParse({}).success).toBe(false);
    expect(NationSchema.safeParse(nationReal).success).toBe(true);
  });
});

describe('vòng 32 S4 — NationalityRowsSchema giữ dữ liệu thật, chốt trùng gjId/thưa', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(NationalityRowsSchema.parse([nationalityReal])).toEqual([nationalityReal]);
    expect(NationalityRowsSchema.parse([])).toEqual([]);
  });

  it('trùng gjCode khác gjId không chặn (gjCode không chứng minh duy nhất)', () => {
    const rows = NationalityRowsSchema.parse([nationalityReal, { ...nationalityReal, gjId: 2 }]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.gjCode).toBe(rows[1]?.gjCode);
  });

  it('gjId 0 đơn lẻ / biên int32 / null cột nullable / field lạ passthrough giữ nguyên', () => {
    const parsed = NationalityRowsSchema.parse([
      { ...nationalityReal, gjId: 0, gjCode: null, gjmc: null, py: null, cotLa: 'x' },
      { ...nationalityReal, gjId: 2147483647 },
      { ...nationalityReal, gjId: -2147483648 },
    ]);
    expect(parsed[0]?.gjId).toBe(0);
    expect(parsed[0]?.gjCode).toBeNull();
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.gjId).toBe(2147483647);
    expect(parsed[2]?.gjId).toBe(-2147483648);
  });

  it('trùng gjId (PK identity xt_gj, service có select) bị chặn, kể cả trùng 0/dòng ba', () => {
    expect(NationalityRowsSchema.safeParse([nationalityReal, nationalityReal]).success).toBe(false);
    expect(
      NationalityRowsSchema.safeParse([
        { ...nationalityReal, gjId: 0 },
        { ...nationalityReal, gjId: 0, gjCode: 'vn' },
      ]).success,
    ).toBe(false);
    expect(
      NationalityRowsSchema.safeParse([
        nationalityReal,
        { ...nationalityReal, gjId: 2 },
        { ...nationalityReal, gjId: 2, gjCode: 'vn' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu quốc tịch', () => {
    const sparse: unknown[] = [nationalityReal];
    sparse.length = 2;
    expect(NationalityRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = nationalityReal;
    expect(NationalityRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / gjId NaN-Infinity-ngoài int32 / payload không phải mảng vẫn bị chặn', () => {
    expect(NationalityRowsSchema.safeParse([nationalityReal, null]).success).toBe(false);
    expect(NationalityRowsSchema.safeParse([{}]).success).toBe(false);
    expect(
      NationalityRowsSchema.safeParse([{ ...nationalityReal, gjId: Number.NaN }]).success,
    ).toBe(false);
    expect(
      NationalityRowsSchema.safeParse([{ ...nationalityReal, gjId: Number.POSITIVE_INFINITY }])
        .success,
    ).toBe(false);
    expect(NationalityRowsSchema.safeParse([{ ...nationalityReal, gjId: 2147483648 }]).success).toBe(
      false,
    );
    expect(NationalityRowsSchema.safeParse(null).success).toBe(false);
    expect(NationalityRowsSchema.safeParse({}).success).toBe(false);
    expect(NationalitySchema.safeParse(nationalityReal).success).toBe(true);
  });
});

describe('vòng 32 S4 — PatientNatureRowsSchema giữ dữ liệu thật, chốt trùng brxzbh/thưa', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(PatientNatureRowsSchema.parse([natureReal])).toEqual([natureReal]);
    expect(PatientNatureRowsSchema.parse([])).toEqual([]);
  });

  it('trùng brxz khác brxzbh không chặn (brxz không chứng minh duy nhất)', () => {
    const rows = PatientNatureRowsSchema.parse([natureReal, { ...natureReal, brxzbh: 387 }]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.brxz).toBe(rows[1]?.brxz);
  });

  it('brxzbh 0 đơn lẻ / biên int32 / null cột nullable / field lạ passthrough giữ nguyên', () => {
    const parsed = PatientNatureRowsSchema.parse([
      { ...natureReal, brxzbh: 0, brxz: null, brxzmc: null, insutype: null, cotLa: 'x' },
      { ...natureReal, brxzbh: 2147483647 },
      { ...natureReal, brxzbh: -2147483648 },
    ]);
    expect(parsed[0]?.brxzbh).toBe(0);
    expect(parsed[0]?.brxz).toBeNull();
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.brxzbh).toBe(2147483647);
    expect(parsed[2]?.brxzbh).toBe(-2147483648);
  });

  it('trùng brxzbh ([Key] xt_brxz) bị chặn, kể cả trùng 0 và trùng ở dòng thứ ba', () => {
    expect(PatientNatureRowsSchema.safeParse([natureReal, natureReal]).success).toBe(false);
    expect(
      PatientNatureRowsSchema.safeParse([
        { ...natureReal, brxzbh: 0 },
        { ...natureReal, brxzbh: 0, brxz: '99' },
      ]).success,
    ).toBe(false);
    expect(
      PatientNatureRowsSchema.safeParse([
        natureReal,
        { ...natureReal, brxzbh: 387 },
        { ...natureReal, brxzbh: 387, brxz: '99' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu tính chất bệnh nhân', () => {
    const sparse: unknown[] = [natureReal];
    sparse.length = 2;
    expect(PatientNatureRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = natureReal;
    expect(PatientNatureRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / brxzbh NaN-Infinity-ngoài int32 / payload không phải mảng vẫn bị chặn', () => {
    expect(PatientNatureRowsSchema.safeParse([natureReal, null]).success).toBe(false);
    expect(PatientNatureRowsSchema.safeParse([{}]).success).toBe(false);
    expect(
      PatientNatureRowsSchema.safeParse([{ ...natureReal, brxzbh: Number.NaN }]).success,
    ).toBe(false);
    expect(
      PatientNatureRowsSchema.safeParse([{ ...natureReal, brxzbh: Number.POSITIVE_INFINITY }])
        .success,
    ).toBe(false);
    expect(PatientNatureRowsSchema.safeParse([{ ...natureReal, brxzbh: 2147483648 }]).success).toBe(
      false,
    );
    expect(PatientNatureRowsSchema.safeParse(null).success).toBe(false);
    expect(PatientNatureRowsSchema.safeParse({}).success).toBe(false);
    expect(PatientNatureSchema.safeParse(natureReal).success).toBe(true);
  });
});

describe('vòng 32 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route dan-toc nối NationRowsSchema (chốt thưa ở đường thật)', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/danh-muc/dan-toc/route.ts'), 'utf8');
    expect(route).toContain('NationRowsSchema');
    expect(route).toContain('GetsysNationList');
  });

  it('route quoc-tich nối NationalityRowsSchema (chốt trùng gjId/thưa ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/quoc-tich/route.ts'),
      'utf8',
    );
    expect(route).toContain('NationalityRowsSchema');
    expect(route).toContain('GetsysNationalityList');
  });

  it('route tinh-chat-benh-nhan nối PatientNatureRowsSchema (chốt trùng brxzbh/thưa)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/tinh-chat-benh-nhan/route.ts'),
      'utf8',
    );
    expect(route).toContain('PatientNatureRowsSchema');
    expect(route).toContain('GetsysPatientNatureList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không tổng giả', async () => {
    for (const label of [
      'danh sách dân tộc',
      'danh sách quốc tịch',
      'danh sách tính chất bệnh nhân',
    ]) {
      const res = catalogError(
        new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
        label,
      );
      expect(res.status).toBe(502);
      const body = (await res.json()) as { ok: boolean; error: string; kind: string };
      expect(body.ok).toBe(false);
      expect(body.error).toBe(`Không tải được ${label}`);
      expect(body.kind).toBe('UPSTREAM');
    }
  });
});
