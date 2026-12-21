import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';

// dot-2333 (partial-fix285, verify325): đóng residual web-sample
// svc SysDepartmentRowsSchema (dot-2313) chưa khai creatorCode/
// createTime — họ svc 11 portal thật đã đóng dot-2320..2331 +
// web-sett admin-ops dot-2332, web-sample bị sót. Spec .NET đối
// chiếu trực tiếp: caller thật getDepartList baseapi.ts ->
// POST /api/organize/GetsysDepartList (trang chủ allSettled chỉ
// .length, route /api/departments trả data/502),
// OrgServiceController.cs:74-83 OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện Data=List<SysDepartmentEntity> đầy đủ
// 20 field (không subset/VO) -> SysDepartmentDmnService.GetList
// (cs:22-25) FindAllWithAttr không lọc zt/OrganizeId. Entity
// Center SysDepartmentEntity.cs: CreatorCode String
// non-nullable (cs:61), CreateTime DateTime non-nullable
// (cs:66); LastModifyTime DateTime? (cs:71), LastModifierCode
// String (cs:76), px Int32? (cs:81), iscz String (cs:101),
// ybksbm2 String (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2332: creatorCode/createTime cột NOT NULL
// null/trắng 0/18; lastModifyTime/lastModifierCode null 7/18,
// px/iscz/ybksbm2 null 18/18 (cột YES nullable). Trước sửa
// schema chỉ khai 13/20 field, .passthrough() giữ 7 field còn
// lại không validate — dòng thiếu/trắng/sai kiểu creatorCode/
// createTime vẫn qua thành "N khoa" giả ở trang chủ và ok thiếu
// field ở /api/departments. Nay creatorCode/createTime
// deptReqStr, lastModifyTime/lastModifierCode/iscz/ybksbm2
// deptStrictNullableStr, px deptNullableInt; [] rỗng thật,
// zt='0', nullable null/thiếu/trắng, passthrough field lạ giữ.
describe('dot-2333 web-sample svc SysDepartment du 20/20 creatorCode/createTime (partial-fix285)', () => {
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

  it('dòng đúng spec đủ 20 field giữ nguyên; zt=0, [] rỗng thật, passthrough field lạ', () => {
    expect(SysDepartmentRowsSchema.parse([good])).toEqual([good]);
    expect(Object.keys(SysDepartmentRowsSchema.parse([good])[0] ?? {})).toHaveLength(20);
    expect(SysDepartmentRowsSchema.parse([{ ...good, zt: '0' }])[0]?.zt).toBe('0');
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(SysDepartmentRowsSchema.parse([{ ...good, extra: 'giu' }]))
      .toEqual([expect.objectContaining({ extra: 'giu' })]);
    const noNullable = { ...good } as Record<string, unknown>;
    for (const f of [
      'parentId', 'py', 'lastModifyTime', 'lastModifierCode', 'px',
      'zxks', 'ybksbm', 'iscz', 'ybksbm2', 'zlks',
    ]) {
      delete noNullable[f];
    }
    expect(SysDepartmentRowsSchema.safeParse([noNullable]).success).toBe(true);
    expect(SysDepartmentRowsSchema.parse([{ ...good, px: 3 }])[0]?.px).toBe(3);
    expect(SysDepartmentRowsSchema.parse([{ ...good, lastModifierCode: '  ' }])[0]?.lastModifierCode).toBe('  ');
  });

  it('dòng {}/thiếu/null/trắng creatorCode/createTime -> fail-closed', () => {
    expect(SysDepartmentRowsSchema.safeParse([{}]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([good, {}]).success).toBe(false);
    for (const f of ['creatorCode', 'createTime'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(SysDepartmentRowsSchema.safeParse([missing]).success, `thiếu ${f}`).toBe(false);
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
      "baseApi().post('/api/organize/GetsysDepartList', envelope(''), SysDepartmentRowsSchema)",
    );
  });
});
