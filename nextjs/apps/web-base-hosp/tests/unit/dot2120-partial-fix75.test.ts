import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  DepartSchema, DutyStaffSchema, NationSchema, NationalitySchema, StaffDutySchema,
  SysItemDetailSchema, SysItemGroupSchema,
} from '@/lib/catalog';
import { SupplierSchema } from '@/lib/hosp-api';
import {
  ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema, HisDoctorSchema,
  MedicineSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';

// dot-2120 (partial-fix75): spec .NET truc tiep:
// - BaseDataController List<SysChargeCategoryVO/SysMedicineVVO> +
//   PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>> (rows, ke ca
//   GetMaterialItemPage), LISController List<HisDiagnose/HisDoctorEntity>,
//   SysOrgController List<SysOrgIndexVo>.
// - MsgQueueController List<MsgNoticeGroupVO/MsgNoticeQueueQueryRspoVO>.
// - HOSP.API MedicineSupplierController.Query: IQueryable().ToList()
//   roi FilterObjectProperty -> List<Dictionary<string,object>>.
// - HIS.BaseAPI List<SysDepartmentEntity/SysNationVEntity/
//   SysNationalityVEntity/SysStaffDutyComplexVEntity/SysDutyStaffVO/
//   SysItemExtendVO(+Items List<SysItemDetailVO>)/SysWardVEntity/
//   SysDepartmentWardRelationVO> (catalog + ward-bed).
// GIU strict: InHosPatientRowSchema (Sett InHosPatient ngoai scope).
// dot-2190 (verify183): typedRows bo loc lang dot-2120 -> strict
// fail-closed (spec List<VO/entity> khong phan tu rac hop le, mau
// dot-2188); test duoi cap nhat theo, PageData invariant o dot2190.
const ROW_SCHEMAS: Array<Parameters<typeof typedRows>[0]> = [
  MedicineSchema, ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema,
  SysOrgSchema, HisDoctorSchema, SupplierSchema, NoticeGroupSchema,
  NoticeItemSchema, DepartSchema, NationSchema, NationalitySchema,
  StaffDutySchema, DutyStaffSchema, PatiAreaSchema, WardDeptRelationSchema,
];
describe('dot-2120 web-base-hosp typed rows guard ngoai BaseAPI (partial-fix75)', () => {
  it('dong rac fail-closed, dong that giu, nullable notice giu null', () => {
    // dot-2387: dong NCC phai du 4 key spec (gysId int PK, con lai string|null).
    const supplierRow = { gysId: 3526, gysCode: 'NCC1', gysmc: 'Nha cung cap', py: 'ncc' };
    expect(typedRows(SupplierSchema).parse([supplierRow]))
      .toEqual([expect.objectContaining({ gysId: '3526', gysCode: 'NCC1' })]);
    expect(typedRows(SupplierSchema).safeParse([{}]).success).toBe(false);
    for (const bad of [null, 5, 'x', [1]]) {
      expect(typedRows(SupplierSchema).safeParse([
        supplierRow, bad,
      ]).success, String(bad)).toBe(false);
    }
    const notice = typedRows(NoticeGroupSchema).nullable();
    expect(notice.parse(null)).toBeNull();
    // dot-2221: dòng nhóm phải đủ field [Required] VO/IEntity.
    const noticeGroup = {
      Id: 'g1', GroupTag: 'ZKNotice01', GroupName: 'Nhom', GroupYwlx: 0,
      NoticeRange: 2, OrganizeId: 'org-1', CreateTime: '2023-11-30 21:33:46.497', zt: '1',
    };
    expect(notice.parse([noticeGroup]))
      .toEqual([expect.objectContaining({ GroupTag: 'ZKNotice01' })]);
    expect(notice.safeParse([noticeGroup, null]).success).toBe(false);
    // dot-2265/2272: dòng thuốc phải đủ field required đã siết.
    const medRow = {
      ypId: 1, ypCode: 'A1', ypmc: 'Thuoc', py: 't', zxdw: 'vien',
      djdw: 'hop', lsj: 0, bzs: 1, bzdw: 'hop', zt: '1', ybbz: '1',
      dlCode: '01', zfxz: '4', zfbl: 0,
    };
    expect(typedRows(MedicineSchema).parse([medRow]))
      .toEqual([expect.objectContaining({ ypCode: 'A1' })]);
    expect(typedRows(MedicineSchema).safeParse([medRow, null]).success).toBe(false);
  });
  // dot-2188 (verify181): baseApiTypedRows bo loc lang — group/items
  // rac fail-closed theo List<SysItemExtendVO>/List<SysItemDetailVO>;
  // typedRows manage-api strict tu dot-2190 o test tren.
  it('SysItem group/items: thieu type/items rac fail-closed, null fail (dot-2200)', () => {
    // dot-2200: GetItemDetailsList SUCCESS luon List, Items luon
    // ToList (0 muc = []) — bo nullable/optional, null/thieu fail.
    const groups = baseApiTypedRows(SysItemGroupSchema);
    expect(groups.safeParse(null).success).toBe(false);
    expect(groups.parse([])).toEqual([]);
    expect(groups.parse([
      { type: 'DoctorTitle', items: [{ name: 'BS', code: '1', zt: '1' }] },
      { type: 'OrganizeType', items: [] },
    ])).toEqual([
      expect.objectContaining({
        type: 'DoctorTitle',
        items: [expect.objectContaining({ name: 'BS', code: '1' })],
      }),
      expect.objectContaining({ type: 'OrganizeType', items: [] }),
    ]);
    for (const bad of [
      [{ type: 'OrganizeType', items: null }],
      [{ type: 'OrganizeType' }],
    ]) {
      expect(groups.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    for (const bad of [
      [{ type: 'DoctorTitle', items: [{ name: 'BS' }, null] }],
      [{ type: 'DoctorTitle', items: ['x'] }],
      [{ items: [] }], [null], [5],
    ]) {
      expect(groups.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // dot-2229: name/code/zt reqStr — thiếu code/zt fail-closed.
    expect(
      baseApiTypedRows(SysItemDetailSchema).parse([{ name: 'x', code: '1', zt: '1' }]),
    ).toHaveLength(1);
    expect(baseApiTypedRows(SysItemDetailSchema).safeParse([{ name: 'x' }]).success).toBe(false);
    expect(
      baseApiTypedRows(SysItemDetailSchema).safeParse([{ name: 'x', code: '1', zt: '1' }, null])
        .success,
    ).toBe(false);
    // dot-2198: ward-bed bỏ .nullable() — SUCCESS luôn List, null fail.
    expect(baseApiTypedRows(PatiAreaSchema).safeParse(null).success).toBe(false);
    expect(baseApiTypedRows(PatiAreaSchema).safeParse([{}, null]).success).toBe(false);
  });
  it('moi schema: rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of ROW_SCHEMAS) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      // dot-2221/2223/2227: notice + PatiArea + ChargeCategory có
      // field bắt buộc theo spec nên {} là dòng hỏng fail-closed;
      // dot-2235: Depart/Nation/Nationality/StaffDuty cũng có
      // field bắt buộc (PK/int/bool/DateTime, zt/organizeId lọc);
      // còn lại {} hợp lệ.
      if (
        schema === NoticeGroupSchema || schema === NoticeItemSchema ||
        schema === PatiAreaSchema || schema === ChargeCategorySchema ||
        schema === DepartSchema || schema === NationSchema ||
        schema === NationalitySchema || schema === StaffDutySchema ||
        // dot-2265: Medicine/ChargeItem có field required đã siết.
        schema === MedicineSchema || schema === ChargeItemSchema ||
        // dot-2360: DutyStaff staffName/staffGh/ks/ksmc NOT NULL.
        schema === DutyStaffSchema ||
        // dot-2387: Supplier đủ 4 key spec, gysId int PK non-nullable.
        schema === SupplierSchema
      ) {
        expect(rows.safeParse([{}]).success).toBe(false);
      } else {
        expect(rows.parse([{}])).toHaveLength(1);
      }
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5, 'x'], [{}, null]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('consumer di qua typedRows strict; InHosPatient giu strict', () => {
    const files: Record<string, string[]> = {
      'src/lib/manage-api.ts': [
        'z.array(ChargeCategorySchema)',
        'z.array(HisDiagnoseSchema)', 'z.array(SysOrgSchema)', 'z.array(HisDoctorSchema)',
      ],
      'src/lib/catalog.ts': [
        'z.array(rowSchema)', 'z.array(SysItemDetailSchema)', 'z.array(SysItemGroupSchema)',
      ],
      'src/lib/hosp-api.ts': ['z.array(SupplierSchema)'],
      'src/lib/notice.ts': ['z.array(NoticeGroupSchema)', 'z.array(NoticeItemSchema)'],
      'src/lib/ward-bed.ts': ['z.array(PatiAreaSchema)', 'z.array(WardDeptRelationSchema)'],
    };
    for (const [file, raws] of Object.entries(files)) {
      const src = readFileSync(join(process.cwd(), file), 'utf8');
      for (const raw of raws) expect(src, file).not.toContain(raw);
    }
    const ward = readFileSync(join(process.cwd(), 'src/lib/ward-bed.ts'), 'utf8');
    expect(ward).toContain('z.array(InHosPatientRowSchema)');
  });
});
