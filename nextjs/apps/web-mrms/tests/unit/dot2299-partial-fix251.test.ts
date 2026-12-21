import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartmentSchema } from '@/lib/catalog';

// dot-2299 (partial-fix251, dong residual field-level dot-2290;
// mau ChargeItem web-mrms dot-2297/web-or dot-2273). Spec .NET
// doi chieu truc tiep:
// - OrgServiceController.GetsysDepartList (HIS.BaseAPI/
//   Controllers/OrgServiceController.cs:75-82) SUCCESS
//   Data=List<SysDepartmentEntity>; SysDepartmentDmnService
//   .GetList (SysDepartmentDmnService.cs:22-25) ->
//   FindAllWithAttr (SugarRepository.cs:466-468,
//   Queryable<T>().ToListAsync()) KHONG loc zt/OrganizeId:
//   reachable la TOAN BO Sys_Department moi org, zt='0' hop le
//   neu co (khong enum '1').
// - SysDepartmentEntity.cs (NewtouchHIS.Base.Domain/Entity/
//   Organize, Nullable enable csproj:6, khong [Required] nao):
//   Id String PK (cs:15-16), OrganizeId/TopOrganizeId/Name/
//   Code String (cs:21,26,36,41), mzzybz Int32 (cs:51), yjbz
//   Boolean (cs:56), zt String (cs:86) non-nullable; ParentId/
//   py/zxks/ybksbm/zlks String (cs:31,46,91,96,111).
// - Probe read-only 2026-12-21 (NewtouchHIS_Base.dbo.
//   Sys_Department, toan bo 18 dong, ca 18 zt='1'): cot NOT
//   NULL Id/OrganizeId/TopOrganizeId/Name/Code/zt + mzzybz
//   tinyint + yjbz bit, null/trang = 0/18 tung field (mzzybz
//   0/2, yjbz 0:15/1:3); cot nullable ParentId null 18/18,
//   ybksbm null 1/18, py/zxks/zlks null/trang 0/18 nhung cot
//   YES nullable nen giu strict-typed nullable, khong req.
// Truoc sua moi field optStr/looseStr/looseCode nullable/
// optional: dong {} va sai kieu (ep chuoi/nuot null) van qua
// thanh khoa thieu ma/ten/org gia 200. Nay fail-closed o
// schema -> route /api/danh-muc/khoa 502 tuong minh; dong dung
// spec, nullable null/thieu, zt='0', [] rong that giu nguyen.
describe('dot-2299 web-mrms Department field-level fail-closed (partial-fix251)', () => {
  const good = {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    code: 'KS04', name: 'Khoa Phu san',
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    parentId: null, py: 'FK', zt: '1',
    ybksbm: 'A05.01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true,
    // dot-2326: creatorCode/createTime NOT NULL theo spec entity.
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  };
  const reqFields = [
    'id', 'code', 'name', 'organizeId', 'topOrganizeId',
    'zt', 'mzzybz', 'yjbz',
  ] as const;

  it('dong dung spec qua nguyen van: mzzybz=2, yjbz=false, zt=0, nullable null/thieu/trang', () => {
    expect(DepartmentSchema.parse(good)).toMatchObject(good);
    // zt='0' hop le: service khong loc zt (FindAllWithAttr).
    expect(DepartmentSchema.parse({ ...good, mzzybz: 2, yjbz: false, zt: '0' }))
      .toMatchObject({ mzzybz: 2, yjbz: false, zt: '0' });
    // Cot nullable that: ParentId null 18/18, ybksbm null 1/18
    // probe; py/zxks/zlks cot YES nullable du probe 0 null.
    const nullableNull = {
      ...good, parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
    };
    expect(DepartmentSchema.parse(nullableNull)).toMatchObject({
      parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
    });
    const noNullable = {
      id: good.id, code: good.code, name: good.name,
      organizeId: good.organizeId, topOrganizeId: good.topOrganizeId,
      zt: good.zt, mzzybz: good.mzzybz, yjbz: good.yjbz,
      creatorCode: good.creatorCode, createTime: good.createTime,
    };
    expect(DepartmentSchema.parse(noNullable)).toMatchObject({ code: 'KS04' });
    expect(DepartmentSchema.parse({ ...good, py: '  ' }).py).toBe('  ');
    // [] rong that giu nguyen (tang rows dot-2290).
    expect(baseApiTypedRows(DepartmentSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(DepartmentSchema).parse([good]))
      .toEqual([expect.objectContaining({ code: 'KS04' })]);
  });

  it('dong {}/thieu/null/trang field bat buoc -> fail-closed', () => {
    expect(DepartmentSchema.safeParse({}).success).toBe(false);
    expect(baseApiTypedRows(DepartmentSchema).safeParse([{}]).success).toBe(false);
    expect(baseApiTypedRows(DepartmentSchema)
      .safeParse([good, {}]).success).toBe(false);
    for (const f of reqFields) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(DepartmentSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      expect(DepartmentSchema.safeParse({ ...good, [f]: null }).success, `null ${f}`)
        .toBe(false);
    }
    for (const f of ['id', 'code', 'name', 'organizeId', 'topOrganizeId', 'zt']) {
      expect(DepartmentSchema.safeParse({ ...good, [f]: '  ' }).success, `trang ${f}`)
        .toBe(false);
      expect(DepartmentSchema.safeParse({ ...good, [f]: '' }).success, `rong ${f}`)
        .toBe(false);
    }
  });

  it('sai kieu moi field -> fail-closed (khong ep chuoi/nuot null nhu guard cu)', () => {
    const bad: Record<string, unknown[]> = {
      id: [12, true, {}, []],
      code: [404, true, {}, []],
      name: [5, false, {}, []],
      organizeId: [5, true, {}, []],
      topOrganizeId: [5, true, {}, []],
      zt: [1, true, NaN, {}, []],
      mzzybz: ['0', 0.5, false, NaN, Infinity, 2147483648, {}, []],
      yjbz: ['true', 1, 0, {}, []],
      // Nullable that van strict-typed: sai kieu fail.
      parentId: [5, true, {}, []],
      py: [5, true, {}, []],
      ybksbm: [5, false, {}, []],
      zxks: [1, true, Infinity, {}, []],
      zlks: [1, false, NaN, {}, []],
    };
    for (const [f, values] of Object.entries(bad)) {
      for (const v of values) {
        expect(DepartmentSchema.safeParse({ ...good, [f]: v }).success, `${f}=${String(v)}`)
          .toBe(false);
      }
    }
  });

  it('source-lock: req guard + strictNullableStr, guard cu da loai, catalog-api strict', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('id: reqStr,');
    expect(catalog).toContain('code: reqStr,');
    expect(catalog).toContain('zt: reqStr,');
    expect(catalog).toContain('mzzybz: reqInt,');
    expect(catalog).toContain('yjbz: z.boolean(),');
    expect(catalog).toContain('parentId: strictNullableStr,');
    expect(catalog).toContain('py: strictNullableStr,');
    expect(catalog).not.toContain('const optStr');
    expect(catalog).not.toContain('const looseStr');
    expect(catalog).not.toContain('const looseCode');
    expect(catalog).not.toContain(': optStr,');
    const catalogApi = readFileSync(join(process.cwd(), 'src/lib/catalog-api.ts'), 'utf8');
    expect(catalogApi).toContain('baseApiTypedRows(DepartmentSchema)');
    expect(catalogApi).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
  });
});
