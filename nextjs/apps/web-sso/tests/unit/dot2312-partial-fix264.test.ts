import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysDepartmentRowsSchema } from '@/lib/baseapi';

// dot-2312 (partial-fix264, đóng residual verify304; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// + web-base-web dot-2305 + web-cis dot-2306 + web-emr dot-2307
// + web-herp dot-2308 + web-mrqc dot-2309 + web-or dot-2310 + web-pds dot-2311
// svc .extend() không chạm shared-types). Spec .NET đối chiếu trực tiếp: đường svc
// getDepartList (baseapi.ts) gọi endpoint GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện) -> SysDepartmentDmnService.GetList
// (cs:22-25) -> FindAllWithAttr không lọc zt/OrganizeId (keyword
// bị bỏ qua), Data=List<SysDepartmentEntity> đầy đủ field
// (không subset). Entity SysDepartmentEntity.cs không
// [Required]: Id/OrganizeId/TopOrganizeId/Name/Code/zt String
// non-nullable (cs:16,21,26,36,41,86), mzzybz Int32 (cs:51),
// yjbz Boolean (cs:56); ParentId/py/zxks/ybksbm/zlks String
// (cs:31,46,91,96,111) cột DB nullable. Probe read-only
// 2026-12-21 kế thừa dot-2299/2301/2303 (Sys_Department 18/18
// dòng, cả 18 zt='1'): cột NOT NULL id/code/name/organizeId/
// topOrganizeId/zt + mzzybz tinyint + yjbz bit null/trắng 0/18;
// parentId null 18/18, ybksbm null 1/18, py/zxks/zlks cột YES
// nullable nên không siết req dù probe 0 null. Trước sửa schema
// shared-types chỉ id: z.string() (trắng lọt), code/name/org/py
// nullableStr nuốt sai kiểu thành null, mzzybz/yjbz guard
// nullable, zt/ybksbm/zxks/zlks passthrough không validate —
// dòng thiếu danh tính qua thành "N khoa" giả ở trang chủ/
// connection-status (caller chỉ dùng .length qua allSettled nên
// reject hiện lỗi tường minh, semantics caller giữ nguyên). Nay
// fail-closed ở schema; dòng đúng spec, nullable null/thiếu,
// zt='0', [] rỗng thật giữ nguyên.
describe('dot-2312 web-sso svc SysDepartment field-level fail-closed (partial-fix264)', () => {
  const good = {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    code: 'KS04', name: 'Khoa Phu san',
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    parentId: null, py: 'FK', zt: '1',
    ybksbm: 'A05.01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true,
    // dot-2331 (partial-fix283): creatorCode/createTime NOT NULL
    // bắt buộc — fixture cũ thiếu 2 field này lệch spec 20/20.
    creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  };
  const reqFields = [
    'id', 'code', 'name', 'organizeId', 'topOrganizeId',
    'zt', 'mzzybz', 'yjbz',
  ] as const;

  it('dòng đúng spec qua nguyên văn: mzzybz=2, yjbz=false, zt=0, nullable null/thiếu/trắng, extra passthrough', () => {
    expect(SysDepartmentRowsSchema.parse([good]))
      .toEqual([expect.objectContaining(good)]);
    // zt='0' hợp lệ: service không lọc zt (FindAllWithAttr).
    expect(SysDepartmentRowsSchema.parse([{ ...good, mzzybz: 2, yjbz: false, zt: '0' }]))
      .toEqual([expect.objectContaining({ mzzybz: 2, yjbz: false, zt: '0' })]);
    // Cột nullable thật: ParentId null 18/18, ybksbm null 1/18
    // probe; py/zxks/zlks cột YES nullable dù probe 0 null.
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
    // Field lạ ngoài entity passthrough giữ (creatorCode đã khai
    // deptReqStr từ dot-2331, xem dot2331-partial-fix283.test.ts).
    expect(SysDepartmentRowsSchema.parse([{ ...good, cotLa: 'x' }]))
      .toEqual([expect.objectContaining({ cotLa: 'x' })]);
    // [] rỗng thật giữ nguyên.
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
  });

  it('dòng {}/thiếu/null/trắng field bắt buộc -> fail-closed', () => {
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
      expect(SysDepartmentRowsSchema.safeParse([missing]).success, `thiếu ${f}`)
        .toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: null }]).success, `null ${f}`)
        .toBe(false);
    }
    for (const f of ['id', 'code', 'name', 'organizeId', 'topOrganizeId', 'zt']) {
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: '  ' }]).success, `trắng ${f}`)
        .toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([{ ...good, [f]: '' }]).success, `rỗng ${f}`)
        .toBe(false);
    }
  });

  it('sai kiểu mọi field -> fail-closed (không nuốt null như guard shared-types cũ)', () => {
    const bad: Record<string, unknown[]> = {
      id: [12, true, {}, []],
      code: [404, true, {}, []],
      name: [5, false, {}, []],
      organizeId: [5, true, {}, []],
      topOrganizeId: [5, true, {}, []],
      zt: [1, true, NaN, {}, []],
      mzzybz: ['0', 0.5, false, NaN, Infinity, 2147483648, {}, []],
      yjbz: ['true', 1, 0, {}, []],
      // Nullable thật vẫn strict-typed: sai kiểu fail.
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

  it('source-lock: .extend() req guard trong baseapi, getDepartList dùng schema, không chạm shared-types', () => {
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
