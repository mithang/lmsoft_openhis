import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';

/**
 * dot-2223 partial-fix175 (verify215) — đóng residual field-level
 * optStr/optNum/looseStr cụm ward-bed BaseAPI (tiền lệ dot-2221).
 * Spec .NET đối chiếu trực tiếp:
 * - OrgServiceController.GetsysPatiAreaList (cs:91-98) ->
 *   List<SysWardVEntity>; SysWardDmnService.GetbqList lọc
 *   zt == "1" && OrganizeId == orgId (controller chặn orgId
 *   trắng); SysWardVEntity int bqId non-nullable, string
 *   bqCode/bqmc/OrganizeId/py/zt không [Required] cho
 *   bqCode/bqmc/py (fixture probe py null).
 * - OrgServiceController.GetsysWardDeptRelation (cs:155-162) ->
 *   List<SysDepartmentWardRelationVO> (mọi field string);
 *   GetWardbyDept SQL select a.bqCode bq/a.bqmc/c.Code ks/
 *   c.Name ksmc, LEFT JOIN quan hệ + khoa -> ks/ksmc null hợp
 *   lệ; kspy/bqpy không select -> null/thiếu hợp lệ.
 * Trước: số ép thành chuỗi giả, zt bool/number/null giữ nguyên,
 * bqId lẻ/thiếu nuốt thành null, BFF trả 200 dòng giả. Nay
 * fail-closed ở schema -> route 502; null/thiếu/trắng ở field
 * nullable và [] rỗng thật giữ nguyên.
 */
const area = {
  bqId: 1,
  bqCode: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  organizeId: 'org-1',
  py: 'NKyiBQ',
  zt: '1',
};
const relation = {
  ks: 'KS09',
  ksmc: 'Khoa Noi tru tong hop',
  kspy: null,
  bq: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  bqpy: null,
};

describe('dot-2223 web-base-hosp ward-bed field-level fail-closed (partial-fix175)', () => {
  it('dòng probe thật giữ nguyên văn; py null, ks/ksmc/kspy/bqpy null hợp lệ', () => {
    expect(PatiAreaSchema.parse(area)).toEqual(area);
    expect(PatiAreaSchema.parse({ ...area, py: null })).toEqual({ ...area, py: null });
    expect(WardDeptRelationSchema.parse(relation)).toEqual(relation);
    expect(
      WardDeptRelationSchema.parse({ ks: null, ksmc: null, bq: '00000012', bqmc: 'Khu A' }),
    ).toMatchObject({ ks: null, ksmc: null, bq: '00000012' });
    expect(baseApiTypedRows(PatiAreaSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(WardDeptRelationSchema).parse([])).toEqual([]);
  });

  it('bqId int non-nullable: thiếu/null/lẻ/chuỗi-số/bool/Infinity fail-closed', () => {
    const noId: Record<string, unknown> = { ...area };
    delete noId.bqId;
    for (const bad of [noId, { ...area, bqId: null }, { ...area, bqId: 1.5 },
      { ...area, bqId: '1' }, { ...area, bqId: true }, { ...area, bqId: Infinity },
      { ...area, bqId: NaN }, { ...area, bqId: 2147483648 }]) {
      expect(PatiAreaSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(PatiAreaSchema.parse({ ...area, bqId: 0 }).bqId).toBe(0);
  });

  it('organizeId/zt lọc theo query: thiếu/null/trắng/sai kiểu fail-closed', () => {
    for (const field of ['organizeId', 'zt'] as const) {
      const missing: Record<string, unknown> = { ...area };
      delete missing[field];
      for (const bad of [missing, { ...area, [field]: null }, { ...area, [field]: '' },
        { ...area, [field]: '   ' }, { ...area, [field]: 1 }, { ...area, [field]: true },
        { ...area, [field]: ['1'] }]) {
        expect(PatiAreaSchema.safeParse(bad).success, `${field} ${JSON.stringify(bad)}`).toBe(false);
      }
    }
  });

  it('field string nullable: null/thiếu/trắng giữ, sai kiểu không ép chuỗi giả', () => {
    expect(PatiAreaSchema.parse({ ...area, bqCode: null, bqmc: '  ', py: undefined }))
      .toMatchObject({ bqCode: null, bqmc: '  ' });
    for (const bad of [{ ...area, bqCode: 12 }, { ...area, bqmc: true },
      { ...area, py: ['NK'] }, { ...area, bqCode: { v: 1 } }]) {
      expect(PatiAreaSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(WardDeptRelationSchema.parse({})).toEqual({});
    for (const bad of [{ ...relation, ks: 9 }, { ...relation, bq: false },
      { ...relation, kspy: 1 }, { ...relation, bqpy: {} }]) {
      expect(WardDeptRelationSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});
