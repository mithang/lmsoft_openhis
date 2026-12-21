import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartSchema } from '@/lib/catalog';

// dot-2317 (partial-fix269, verify309): dong residual catalog
// DepartSchema long ma dot-2307 svc de lai, cung ho dot-2315
// web-base-web + dot-2316 web-cis. Duong catalog
// /api/danh-muc?kind=khoa goi CUNG endpoint GetsysDepartList
// (OrgServiceController.cs:74-83 SUCCESS vo dieu kien,
// Data=List<SysDepartmentEntity> day du field, khong subset/VO)
// -> SysDepartmentDmnService.GetList (cs:22-25) ->
// FindAllWithAttr khong loc zt/OrganizeId. Entity Center
// SysDepartmentEntity.cs: Id/OrganizeId/TopOrganizeId/Name/Code/
// zt/CreatorCode String non-nullable, mzzybz Int32, yjbz
// Boolean, CreateTime DateTime non-nullable; ParentId/py/zxks/
// ybksbm/zlks/iscz/ybksbm2/LastModifierCode String cot nullable,
// LastModifyTime DateTime?, px Int32?. Probe SELECT read-only
// moi 2026-12-21 trong vong nay (Sys_Department 18 dong, 18
// zt='1', khop probe dot-2315/2316 cung reachable set): cot
// NOT NULL field bat buoc null/trang 0/18; ParentId null 18/18,
// ybksbm null 1/18, LastModifyTime/LastModifierCode null 7/18,
// px/iscz/ybksbm2 null 18/18, py/zxks/zlks cot YES nullable.
// Truoc sua schema chi khai 13 field qua opt/loose (nuot sai
// kieu thanh null), 7 field entity con lai passthrough khong
// validate: dong {}/all-null/thieu/trang/sai kieu van qua thanh
// khoa thieu danh tinh gia 200. Nay fail-closed o schema ->
// route /api/danh-muc 502; [] rong that + zt='0' (service khong
// loc) giu nguyen.
describe('dot-2317 web-emr catalog DepartSchema field-level (partial-fix269)', () => {
  const good = {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d', code: 'KS04',
    name: 'Khoa Phu san',
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    parentId: null, py: 'FK', mzzybz: 0, yjbz: true,
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    lastModifyTime: null, lastModifierCode: null, px: null,
    zt: '1', zxks: '1', ybksbm: 'A05.01', iscz: null,
    ybksbm2: null, zlks: '1',
  };

  it('dong dung spec giu nguyen; zt=0 hop le; [] rong that giu nguyen', () => {
    expect(DepartSchema.parse(good)).toMatchObject({ code: 'KS04', zt: '1', yjbz: true });
    expect(DepartSchema.parse({ ...good, zt: '0' }).zt).toBe('0');
    expect(DepartSchema.parse({ ...good, mzzybz: 2, yjbz: false }).yjbz).toBe(false);
    expect(baseApiTypedRows(DepartSchema).parse([good])).toHaveLength(1);
    expect(baseApiTypedRows(DepartSchema).parse([])).toEqual([]);
    // Field cot nullable thieu han van hop le (null/thieu/trang giu).
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of ['parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px', 'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks']) {
      delete noNullable[f];
    }
    expect(DepartSchema.safeParse(noNullable).success).toBe(true);
    expect(DepartSchema.parse({ ...good, py: '  ' }).py).toBe('  ');
    expect(DepartSchema.parse({ ...good, ybksbm: null }).ybksbm).toBeNull();
    expect(DepartSchema.parse({ ...good, px: 3 }).px).toBe(3);
    // Field la vendor them van passthrough.
    expect((DepartSchema.parse({ ...good, cotLa: 'x' }) as Record<string, unknown>)['cotLa']).toBe('x');
  });

  it('dong {}/all-null/thieu/trang/sai kieu field bat buoc fail-closed', () => {
    const allNull = Object.fromEntries(Object.keys(good).map((k) => [k, null]));
    const badRows: unknown[] = [
      [{}],
      [allNull],
      [good, {}],
      [null],
      ['rac'],
      [{ ...good, id: undefined }],
      [{ ...good, id: '   ' }],
      [{ ...good, id: 12 }],
      [{ ...good, code: null }],
      [{ ...good, code: '' }],
      [{ ...good, name: false }],
      [{ ...good, organizeId: null }],
      [{ ...good, topOrganizeId: '  ' }],
      [{ ...good, zt: null }],
      [{ ...good, zt: true }],
      [{ ...good, zt: 1 }],
      [{ ...good, creatorCode: null }],
      [{ ...good, creatorCode: ' ' }],
      [{ ...good, createTime: undefined }],
      [{ ...good, createTime: '' }],
      [{ ...good, mzzybz: '0' }],
      [{ ...good, mzzybz: 0.5 }],
      [{ ...good, mzzybz: Infinity }],
      [{ ...good, mzzybz: null }],
      [{ ...good, yjbz: 1 }],
      [{ ...good, yjbz: '1' }],
      [{ ...good, yjbz: 'true' }],
      [{ ...good, yjbz: null }],
      [{ ...good, py: 5 }],
      [{ ...good, parentId: {} }],
      [{ ...good, lastModifyTime: 123 }],
      [{ ...good, px: '3' }],
      [{ ...good, px: true }],
      [{ ...good, px: 1.5 }],
      [{ ...good, zxks: NaN }],
      [{ ...good, zxks: 1 }],
      [{ ...good, iscz: 1 }],
      [{ ...good, zlks: [] }],
    ];
    for (const bad of badRows) {
      expect(baseApiTypedRows(DepartSchema).safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(baseApiTypedRows(DepartSchema).safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('source-lock: route khoa dung DepartSchema + 502 san co', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/route.ts'),
      'utf8',
    );
    expect(route).toContain('api/organize/GetsysDepartList');
    expect(route).toContain('DepartSchema,');
    expect(route).toContain('status: 502');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('id: departReqStr,');
    expect(catalog).toContain('creatorCode: departReqStr,');
    expect(catalog).toContain('createTime: departReqStr,');
    expect(catalog).toContain('mzzybz: departReqInt,');
    expect(catalog).toContain('yjbz: z.boolean(),');
    expect(catalog).toContain('px: departNullableInt,');
    expect(catalog).not.toContain('const looseCode');
    expect(catalog).not.toContain('const optBool');
  });
});
