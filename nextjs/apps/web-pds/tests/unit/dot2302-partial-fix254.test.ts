import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MedicineSchema, PharmacyDeptSchema, StockRowSchema, typedRows,
} from '@/lib/pds-api';

// dot-2302 (partial-fix254, verify294): field-level
// MedicineSchema/PharmacyDeptSchema web-pds. Spec .NET:
// GetMedicineList/GetMedicinePage (BaseDataController.cs:52-65/
// 73-88) -> SysMedicineVVO, service SysMedicineService.cs:20-41/
// 48-69 lọc OrganizeId=org && zt="1" trên V_C_xt_yp (xt_yp
// INNER JOIN xt_ypsx, không LEFT JOIN). [Required] Nullable:
// False: ypId int, ypCode, ypmc, py, bzs, bzdw, zxdw, djdw,
// lsj, zfbl, zfxz, dlCode, ycmc, zt, ybbz; Nullable:True: jl,
// jldw, pfj, jx, yfCode, ypgg, ybdm. Probe read-only reachable
// zt='1' (300 dòng/1 org): NOT NULL + null/trắng=0/300 mọi
// field bắt buộc trừ ycmc trắng thật 6/300; yfCode null 86 +
// trắng 214, ybdm null 14; cột nullable còn lại 0 nhưng YES.
// PharmacyDept: SysPharmacyDepartmentVEntity (V_S_xt_yfbm =
// xt_yfbm, không JOIN), service
// SysPharmacyDepartmentDmnService.cs:27-44 lọc yfbm.zt='1' +
// OrganizeId; probe superset zt='1' 4 dòng: mọi cột NOT NULL,
// null/trắng=0/4 -> cả 8 field req. Trước đây dòng {}/all-null
// qua schema -> 200 dòng thiếu mã/tên/giá giả; nay fail-closed
// (route 502), [] rỗng thật + null/trắng thật giữ nguyên.
const MED = {
  ypId: 822, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
  ypgg: '100mg*30vien', zxdw: 'vien', ycmc: 'Nha san xuat',
  lsj: 6.968, djdw: 'hop', pfj: 5.36, jx: '3', yfCode: null,
  jl: 30, jldw: 'mg', bzs: 30, bzdw: 'hop', ybdm: null,
  zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
};
const DEPT = {
  yfbmId: 9, yfbmmc: 'Nha thuoc Tay y', yfbmCode: '00000019',
  OrganizeId: 'org-1', mzzybz: '3', yjbmjb: 2, ksCode: '01', zt: '1',
};
const MED_REQ = [
  'ypId', 'ypCode', 'ypmc', 'py', 'zxdw', 'lsj', 'djdw', 'bzs',
  'bzdw', 'zt', 'ybbz', 'dlCode', 'zfxz', 'zfbl',
] as const;
const MED_REQ_STR = [
  'ypCode', 'ypmc', 'py', 'zxdw', 'djdw', 'bzdw', 'zt', 'ybbz',
  'dlCode', 'zfxz',
] as const;

describe('dot-2302 web-pds Medicine/PharmacyDept field-level (partial-fix254)', () => {
  it('dòng thật + [] rỗng thật + strip/passthrough giữ nguyên', () => {
    expect(typedRows(MedicineSchema).parse([])).toEqual([]);
    expect(typedRows(PharmacyDeptSchema).parse([])).toEqual([]);
    expect(MedicineSchema.parse({ ...MED, extraField: 'x' }))
      .toMatchObject({ ...MED, extraField: 'x' });
    expect(PharmacyDeptSchema.parse(DEPT)).toMatchObject(DEPT);
    // 0 thật ở decimal bắt buộc (zfbl min 0 probe) giữ nguyên.
    expect(MedicineSchema.parse({ ...MED, lsj: 0, bzs: 0 }).zfbl).toBe(0);
  });

  it('Medicine: {}/all-null/thiếu/null/trắng/sai kiểu field bắt buộc fail-closed', () => {
    expect(MedicineSchema.safeParse({}).success).toBe(false);
    expect(MedicineSchema.safeParse(
      Object.fromEntries(Object.keys(MED).map((k) => [k, null])),
    ).success).toBe(false);
    for (const f of MED_REQ) {
      const missing = { ...MED } as Record<string, unknown>;
      delete missing[f];
      expect(MedicineSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: null }).success, `null ${f}`).toBe(false);
    }
    for (const f of MED_REQ_STR) {
      expect(MedicineSchema.safeParse({ ...MED, [f]: '' }).success, `trang ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: '  ' }).success, `space ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: 42 }).success, `so ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: true }).success, `bool ${f}`).toBe(false);
    }
    for (const bad of [1.5, '822', true, NaN, Infinity, [822], { v: 822 }]) {
      expect(MedicineSchema.safeParse({ ...MED, ypId: bad }).success, `ypId ${String(bad)}`).toBe(false);
    }
    for (const f of ['lsj', 'bzs', 'zfbl'] as const) {
      for (const bad of ['1', true, NaN, Infinity, [1], { v: 1 }]) {
        expect(MedicineSchema.safeParse({ ...MED, [f]: bad }).success, `${f} ${String(bad)}`).toBe(false);
      }
    }
  });

  it('Medicine: null/trắng thật field nullable giữ, sai kiểu fail-closed', () => {
    // ycmc trắng thật 6/300, yfCode null/trắng thật, ybdm null thật.
    expect(MedicineSchema.parse({ ...MED, ycmc: '' }).ycmc).toBe('');
    expect(MedicineSchema.parse({ ...MED, yfCode: '' }).yfCode).toBe('');
    const nulled = MedicineSchema.parse({
      ...MED, ypgg: null, ycmc: null, pfj: null, jx: null,
      jl: null, jldw: null, ybdm: null,
    });
    expect(nulled.ycmc).toBeNull();
    expect(nulled.pfj).toBeNull();
    const missing = { ...MED } as Record<string, unknown>;
    for (const f of ['ypgg', 'ycmc', 'pfj', 'jx', 'yfCode', 'jl', 'jldw', 'ybdm']) {
      delete missing[f];
    }
    expect(MedicineSchema.safeParse(missing).success).toBe(true);
    for (const f of ['ypgg', 'ycmc', 'jx', 'yfCode', 'jldw', 'ybdm'] as const) {
      expect(MedicineSchema.safeParse({ ...MED, [f]: 42 }).success, `so ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: true }).success, `bool ${f}`).toBe(false);
    }
    for (const f of ['pfj', 'jl'] as const) {
      expect(MedicineSchema.safeParse({ ...MED, [f]: '1' }).success, `chuoi ${f}`).toBe(false);
      expect(MedicineSchema.safeParse({ ...MED, [f]: Infinity }).success, `inf ${f}`).toBe(false);
    }
  });

  it('PharmacyDept: {}/all-null/thiếu/null/trắng/sai kiểu mọi field fail-closed', () => {
    expect(PharmacyDeptSchema.safeParse({}).success).toBe(false);
    expect(PharmacyDeptSchema.safeParse(
      Object.fromEntries(Object.keys(DEPT).map((k) => [k, null])),
    ).success).toBe(false);
    for (const f of Object.keys(DEPT)) {
      const missing = { ...DEPT } as Record<string, unknown>;
      delete missing[f];
      expect(PharmacyDeptSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      expect(PharmacyDeptSchema.safeParse({ ...DEPT, [f]: null }).success, `null ${f}`).toBe(false);
    }
    for (const f of ['yfbmmc', 'yfbmCode', 'OrganizeId', 'mzzybz', 'ksCode', 'zt'] as const) {
      expect(PharmacyDeptSchema.safeParse({ ...DEPT, [f]: '' }).success, `trang ${f}`).toBe(false);
      expect(PharmacyDeptSchema.safeParse({ ...DEPT, [f]: 3 }).success, `so ${f}`).toBe(false);
    }
    for (const f of ['yfbmId', 'yjbmjb'] as const) {
      for (const bad of [1.5, '2', true, NaN, Infinity]) {
        expect(PharmacyDeptSchema.safeParse({ ...DEPT, [f]: bad }).success, `${f} ${String(bad)}`).toBe(false);
      }
    }
  });

  it('source-lock: guard req/strictNullable, StockRow siết dot-2319, guard Data giữ nguyên', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(src).toContain('ypId: reqInt,');
    expect(src).toContain('ycmc: strictNullableStr,');
    expect(src).toContain('yfbmId: reqInt,');
    expect(src).toContain('yjbmjb: reqInt,');
    // dot-2319: StockRow đã siết field-level (khóa đầy đủ ở
    // dot2319-partial-fix271) — dòng sai kiểu không còn qua.
    expect(StockRowSchema.safeParse({ ypCode: true, kscl: Infinity }).success)
      .toBe(false);
    expect(src).toContain('return requireMedicineRows(data);');
    expect(src).toContain('return requirePharmacyDeptRows(data);');
    expect(src).toContain('return data?.drugStockInfos ?? [];');
  });
});
