import { describe, expect, it } from 'vitest';
import { DepartSchema, NationSchema } from '@/lib/catalog';
import { MedicalPatientSchema, MedRecordTreeSchema } from '@/lib/emr-record';
import { BllxTreeRecordSchema, DoctorAdviceSchema, HisDoctorSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2074 partial-fix35 (verify70, mẫu dot-2073 nullableStr):
 * looseStr/optNum/nullableStrNum + nullableStr/Num/optStr EMR từng
 * cho Infinity/NaN qua thành mã/tên/giá giả, bool thành 'true' ở
 * field mã/tên, object/mảng ném vỡ cả danh sách vì 1 dòng. Nay chỉ
 * chuỗi thật (nguyên văn, kể cả 'Infinity'/'true') + số hữu hạn qua;
 * sai kiểu thành null. Riêng DepartSchema da siet strict
 * field-level o dot-2317 (spec SysDepartmentEntity + probe cot
 * NOT NULL): id so/zt bool/sai kieu field khoa nay fail-closed
 * thay nuot null — xem dot2317-partial-fix269.test.ts.
 */
describe('dot-2074 EMR loose/nullable guard', () => {
  it('giá trị thật giữ nguyên: mã số→chuỗi, zt 1/bool, px số, tiền 0', () => {
    // dot-2317: dong khoa dung spec giu nguyen; id so/zt bool
    // (fixture long cu) nay fail-closed.
    const departGood = {
      id: 'd1', organizeId: 'o1', topOrganizeId: 'o1', code: 'KS04',
      name: 'Infinity', px: 3, zt: '1', zxks: 'KS01', mzzybz: 0,
      yjbz: true, creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477',
    };
    expect(DepartSchema.parse(departGood)).toMatchObject({
      id: 'd1', code: 'KS04', name: 'Infinity', px: 3, zt: '1',
      zxks: 'KS01', mzzybz: 0,
    });
    expect(DepartSchema.safeParse({ ...departGood, id: 12 }).success).toBe(false);
    expect(DepartSchema.safeParse({ ...departGood, zt: true }).success).toBe(false);
    expect(NationSchema.parse({ mzId: 0, mzCode: 'true', zt: '1' })).toMatchObject({
      mzId: 0,
      mzCode: 'true',
      zt: '1',
    });
    expect(SysUserRowSchema.parse({ gh: 7, name: 'BS A', zt: false, locked: false })).toMatchObject({
      gh: '7',
      name: 'BS A',
      zt: false,
      locked: false,
    });
    expect(BllxTreeRecordSchema.parse({ Id: 5, isroot: 1, ly: '0' })).toMatchObject({
      Id: '5',
      isroot: 1,
      ly: '0',
    });
    expect(MedRecordTreeSchema.parse({ Id: 'n1', Blzt: 1, IsRoot: '1' })).toMatchObject({
      Id: 'n1',
      Blzt: 1,
      IsRoot: '1',
    });
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    // dot-2317: sai kieu field khoa fail-closed, khong nuot null.
    expect(
      DepartSchema.safeParse({ id: true, code: Infinity, name: false, px: true, zt: Infinity, zxks: NaN, mzzybz: '5' }).success,
    ).toBe(false);
    expect(HisDoctorSchema.parse({ RYDM: true, RYXM: -Infinity })).toMatchObject({ RYDM: null, RYXM: null });
    expect(DoctorAdviceSchema.parse({ Yzlx: true, Yzzt: Infinity, Sl: NaN })).toMatchObject({
      Yzlx: null,
      Yzzt: null,
      Sl: null,
    });
    expect(MedicalPatientSchema.parse({ Zyh: true, Xm: Infinity, TotalFee: NaN })).toMatchObject({
      Zyh: null,
      Xm: null,
      TotalFee: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    // dot-2317: object/mang o field khoa fail-closed.
    expect(
      DepartSchema.safeParse({ code: ['KS04'], name: { toString: () => 'Khoa' }, zt: ['1'], px: [3] }).success,
    ).toBe(false);
    expect(SysUserRowSchema.parse({ gh: ['000000'], zt: { v: 1 }, name: null })).toMatchObject({
      gh: null,
      zt: null,
      name: null,
    });
    expect(MedRecordTreeSchema.parse({ Blzt: ['1'] }).Blzt).toBeNull();
    expect(BllxTreeRecordSchema.parse({ isroot: { v: 1 } }).isroot).toBeNull();
  });
});
