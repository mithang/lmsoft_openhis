import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema, requireAdminOpsRows,
} from '@/lib/admin-ops';
import { baseApiTypedRows } from '@/lib/baseapi';

// dot-2301 (partial-fix253, residual verify293): spec .NET truc tiep
// OrgServiceController GetsysDepartList/GetsysPatiAreaList/
// GetsysWardDeptRelation + service + entity (chi tiet/probe
// read-only 2026-12-21 o admin-ops.ts): Dept reachable toan bo
// Sys_Department (FindAllWithAttr, khong loc zt/org), 18 dong
// NOT NULL null/trang=0; PatiArea zt='1' tren V_S_xt_bq/xt_bq,
// 3 dong cot NOT NULL het; WardRel SQL LEFT JOIN, bq/bqmc NOT
// NULL 0/4, ks/ksmc null that khi khu chua gan khoa, kspy/bqpy
// khong select. Dong {}/all-null tung qua schema thanh danh muc
// thieu ma/ten/org gia o BFF danh-muc/* (200) — nay fail-closed
// 502 tuong minh; [] rong that + nullable that giu nguyen.
const goodDept = {
  id: 'D1', code: 'KS01', name: 'Khoa Noi', organizeId: 'ORG1',
  topOrganizeId: 'ORG1', parentId: null, py: 'NK', zt: '1',
  ybksbm: null, zxks: '1', zlks: '1', mzzybz: 0, yjbz: false,
  // dot-2332: du 20/20 field entity (creatorCode/createTime NOT NULL).
  creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  lastModifyTime: null, lastModifierCode: null, px: null,
  iscz: null, ybksbm2: null,
};
const goodArea = {
  bqId: 1, bqCode: 'BQ1', bqmc: 'Khu 1', organizeId: 'ORG1', py: 'K1', zt: '1',
};
const goodRel = {
  ks: 'KS01', ksmc: 'Khoa Noi', kspy: null, bq: 'BQ1', bqmc: 'Khu 1', bqpy: null,
};

describe('dot-2301 web-sett Department/PatiArea/WardDeptRelation field-level (partial-fix253)', () => {
  it('dong that giu nguyen, [] rong that giu, strip field la', () => {
    expect(DepartmentSchema.parse(goodDept)).toEqual(goodDept);
    expect(PatiAreaSchema.parse(goodArea)).toEqual(goodArea);
    expect(WardDeptRelationSchema.parse(goodRel)).toEqual(goodRel);
    for (const schema of [DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema]) {
      expect(baseApiTypedRows(schema as Parameters<typeof baseApiTypedRows>[0]).parse([])).toEqual([]);
    }
    expect(requireAdminOpsRows([], 'khoa/phòng')).toEqual([]);
    const stripped = DepartmentSchema.parse({ ...goodDept, secret: 'x' }) as Record<string, unknown>;
    expect(stripped['secret']).toBeUndefined();
    // zt='0' khoa ngung dung van reachable (khong loc zt) — qua.
    expect(DepartmentSchema.parse({ ...goodDept, zt: '0' }).zt).toBe('0');
    expect(DepartmentSchema.parse({ ...goodDept, mzzybz: 2, yjbz: true }).mzzybz).toBe(2);
  });

  it('Department: {}/all-null/thieu/null/trang/sai kieu field bat buoc fail', () => {
    expect(DepartmentSchema.safeParse({}).success).toBe(false);
    const allNull = Object.fromEntries(Object.keys(goodDept).map((k) => [k, null]));
    expect(DepartmentSchema.safeParse(allNull).success).toBe(false);
    for (const field of ['id', 'code', 'name', 'organizeId', 'topOrganizeId', 'zt', 'mzzybz', 'yjbz']) {
      const missing = { ...goodDept } as Record<string, unknown>;
      delete missing[field];
      expect(DepartmentSchema.safeParse(missing).success, `thieu ${field}`).toBe(false);
      expect(DepartmentSchema.safeParse({ ...goodDept, [field]: null }).success, `null ${field}`).toBe(false);
    }
    for (const bad of [
      { id: '   ' }, { code: '' }, { name: 12 }, { organizeId: true },
      { zt: 1 }, { zt: true }, { mzzybz: '0' }, { mzzybz: 0.5 },
      { mzzybz: NaN }, { mzzybz: Infinity }, { yjbz: 0 }, { yjbz: 'false' },
      { parentId: 5 }, { py: {} }, { ybksbm: [] }, { zxks: true }, { zlks: 1 },
    ]) {
      expect(DepartmentSchema.safeParse({ ...goodDept, ...bad }).success, JSON.stringify(bad)).toBe(false);
    }
    // Cot nullable that: null/thieu/trang giu nguyen.
    const nullable = DepartmentSchema.parse({
      ...goodDept, parentId: null, py: null, ybksbm: '  ', zxks: undefined, zlks: null,
    });
    expect(nullable.parentId).toBeNull();
    expect(nullable.ybksbm).toBe('  ');
    expect(nullable.zxks).toBeUndefined();
  });

  it('PatiArea: {}/all-null/thieu/null/trang/sai kieu fail (cot NOT NULL het)', () => {
    expect(PatiAreaSchema.safeParse({}).success).toBe(false);
    const allNull = Object.fromEntries(Object.keys(goodArea).map((k) => [k, null]));
    expect(PatiAreaSchema.safeParse(allNull).success).toBe(false);
    for (const field of Object.keys(goodArea)) {
      const missing = { ...goodArea } as Record<string, unknown>;
      delete missing[field];
      expect(PatiAreaSchema.safeParse(missing).success, `thieu ${field}`).toBe(false);
      expect(PatiAreaSchema.safeParse({ ...goodArea, [field]: null }).success, `null ${field}`).toBe(false);
    }
    for (const bad of [
      { bqId: '1' }, { bqId: 1.5 }, { bqId: Infinity }, { bqCode: '  ' },
      { bqmc: '' }, { organizeId: 7 }, { py: null }, { py: ' ' }, { zt: 1 },
    ]) {
      expect(PatiAreaSchema.safeParse({ ...goodArea, ...bad }).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('WardDeptRelation: bq/bqmc bat buoc, ks/ksmc/kspy/bqpy nullable that', () => {
    expect(WardDeptRelationSchema.safeParse({}).success).toBe(false);
    const allNull = Object.fromEntries(Object.keys(goodRel).map((k) => [k, null]));
    expect(WardDeptRelationSchema.safeParse(allNull).success).toBe(false);
    for (const bad of [
      { bq: null }, { bq: '  ' }, { bq: 12 }, { bqmc: null }, { bqmc: '' },
      { ks: 5 }, { ksmc: {} }, { kspy: [] }, { bqpy: true },
    ]) {
      expect(WardDeptRelationSchema.safeParse({ ...goodRel, ...bad }).success, JSON.stringify(bad)).toBe(false);
    }
    const missingBq = { ...goodRel } as Record<string, unknown>;
    delete missingBq['bq'];
    expect(WardDeptRelationSchema.safeParse(missingBq).success).toBe(false);
    // Khu chua gan khoa (LEFT JOIN) + kspy/bqpy khong select: qua.
    const unassigned = WardDeptRelationSchema.parse({ bq: 'BQ9', bqmc: 'Khu 9', ks: null, ksmc: null });
    expect(unassigned.ks).toBeNull();
    expect(unassigned.kspy).toBeUndefined();
    expect(unassigned.bqpy).toBeUndefined();
  });

  it('source-lock: guard cu loai, req/strict co mat, strip giu, svc khong cham', () => {
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    expect(admin).not.toContain('const optStr');
    expect(admin).not.toContain('const optNum');
    expect(admin).not.toContain('const looseStr');
    expect(admin).not.toContain('const looseCode');
    expect(admin).toContain('const reqStr');
    expect(admin).toContain('const reqInt');
    expect(admin).toContain('const strictNullableStr');
    expect(admin).toContain('.strip()');
    expect(admin).toContain('requireAdminOpsRows(rows,');
  });
});
