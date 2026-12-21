import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';

// dot-2331 (partial-fix283, verify323): đóng residual đường svc
// SysDepartmentRowsSchema web-sso (dot-2312) chưa khai
// creatorCode/createTime — portal cuối của họ dot-2320..2330
// (web-base-hosp dot-2320 + web-base-web dot-2321 + web-cis
// dot-2322 + web-emr dot-2323 + web-herp dot-2324 + web-mrms
// dot-2325 + web-mrqc dot-2327 + web-or dot-2328 + web-pds
// dot-2329 + web-sett dot-2330, mỗi portal đã khai đủ 20/20
// field). Spec .NET đối chiếu trực tiếp: getDepartList
// (baseapi.ts, caller thật trang chủ src/app/page.tsx:80 và
// /api/connection-status/route.ts:21 qua allSettled, chỉ dùng
// .length) gọi POST /api/organize/GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện, Data=List<SysDepartmentEntity> đầy
// đủ 20 field) -> SysDepartmentDmnService.GetList (cs:22-25)
// FindAllWithAttr không lọc zt/OrganizeId. Entity Center
// SysDepartmentEntity.cs: CreatorCode String non-nullable
// (cs:61), CreateTime DateTime non-nullable (cs:66);
// LastModifyTime DateTime? (cs:71), LastModifierCode String
// (cs:76), px Int32? (cs:81), iscz String (cs:101), ybksbm2
// String (cs:106). Probe Sys_Department 18 dòng (kế thừa
// dot-2315..2330): creatorCode/createTime cột NOT NULL
// null/trắng 0/18; px/iscz/ybksbm2 null 18/18,
// lastModifyTime/lastModifierCode null 7/18 (cột YES nullable).
// Trước sửa 7 field này passthrough không validate — dòng
// thiếu/trắng creatorCode/createTime vẫn qua thành số khoa giả
// ở trang chủ/connection-status (reject hiện lỗi tường minh,
// semantics caller giữ nguyên). Nay creatorCode/createTime
// deptReqStr, lastModifyTime/lastModifierCode/iscz/ybksbm2
// deptStrictNullableStr, px deptNullableInt; [] rỗng thật,
// zt='0', nullable null/thiếu/trắng giữ nguyên.
describe('dot-2331 web-sso svc SysDepartment creatorCode/createTime (partial-fix283)', () => {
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

  it('dòng đúng spec đủ 20 field giữ nguyên; zt=0, [] rỗng thật, passthrough', () => {
    expect(SysDepartmentRowsSchema.parse([good]))
      .toEqual([expect.objectContaining(good)]);
    expect(SysDepartmentRowsSchema.parse([{ ...good, zt: '0' }])[0]?.zt).toBe('0');
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(
      SysDepartmentRowsSchema.parse([{ ...good, cotLa: 'x' }])[0],
    ).toEqual(expect.objectContaining({ cotLa: 'x' }));
    // Field cột nullable thiếu hẳn vẫn hợp lệ (null/thiếu/trắng giữ).
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(SysDepartmentRowsSchema.safeParse([noNullable]).success).toBe(true);
    expect(SysDepartmentRowsSchema.parse([good])).toEqual([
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

  it('dòng {}/thiếu/null/trắng creatorCode/createTime -> fail-closed', () => {
    expect(SysDepartmentRowsSchema.safeParse([{}]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([good, {}]).success).toBe(false);
    for (const f of ['creatorCode', 'createTime'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(SysDepartmentRowsSchema.safeParse([missing]).success, `thiếu ${f}`)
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

  it('sai kiểu creatorCode/createTime + field nullable mới khai -> fail-closed', () => {
    const bad: Record<string, unknown[]> = {
      creatorCode: [0, true, {}, []],
      createTime: [20240328, true, {}, []],
      // Nullable thật vẫn strict-typed: sai kiểu fail, không nuốt null.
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

  it('source-lock: creatorCode/createTime deptReqStr + nullable mới trong baseapi', () => {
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
