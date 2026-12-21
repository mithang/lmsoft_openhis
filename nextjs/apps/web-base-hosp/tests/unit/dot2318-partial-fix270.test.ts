import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { DepartSchema } from '@/lib/catalog';
import { DEPART_OTHER_ORG, DEPART_SAMPLES } from '../fixtures/dot-112/catalog-fixtures';

// dot-2318 (partial-fix270, verify310): dong residual catalog
// DepartSchema ma dot-2235 siet mot phan de lai, dong bo ho
// dot-2315 web-base-web + dot-2316 web-cis + dot-2317 web-emr.
// Route /api/danh-muc/khoa goi GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trang -> FAIL, con
// lai SUCCESS vo dieu kien, Data=List<SysDepartmentEntity> day
// du 20 field, khong subset/VO/LEFT JOIN) ->
// SysDepartmentDmnService.GetList (cs:22-25) -> FindAllWithAttr
// khong loc zt/OrganizeId. Entity Center SysDepartmentEntity.cs:
// Id/OrganizeId/TopOrganizeId/Name/Code/CreatorCode/zt String
// non-nullable, mzzybz Int32, yjbz Boolean, CreateTime DateTime
// non-nullable; ParentId/py/LastModifierCode/zxks/ybksbm/iscz/
// ybksbm2/zlks String cot nullable, LastModifyTime DateTime?,
// px Int32?. Probe SELECT read-only Sys_Department 18 dong (ke
// thua dot-2315/2316/2317 cung reachable set, khop fixture that
// dot-112): cot NOT NULL field bat buoc null/trang 0/18;
// ParentId/px/iscz/ybksbm2 null 18/18, ybksbm null 1/18,
// LastModifyTime/LastModifierCode null 7/18, py/zxks/zlks cot
// YES nullable. Truoc dot-2318 id/createTime chi z.string()
// (trang lot), organizeId/topOrganizeId/name/code/creatorCode/
// zt nullableStr (null/thieu/trang qua thanh khoa thieu danh
// tinh gia 200). Nay reqStr 8 field NOT NULL, reqInt mzzybz,
// boolean yjbz, nullableStr/nullableInt cot nullable; lech spec
// nem BAD_SCHEMA -> route catalogError 502 tuong minh; [] rong
// that + zt='0' (service khong loc) giu nguyen.
describe('dot-2318 web-base-hosp catalog DepartSchema reqStr (partial-fix270)', () => {
  const good = DEPART_SAMPLES[0];

  it('dong that probe dot-112 giu nguyen; zt=0 hop le; [] rong that giu nguyen', () => {
    for (const row of [...DEPART_SAMPLES, DEPART_OTHER_ORG]) {
      expect(DepartSchema.parse(row)).toMatchObject(row);
    }
    expect(DepartSchema.parse({ ...good, zt: '0' }).zt).toBe('0');
    expect(DepartSchema.parse({ ...good, mzzybz: 2, yjbz: false }).yjbz).toBe(false);
    expect(baseApiTypedRows(DepartSchema).parse([good])).toHaveLength(1);
    expect(baseApiTypedRows(DepartSchema).parse([])).toEqual([]);
    // Field cot nullable thieu han van hop le (null/thieu/trang giu).
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(DepartSchema.safeParse(noNullable).success).toBe(true);
    expect(DepartSchema.parse({ ...good, py: '  ' }).py).toBe('  ');
    expect(DepartSchema.parse({ ...good, ybksbm: null }).ybksbm).toBeNull();
    expect(DepartSchema.parse({ ...good, px: 3 }).px).toBe(3);
    // Field la vendor them van passthrough.
    expect(
      (DepartSchema.parse({ ...good, cotLa: 'x' }) as Record<string, unknown>)['cotLa'],
    ).toBe('x');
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
      [{ ...good, organizeId: null }],
      [{ ...good, organizeId: '' }],
      [{ ...good, topOrganizeId: '  ' }],
      [{ ...good, name: null }],
      [{ ...good, name: false }],
      [{ ...good, code: null }],
      [{ ...good, code: '' }],
      [{ ...good, zt: null }],
      [{ ...good, zt: true }],
      [{ ...good, zt: 1 }],
      [{ ...good, creatorCode: null }],
      [{ ...good, creatorCode: ' ' }],
      [{ ...good, createTime: undefined }],
      [{ ...good, createTime: '' }],
      [{ ...good, createTime: 20240328 }],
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

  it('source-lock: route khoa dung DepartSchema + catalogError 502 san co', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/khoa/route.ts'),
      'utf8',
    );
    expect(route).toContain('api/organize/GetsysDepartList');
    expect(route).toContain('DepartSchema,');
    expect(route).toContain('catalogError');
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    for (const line of [
      'id: reqStr,',
      'organizeId: reqStr,',
      'topOrganizeId: reqStr,',
      'name: reqStr,',
      'code: reqStr,',
      'creatorCode: reqStr,',
      'createTime: reqStr,',
      'zt: reqStr,',
      'mzzybz: reqInt,',
      'yjbz: z.boolean(),',
      'px: nullableInt,',
    ]) {
      expect(catalog).toContain(line);
    }
    expect(catalog).toContain('status: 502');
  });
});
