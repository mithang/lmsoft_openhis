import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartmentSchema } from '@/lib/catalog';

// dot-2326 (partial-fix278, verify318): đóng residual catalog
// DepartmentSchema web-mrms (dot-2299, route /api/danh-muc/khoa)
// chưa khai creatorCode/createTime — cùng họ catalog base-web
// dot-2315/cis dot-2316/emr dot-2317/base-hosp dot-2318 + svc
// SysDepartment web-mrms dot-2325 (20/20 field). Spec .NET đối
// chiếu trực tiếp: catalog-api getDepartList gọi
// POST /api/organize/GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện, Data=List<SysDepartmentEntity> đầy
// đủ 20 field) -> SysDepartmentDmnService.GetList (cs:22-25)
// FindAllWithAttr không lọc zt/OrganizeId. Entity Center
// SysDepartmentEntity.cs: CreatorCode String non-nullable
// (cs:61), CreateTime DateTime non-nullable (cs:66);
// LastModifyTime DateTime? (cs:71), LastModifierCode String
// (cs:76), px Int32? (cs:81), iscz String (cs:101), ybksbm2
// String (cs:106). Probe Sys_Department 18 dòng (kế thừa
// dot-2315..2325): creatorCode/createTime cột NOT NULL
// null/trắng 0/18; lastModifyTime/lastModifierCode null 7/18,
// px/iscz/ybksbm2 null 18/18 (cột YES nullable). Trước sửa
// schema mới khai 13/20 field, 7 field trên passthrough không
// validate — dòng thiếu/trắng creatorCode/createTime vẫn qua
// thành khoa giả 200 ở /api/danh-muc/khoa. Nay creatorCode/
// createTime reqStr, lastModifyTime/lastModifierCode/iscz/
// ybksbm2 strictNullableStr, px nullableInt; [] rỗng thật,
// zt='0', nullable null/thiếu/trắng giữ nguyên.
describe('dot-2326 web-mrms catalog Department creatorCode/createTime (partial-fix278)', () => {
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
  const rows = baseApiTypedRows(DepartmentSchema);

  it('dòng đúng spec đủ 20 field giữ nguyên; zt=0, [] rỗng thật, passthrough', () => {
    expect(DepartmentSchema.parse(good)).toMatchObject(good);
    expect(rows.parse([good])).toEqual([expect.objectContaining(good)]);
    expect(DepartmentSchema.parse({ ...good, zt: '0' }).zt).toBe('0');
    expect(rows.parse([])).toEqual([]);
    expect(DepartmentSchema.parse({ ...good, cotLa: 'x' }))
      .toEqual(expect.objectContaining({ cotLa: 'x' }));
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(DepartmentSchema.safeParse(noNullable).success).toBe(true);
    expect(DepartmentSchema.parse(good)).toEqual(expect.objectContaining({
      lastModifyTime: null, lastModifierCode: null, px: null,
      iscz: null, ybksbm2: null,
    }));
    expect(DepartmentSchema.parse({ ...good, px: 3 }).px).toBe(3);
    expect(DepartmentSchema.parse({ ...good, lastModifierCode: '  ' })
      .lastModifierCode).toBe('  ');
  });

  it('dòng {}/thiếu/null/trắng creatorCode/createTime -> fail-closed', () => {
    expect(DepartmentSchema.safeParse({}).success).toBe(false);
    expect(rows.safeParse([good, {}]).success).toBe(false);
    for (const f of ['creatorCode', 'createTime'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(DepartmentSchema.safeParse(missing).success, `thiếu ${f}`).toBe(false);
      for (const bad of [null, undefined, '', '   ']) {
        expect(
          DepartmentSchema.safeParse({ ...good, [f]: bad }).success,
          `${f}=${String(bad)}`,
        ).toBe(false);
      }
    }
    for (const bad of [null, undefined, {}, 'x', 5, [null], ['x'], [5]]) {
      expect(rows.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('sai kiểu creatorCode/createTime + field nullable mới khai -> fail-closed', () => {
    const bad: Record<string, unknown[]> = {
      creatorCode: [0, true, {}, []],
      createTime: [20240328, true, {}, []],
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

  it('source-lock: creatorCode/createTime reqStr + nullable mới trong catalog, caller strict', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('creatorCode: reqStr,');
    expect(catalog).toContain('createTime: reqStr,');
    expect(catalog).toContain('lastModifyTime: strictNullableStr,');
    expect(catalog).toContain('lastModifierCode: strictNullableStr,');
    expect(catalog).toContain('iscz: strictNullableStr,');
    expect(catalog).toContain('ybksbm2: strictNullableStr,');
    expect(catalog).toContain('px: nullableInt,');
    const catalogApi = readFileSync(join(process.cwd(), 'src/lib/catalog-api.ts'), 'utf8');
    expect(catalogApi).toContain("'/api/organize/GetsysDepartList'");
    expect(catalogApi).toContain('baseApiTypedRows(DepartmentSchema)');
    expect(catalogApi).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
  });
});
