import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DepartmentSchema, requireAdminOpsRows } from '@/lib/admin-ops';
import { baseApiTypedRows } from '@/lib/baseapi';

// dot-2332 (partial-fix284, verify324): dong residual admin-ops
// DepartmentSchema web-sett (dot-2301) chua khai creatorCode/
// createTime (residual ghi o verify322/323; duong svc cung portal
// da dong dot-2330). Spec .NET doi chieu truc tiep: caller that
// getDepartList admin-ops.ts -> POST /api/organize/GetsysDepartList
// (route /api/danh-muc/khoa), OrgServiceController.cs:74-83
// OrganizeId trang -> FAIL, con lai SUCCESS vo dieu kien
// Data=List<SysDepartmentEntity> day du 20 field (khong subset/VO)
// -> SysDepartmentDmnService.GetList (cs:22-25) FindAllWithAttr
// khong loc zt/OrganizeId. Entity Center SysDepartmentEntity.cs:
// CreatorCode String non-nullable (cs:61), CreateTime DateTime
// non-nullable (cs:66); LastModifyTime DateTime? (cs:71),
// LastModifierCode String (cs:76), px Int32? (cs:81), iscz
// String (cs:101), ybksbm2 String (cs:106). Probe Sys_Department
// 18 dong (ke thua dot-2315..2331): creatorCode/createTime cot
// NOT NULL null/trang 0/18; lastModifyTime/lastModifierCode null
// 7/18, px/iscz/ybksbm2 null 18/18 (cot YES nullable). Truoc sua
// schema chi khai 13/20 field, .strip() nuot 7 field con lai
// khong validate — dong thieu/trang/sai kieu creatorCode/
// createTime van qua thanh danh muc khoa gia o BFF danh-muc/khoa.
// Nay creatorCode/createTime reqStr, lastModifyTime/
// lastModifierCode/iscz/ybksbm2 strictNullableStr, px
// nullableInt; [] rong that, zt='0', nullable null/thieu/trang
// giu nguyen, strip field la giu nguyen.
describe('dot-2332 web-sett admin-ops Department creatorCode/createTime (partial-fix284)', () => {
  const good = {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    code: 'KS04', name: 'Khoa Phu san',
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    parentId: null, py: 'FK', mzzybz: 0, yjbz: true,
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    lastModifyTime: null, lastModifierCode: null, px: null,
    zt: '1', zxks: '1', ybksbm: 'A05.01', iscz: null,
    ybksbm2: null, zlks: '1',
  };

  it('dong dung spec du 20 field giu nguyen; zt=0, [] rong that, strip field la', () => {
    expect(DepartmentSchema.parse(good)).toEqual(good);
    expect(Object.keys(DepartmentSchema.parse(good))).toHaveLength(20);
    expect(DepartmentSchema.parse({ ...good, zt: '0' }).zt).toBe('0');
    expect(baseApiTypedRows(DepartmentSchema).parse([])).toEqual([]);
    expect(requireAdminOpsRows([], 'khoa/phòng')).toEqual([]);
    const stripped = DepartmentSchema.parse({ ...good, secret: 'x' }) as Record<string, unknown>;
    expect(stripped['secret']).toBeUndefined();
    // Field cot nullable thieu han van hop le (null/thieu/trang giu).
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(DepartmentSchema.safeParse(noNullable).success).toBe(true);
    expect(DepartmentSchema.parse({ ...good, px: 3 }).px).toBe(3);
    expect(DepartmentSchema.parse({ ...good, lastModifierCode: '  ' }).lastModifierCode).toBe('  ');
    expect(DepartmentSchema.parse({ ...good, lastModifyTime: '2024-08-19T09:00:00' }).lastModifyTime)
      .toBe('2024-08-19T09:00:00');
  });

  it('dong {}/thieu/null/trang creatorCode/createTime -> fail-closed', () => {
    expect(DepartmentSchema.safeParse({}).success).toBe(false);
    expect(baseApiTypedRows(DepartmentSchema).safeParse([good, {}]).success).toBe(false);
    for (const f of ['creatorCode', 'createTime'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(DepartmentSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      for (const bad of [null, undefined, '', '   ']) {
        expect(
          DepartmentSchema.safeParse({ ...good, [f]: bad }).success,
          `${f}=${String(bad)}`,
        ).toBe(false);
      }
    }
    for (const bad of [null, undefined, {}, 'x', 5, [null], ['x'], [5]]) {
      expect(baseApiTypedRows(DepartmentSchema).safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('sai kieu creatorCode/createTime + field nullable moi khai -> fail-closed', () => {
    const bad: Record<string, unknown[]> = {
      creatorCode: [0, true, {}, []],
      createTime: [20240328, true, {}, []],
      // Nullable that van strict-typed: sai kieu fail, khong nuot null.
      lastModifyTime: [20240819, true, {}, []],
      lastModifierCode: [5, false, {}, []],
      iscz: [1, true, {}, []],
      ybksbm2: [5, false, NaN, {}, []],
      px: ['3', 1.5, false, NaN, Infinity, 2147483648, {}, []],
    };
    for (const [f, values] of Object.entries(bad)) {
      for (const v of values) {
        expect(
          DepartmentSchema.safeParse({ ...good, [f]: v }).success,
          `${f}=${String(v)}`,
        ).toBe(false);
      }
    }
  });

  it('source-lock: creatorCode/createTime reqStr + nullable moi trong admin-ops', () => {
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    expect(admin).toContain('creatorCode: reqStr,');
    expect(admin).toContain('createTime: reqStr,');
    expect(admin).toContain('lastModifyTime: strictNullableStr,');
    expect(admin).toContain('lastModifierCode: strictNullableStr,');
    expect(admin).toContain('iscz: strictNullableStr,');
    expect(admin).toContain('ybksbm2: strictNullableStr,');
    expect(admin).toContain('px: nullableInt,');
    expect(admin).toContain("'/api/organize/GetsysDepartList'");
    expect(admin).toContain('baseApiTypedRows(DepartmentSchema)');
  });
});
