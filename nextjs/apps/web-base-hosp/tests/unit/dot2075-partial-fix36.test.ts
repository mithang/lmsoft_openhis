import { describe, expect, it } from 'vitest';
import { DepartSchema, SysItemDetailSchema } from '@/lib/catalog';
import { MedicineSchema } from '@/lib/manage-api';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';
import { SysUserRowSchema } from '@/lib/users';
import { InHosPatientRowSchema, PatiAreaSchema } from '@/lib/ward-bed';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/optNum
 * Base HOSP (catalog/notice/ward-bed/manage/users; hosp-api đã
 * dot-2073) từng cho Infinity/NaN qua thành mã/giá giả, bool thành
 * mã px/zxks/code, object/mảng ném vỡ cả danh sách. Nay chỉ chuỗi
 * thật (nguyên văn) + số hữu hạn qua; sai kiểu thành null. zt/yjbz
 * bool .NET thật vẫn giữ.
 */
describe('dot-2075 base-hosp loose/opt guard', () => {
  it('giá trị thật giữ nguyên: px số, zt/yjbz bool, giá/ngày nằm 0', () => {
    expect(
      DepartSchema.parse({ id: 12, code: 'KS04', px: 3, zt: true, zxks: '1', mzzybz: 0, yjbz: true }),
    ).toMatchObject({ id: '12', code: 'KS04', px: 3, zt: true, zxks: '1', mzzybz: 0, yjbz: true });
    expect(SysItemDetailSchema.parse({ name: 'Infinity', code: '001', zt: '1' })).toMatchObject({
      name: 'Infinity', code: '001', zt: '1',
    });
    expect(NoticeGroupSchema.parse({ Id: 5, GroupTag: 'ZKNotice01', GroupYwlx: 0, zt: '1' })).toMatchObject({
      Id: '5', GroupTag: 'ZKNotice01', GroupYwlx: 0, zt: '1',
    });
    expect(NoticeItemSchema.parse({ Id: 'n1', zt: false })).toMatchObject({ Id: 'n1', zt: false });
    expect(InHosPatientRowSchema.parse({ zyh: '01000', zyts: 0 })).toMatchObject({ zyh: '01000', zyts: 0 });
    expect(SysUserRowSchema.parse({ gh: 7, zt: false, locked: false })).toMatchObject({
      gh: '7', zt: false, locked: false,
    });
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    expect(
      DepartSchema.parse({ id: true, code: Infinity, px: true, zt: NaN, zxks: false, mzzybz: '5' }),
    ).toMatchObject({ id: null, code: null, px: null, zt: null, zxks: null, mzzybz: null });
    expect(NoticeItemSchema.parse({ Id: true, Title: Infinity, NoticeStu: NaN, zt: Infinity })).toMatchObject({
      Id: null, Title: null, NoticeStu: null, zt: null,
    });
    expect(PatiAreaSchema.parse({ bqId: Infinity, bqCode: true, zt: NaN })).toMatchObject({
      bqId: null, bqCode: null, zt: null,
    });
    expect(MedicineSchema.parse({ ypId: NaN, ypCode: true, lsj: Infinity, zt: false })).toMatchObject({
      ypId: null, ypCode: null, lsj: null, zt: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = DepartSchema.parse({ code: ['KS04'], name: { v: 1 }, zt: ['1'], px: [3] });
    expect(row).toMatchObject({ code: null, name: null, zt: null, px: null });
    expect(row.py).toBeUndefined();
    expect(InHosPatientRowSchema.parse({ zyh: ['01000'], zyts: '3', xm: null })).toMatchObject({
      zyh: null, zyts: null, xm: null,
    });
  });
});
