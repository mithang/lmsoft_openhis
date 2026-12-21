import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema,
  NationalitySchema,
  NationSchema,
  StaffDutySchema,
} from '@/lib/catalog';
import {
  DEPART_OTHER_ORG,
  DEPART_SAMPLES,
  NATIONALITY_SAMPLES,
  NATION_SAMPLES,
  STAFF_DUTY_SAMPLES,
} from '../fixtures/dot-112/catalog-fixtures';

/**
 * dot-2235 partial-fix187 (verify227) — field-level fail-closed
 * Depart/Nation/Nationality/StaffDuty trong catalog.ts.
 * Spec .NET trực tiếp (chi tiết ở khối comment dot-2235 catalog.ts):
 * - Depart: OrgServiceController.GetsysDepartList (cs:74-83) ->
 *   SysDepartmentDmnService.GetList FindAllWithAttr KHÔNG lọc
 *   zt/org; SysDepartmentEntity Id PK string, mzzybz Int32,
 *   yjbz Boolean, CreateTime DateTime non-nullable, px Int32?,
 *   còn lại string không [Required] trên entity khai lại.
 * - Nation: SystemController.GetsysNationList (cs:125-130) ->
 *   SysNationDmnService.GetmzList SQL chỉ select mzCode/mzmc/py
 *   where zt='1'; mzId int không select = 0, field ISysEntity
 *   không select = null/default thật (probe dot-112).
 * - Nationality: GetsysNationalityList (cs:114-120) ->
 *   GetgjList SQL select gjId/gjCode/py/gjmc where zt='1'.
 * - StaffDuty: GetsysStaffDutyList (OrgServiceController
 *   cs:58-67) -> GetStaffDutyListByOrganizeId lọc zt=="1" &&
 *   OrganizeId==orgId (orgId không trắng); còn lại string view
 *   V_C_Sys_StaffDuty không [Required].
 * Trước: optStr/optNum/optBool/looseStr/looseCode ép số thành
 * chuỗi giả, nuốt sai kiểu thành null, giữ zt số/bool, thiếu
 * field non-nullable/PK qua lặng. Nay fail-closed ở schema;
 * null/thiếu/trắng field nullable + [] rỗng thật giữ nguyên.
 */

describe('dot-2235 catalog field-level fail-closed (partial-fix187)', () => {
  it('dòng thật probe dot-112 giữ nguyên cả 4 loại, kể cả null thật', () => {
    for (const row of [...DEPART_SAMPLES, DEPART_OTHER_ORG]) {
      expect(DepartSchema.parse(row)).toMatchObject(row);
    }
    // Nation: mzId 0 + zt/creatorCode null + createTime mặc định
    // .NET là hình dạng thật của SQL projection, không bị siết.
    for (const row of NATION_SAMPLES) {
      expect(NationSchema.parse(row)).toMatchObject(row);
    }
    for (const row of NATIONALITY_SAMPLES) {
      expect(NationalitySchema.parse(row)).toMatchObject(row);
    }
    for (const row of STAFF_DUTY_SAMPLES) {
      expect(StaffDutySchema.parse(row)).toMatchObject(row);
    }
    // [] rỗng thật giữ (dot-2200).
    expect(baseApiTypedRows(DepartSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(NationSchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(NationalitySchema).parse([])).toEqual([]);
    expect(baseApiTypedRows(StaffDutySchema).parse([])).toEqual([]);
  });

  it('Depart: thiếu/null/sai kiểu ở PK + non-nullable fail, nullable giữ', () => {
    const row = DEPART_SAMPLES[0];
    for (const bad of [
      { ...row, id: undefined },
      { ...row, id: null },
      { ...row, id: 12 },
      { ...row, mzzybz: undefined },
      { ...row, mzzybz: null },
      { ...row, mzzybz: '0' },
      { ...row, mzzybz: 0.5 },
      { ...row, mzzybz: Number.NaN },
      { ...row, yjbz: undefined },
      { ...row, yjbz: null },
      { ...row, yjbz: 1 },
      { ...row, yjbz: '1' },
      { ...row, createTime: undefined },
      { ...row, createTime: null },
      { ...row, createTime: 20240328 },
      // Sai kiểu ở field string/int? nullable: không ép/nuốt nữa.
      { ...row, name: 1 },
      { ...row, code: true },
      { ...row, zt: 1 },
      { ...row, zt: true },
      { ...row, zxks: 1 },
      { ...row, px: '3' },
      { ...row, px: true },
      { ...row, px: 1.5 },
      { ...row, name: ['Khoa'] },
    ]) {
      expect(DepartSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // Không lọc zt/org ở service: zt "0", px số nguyên giữ.
    // dot-2318: probe cột NOT NULL Sys_Department chứng minh
    // name/code/zt/id/... null/thiếu/trắng là lệch spec -> fail
    // (trước dot-2318 các trường hợp này qua lặng).
    expect(
      DepartSchema.parse({ ...row, zt: '0', px: 3 }),
    ).toMatchObject({ zt: '0', px: 3 });
    expect(DepartSchema.safeParse({ ...row, zt: null }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...row, name: null }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...row, code: null }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...row, id: '' }).success).toBe(false);
    const noRequired = { ...row } as Record<string, unknown>;
    delete noRequired['name'];
    delete noRequired['zt'];
    expect(DepartSchema.safeParse(noRequired).success).toBe(false);
    // Field cột nullable thiếu hẳn vẫn hợp lệ.
    const noNullable = { ...row } as Record<string, unknown>;
    delete noNullable['py'];
    delete noNullable['parentId'];
    expect(DepartSchema.parse(noNullable).py).toBeUndefined();
  });

  it('Nation/Nationality: int + createTime bắt buộc, field không select null giữ', () => {
    const nation = NATION_SAMPLES[0];
    for (const bad of [
      { ...nation, mzId: undefined },
      { ...nation, mzId: null },
      { ...nation, mzId: '0' },
      { ...nation, mzId: 0.5 },
      { ...nation, createTime: undefined },
      { ...nation, createTime: null },
      { ...nation, mzCode: 11 },
      { ...nation, mzmc: true },
      { ...nation, zt: 1 },
      { ...nation, creatorCode: 0 },
    ]) {
      expect(NationSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // mzCode/mzmc/py null/thiếu/trắng: cột view không [Required]
    // chứng minh được -> giữ nguyên, không sửa mò.
    expect(NationSchema.parse({ ...nation, mzCode: null, mzmc: '', py: undefined })).toMatchObject({
      mzCode: null,
      mzmc: '',
    });

    const nationality = NATIONALITY_SAMPLES[0];
    for (const bad of [
      { ...nationality, gjId: undefined },
      { ...nationality, gjId: null },
      { ...nationality, gjId: '1' },
      { ...nationality, gjId: Number.POSITIVE_INFINITY },
      { ...nationality, createTime: null },
      { ...nationality, gjCode: 1 },
      { ...nationality, gjmc: ['My'] },
      { ...nationality, zt: false },
    ]) {
      expect(NationalitySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(NationalitySchema.parse({ ...nationality, gjmc: null }).gjmc).toBeNull();
  });

  it('StaffDuty: zt/organizeId lọc ở service bắt buộc, còn lại nullable strict', () => {
    const row = STAFF_DUTY_SAMPLES[0];
    for (const bad of [
      { ...row, zt: undefined },
      { ...row, zt: null },
      { ...row, zt: '' },
      { ...row, zt: '  ' },
      { ...row, zt: 1 },
      { ...row, zt: true },
      { ...row, organizeId: undefined },
      { ...row, organizeId: null },
      { ...row, organizeId: '  ' },
      { ...row, organizeId: 7 },
      { ...row, staffName: 1 },
      { ...row, dutyCode: true },
      { ...row, kflb: 0 },
    ]) {
      expect(StaffDutySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // View không [Required]: staff/duty null/thiếu giữ nguyên.
    expect(
      StaffDutySchema.parse({ ...row, staffId: null, staffName: null, dutyCode: undefined }),
    ).toMatchObject({ staffId: null, staffName: null });
  });

  it('khóa nguồn: 4 schema không còn helper lỏng dot-2075/2076', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('mzzybz: reqInt');
    expect(catalog).toContain('yjbz: z.boolean()');
    expect(catalog).toContain('mzId: reqInt');
    expect(catalog).toContain('gjId: reqInt');
    expect(catalog).toContain('organizeId: reqStr');
    expect(catalog).not.toContain('const looseStr');
    expect(catalog).not.toContain('const optBool');
    expect(catalog).not.toContain('zt: looseStr');
  });
});
