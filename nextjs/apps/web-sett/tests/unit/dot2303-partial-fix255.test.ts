import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';

// dot-2303 (partial-fix255, dong residual verify293/294; mau
// web-mrms dot-2299 DepartmentSchema field-level + dot-2300 svc
// .extend() khong cham shared-types, va chinh web-sett admin-ops
// DepartmentSchema dot-2301 cung endpoint). Spec .NET doi chieu
// truc tiep: duong svc getDepartList (baseapi.ts) goi CUNG
// endpoint GetsysDepartList (OrgServiceController.cs:75-82,
// OrganizeId trang -> FAIL, con lai SUCCESS vo dieu kien) ->
// SysDepartmentDmnService.GetList (cs:22-25) -> FindAllWithAttr
// khong loc zt/OrganizeId (keyword bi bo qua), Data=
// List<SysDepartmentEntity> day du field (khong subset) — y het
// duong admin-ops da siet dot-2301. Entity SysDepartmentEntity.cs
// khong [Required]: Id/OrganizeId/TopOrganizeId/Name/Code/zt
// String non-nullable (cs:15-16,21,26,36,41,86), mzzybz Int32
// (cs:51), yjbz Boolean (cs:56); ParentId/py/zxks/ybksbm/zlks
// String (cs:31,46,91,96,111) cot DB nullable. Probe read-only
// 2026-12-21 ke thua dot-2299/2301 (Sys_Department 18/18 dong,
// ca 18 zt='1'): cot NOT NULL id/code/name/organizeId/
// topOrganizeId/zt + mzzybz tinyint + yjbz bit null/trang 0/18;
// parentId null 18/18, ybksbm null 1/18, py/zxks/zlks cot YES
// nullable nen khong siet req du probe 0 null. Truoc sua schema
// shared-types chi id: z.string() (trang lot), code/name/org/py
// nullableStr nuot sai kieu thanh null, mzzybz/yjbz guard
// nullable, zt/ybksbm/zxks/zlks passthrough khong validate —
// dong thieu danh tinh qua thanh "N khoa" gia o trang chu/
// connection-status (caller chi dung .length qua allSettled nen
// reject hien loi tuong minh, semantics caller giu nguyen). Nay
// fail-closed o schema; dong dung spec, nullable null/thieu,
// zt='0', [] rong that giu nguyen.
describe('dot-2303 web-sett svc SysDepartment field-level fail-closed (partial-fix255)', () => {
  const good = {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    code: 'KS04', name: 'Khoa Phu san',
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    parentId: null, py: 'FK', zt: '1',
    ybksbm: 'A05.01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true,
    // dot-2330 (partial-fix282): creatorCode/createTime NOT NULL
    // bắt buộc — fixture cũ thiếu 2 field này lệch spec 20/20.
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  };
  const reqFields = [
    'id', 'code', 'name', 'organizeId', 'topOrganizeId',
    'zt', 'mzzybz', 'yjbz',
  ] as const;

  it('dong dung spec qua nguyen van: mzzybz=2, yjbz=false, zt=0, nullable null/thieu/trang, extra passthrough', () => {
    expect(SysDepartmentRowsSchema.parse([good]))
      .toEqual([expect.objectContaining(good)]);
    // zt='0' hop le: service khong loc zt (FindAllWithAttr).
    expect(SysDepartmentRowsSchema.parse([{ ...good, mzzybz: 2, yjbz: false, zt: '0' }]))
      .toEqual([expect.objectContaining({ mzzybz: 2, yjbz: false, zt: '0' })]);
    // Cot nullable that: ParentId null 18/18, ybksbm null 1/18
    // probe; py/zxks/zlks cot YES nullable du probe 0 null.
    const nullableNull = {
      ...good, parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
    };
    expect(SysDepartmentRowsSchema.parse([nullableNull]))
      .toEqual([expect.objectContaining({
        parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
      })]);
    const noNullable = {
      id: good.id, code: good.code, name: good.name,
      organizeId: good.organizeId, topOrganizeId: good.topOrganizeId,
      zt: good.zt, mzzybz: good.mzzybz, yjbz: good.yjbz,
      creatorCode: good.creatorCode, createTime: good.createTime,
    };
    expect(SysDepartmentRowsSchema.parse([noNullable]))
      .toEqual([expect.objectContaining({ code: 'KS04' })]);
    expect(SysDepartmentRowsSchema.parse([{ ...good, py: '  ' }])[0]?.py).toBe('  ');
    // Field la ngoai entity passthrough giu (creatorCode da khai
    // reqStr tu dot-2330, xem dot2330-partial-fix282.test.ts).
    expect(SysDepartmentRowsSchema.parse([{ ...good, cotLa: 'x' }]))
      .toEqual([expect.objectContaining({ cotLa: 'x' })]);
    // [] rong that giu nguyen.
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
  });

  it('dong {}/thieu/null/trang field bat buoc -> fail-closed', () => {
    expect(SysDepartmentRowsSchema.safeParse([{}]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([good, {}]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([{ id: 'd1' }]).success).toBe(false);
    expect(SysDepartmentRowsSchema.safeParse([{ ...good, id: '   ' }]).success).toBe(false);
    for (const bad of [null, undefined, {}, 'x', 5, [null], ['x'], [5]]) {
      expect(SysDepartmentRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
    for (const f of reqFields) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(SysDepartmentRowsSchema.safeParse([missing]).success, `thieu ${f}`)
        .toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: null }]).success, `null ${f}`)
        .toBe(false);
    }
    for (const f of ['id', 'code', 'name', 'organizeId', 'topOrganizeId', 'zt']) {
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: '  ' }]).success, `trang ${f}`)
        .toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: '' }]).success, `rong ${f}`)
        .toBe(false);
    }
  });

  it('sai kieu moi field -> fail-closed (khong nuot null nhu guard shared-types cu)', () => {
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
        expect(
          SysDepartmentRowsSchema.safeParse([{ ...good, [f]: v }]).success,
          `${f}=${String(v)}`,
        ).toBe(false);
      }
    }
  });

  it('source-lock: .extend() req guard trong baseapi, getDepartList dung schema, khong cham shared-types', () => {
    const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(baseapi).toContain('SysDepartmentSchema.extend({');
    expect(baseapi).toContain('id: deptReqStr,');
    expect(baseapi).toContain('code: deptReqStr,');
    expect(baseapi).toContain('name: deptReqStr,');
    expect(baseapi).toContain('organizeId: deptReqStr,');
    expect(baseapi).toContain('topOrganizeId: deptReqStr,');
    expect(baseapi).toContain('zt: deptReqStr,');
    expect(baseapi).toContain('mzzybz: deptReqInt,');
    expect(baseapi).toContain('yjbz: z.boolean(),');
    expect(baseapi).toContain('parentId: deptStrictNullableStr,');
    expect(baseapi).toContain('py: deptStrictNullableStr,');
    expect(baseapi).toContain('ybksbm: deptStrictNullableStr,');
    expect(baseapi).toContain('zxks: deptStrictNullableStr,');
    expect(baseapi).toContain('zlks: deptStrictNullableStr,');
    expect(baseapi).toContain(
      "baseApi().post('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema",
    );
    expect(baseapi).not.toContain(
      'export const SysDepartmentRowsSchema = baseApiTypedRows(SysDepartmentSchema);',
    );
  });
});
