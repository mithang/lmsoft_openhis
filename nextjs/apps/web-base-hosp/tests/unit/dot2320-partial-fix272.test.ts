import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';
import { DEPART_OTHER_ORG, DEPART_SAMPLES } from '../fixtures/dot-112/catalog-fixtures';

// dot-2320 (partial-fix272, verify312): dong residual duong svc
// SysDepartmentRowsSchema (dot-2304) chua khai creatorCode/
// createTime, dong bo catalog DepartSchema dot-2318 cung portal.
// Spec .NET doi chieu truc tiep: getDepartList goi
// GetsysDepartList (OrgServiceController.cs:74-83, OrganizeId
// trang -> FAIL, con lai SUCCESS vo dieu kien,
// Data=List<SysDepartmentEntity> day du 20 field) ->
// SysDepartmentDmnService.GetList (cs:22-25) FindAllWithAttr
// khong loc zt/OrganizeId. Entity Center
// SysDepartmentEntity.cs: CreatorCode String non-nullable
// (cs:61), CreateTime DateTime non-nullable (cs:66);
// LastModifyTime DateTime? (cs:71), LastModifierCode String
// (cs:76), px Int32? (cs:81), iscz String (cs:101), ybksbm2
// String (cs:106). Probe Sys_Department 18 dong (ke thua
// dot-2315..2318, khop fixture that dot-112): creatorCode/
// createTime cot NOT NULL null/trang 0/18; px/iscz/ybksbm2
// null 18/18, lastModifyTime/lastModifierCode null 7/18 (cot
// YES nullable). Truoc sua 7 field nay passthrough khong
// validate — dong thieu/trang creatorCode/createTime van qua
// thanh so khoa gia. Nay creatorCode/createTime reqStr,
// lastModifyTime/lastModifierCode/iscz/ybksbm2
// strictNullableStr, px nullableInt; [] rong that, zt='0',
// nullable null/thieu/trang giu nguyen.
describe('dot-2320 web-base-hosp svc SysDepartment creatorCode/createTime (partial-fix272)', () => {
  const good = DEPART_SAMPLES[0];

  it('dong that probe dot-112 (du 20 field) giu nguyen; zt=0, [] rong that, passthrough', () => {
    for (const row of [...DEPART_SAMPLES, DEPART_OTHER_ORG]) {
      expect(SysDepartmentRowsSchema.parse([row])).toEqual([
        expect.objectContaining(row),
      ]);
    }
    expect(SysDepartmentRowsSchema.parse([{ ...good, zt: '0' }])[0]?.zt).toBe('0');
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(
      SysDepartmentRowsSchema.parse([{ ...good, cotLa: 'x' }])[0],
    ).toEqual(expect.objectContaining({ cotLa: 'x' }));
    // Field cot nullable thieu han van hop le (null/thieu/trang giu).
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(SysDepartmentRowsSchema.safeParse([noNullable]).success).toBe(true);
    const nullableNull = {
      ...good,
      lastModifyTime: null, lastModifierCode: null, px: null,
      iscz: null, ybksbm2: null,
    };
    expect(SysDepartmentRowsSchema.parse([nullableNull])).toEqual([
      expect.objectContaining({
        lastModifyTime: null, lastModifierCode: null, px: null,
        iscz: null, ybksbm2: null,
      }),
    ]);
    expect(SysDepartmentRowsSchema.parse([{ ...good, px: 3 }])[0]?.px).toBe(3);
    expect(
      SysDepartmentRowsSchema.parse([{ ...good, lastModifierCode: '  ' }])[0]
        ?.lastModifierCode,
    ).toBe('  ');
  });

  it('dong {}/thieu/null/trang creatorCode/createTime -> fail-closed', () => {
    expect(SysDepartmentRowsSchema.safeParse([{}]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([good, {}]).success).toBe(false);
    for (const f of ['creatorCode', 'createTime'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(SysDepartmentRowsSchema.safeParse([missing]).success, `thieu ${f}`)
        .toBe(false);
      for (const bad of [null, undefined, '', '   ']) {
        expect(
          SysDepartmentRowsSchema.safeParse([{ ...good, [f]: bad }]).success,
          `${f}=${String(bad)}`,
        ).toBe(false);
      }
    }
    for (const bad of [null, undefined, {}, 'x', 5, [null], ['x'], [5]]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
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
          SysDepartmentRowsSchema.safeParse([{ ...good, [f]: v }]).success,
          `${f}=${String(v)}`,
        ).toBe(false);
      }
    }
  });

  it('source-lock: creatorCode/createTime deptReqStr + nullable moi trong baseapi', () => {
    const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(baseapi).toContain('creatorCode: deptReqStr,');
    expect(baseapi).toContain('createTime: deptReqStr,');
    expect(baseapi).toContain('lastModifyTime: deptStrictNullableStr,');
    expect(baseapi).toContain('lastModifierCode: deptStrictNullableStr,');
    expect(baseapi).toContain('iscz: deptStrictNullableStr,');
    expect(baseapi).toContain('ybksbm2: deptStrictNullableStr,');
    expect(baseapi).toContain('px: deptNullableInt,');
    expect(baseapi).toContain(
      "baseApi().post('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema",
    );
  });
});
