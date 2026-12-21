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
    // dot-2221: field [Required] notice fail-closed (Id số không còn
    // ép thành chuỗi, thiếu field bắt buộc không còn qua) — xem
    // dot2221-partial-fix173.test.ts cho đối chiếu spec đầy đủ.
    const noticeGroup = {
      Id: 'g1', GroupTag: 'ZKNotice01', GroupName: 'Nhom', GroupYwlx: 0,
      NoticeRange: 2, OrganizeId: 'org-1', CreateTime: '2023-11-30 21:33:46.497', zt: '1',
    };
    expect(NoticeGroupSchema.parse(noticeGroup)).toMatchObject({
      Id: 'g1', GroupTag: 'ZKNotice01', GroupYwlx: 0, zt: '1',
    });
    expect(NoticeGroupSchema.safeParse({ ...noticeGroup, Id: 5 }).success).toBe(false);
    const noticeItem = {
      Id: 'n1', GroupTag: 'ZKNotice01', GroupName: 'Nhom', SendFrom: '000000',
      Recipient: '000001', NoticeStu: 0, CreateTime: '2023-11-30 21:33:46.497', zt: false,
    };
    expect(NoticeItemSchema.parse(noticeItem)).toMatchObject({ Id: 'n1', zt: false });
    expect(InHosPatientRowSchema.parse({ zyh: '01000', zyts: 0 })).toMatchObject({ zyh: '01000', zyts: 0 });
    // dot-2225: id/topOrganizeId/account/zt [Required] string và
    // gh string-nullable strict — gh số/zt bool fail-closed thay
    // vì ép chuỗi/giữ nguyên (xem dot2225-partial-fix177.test.ts).
    const userRow = {
      gh: '000000', id: 'user-1', topOrganizeId: 'org-1',
      account: '000000', zt: '1', locked: false,
    };
    expect(SysUserRowSchema.parse(userRow)).toMatchObject(userRow);
    expect(SysUserRowSchema.safeParse({ ...userRow, gh: 7 }).success).toBe(false);
    expect(SysUserRowSchema.safeParse({ ...userRow, zt: false }).success).toBe(false);
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    expect(
      DepartSchema.parse({ id: true, code: Infinity, px: true, zt: NaN, zxks: false, mzzybz: '5' }),
    ).toMatchObject({ id: null, code: null, px: null, zt: null, zxks: null, mzzybz: null });
    // dot-2221: NoticeStu int non-nullable NaN -> fail-closed thay
    // vì null; field nullable/không-select sai kiểu vẫn thành null.
    const noticeItem = {
      GroupTag: 'ZKNotice01', GroupName: 'Nhom', SendFrom: '000000',
      Recipient: '000001', NoticeStu: 0, CreateTime: '2023-11-30 21:33:46.497',
    };
    expect(
      NoticeItemSchema.parse({ ...noticeItem, Id: true, Title: Infinity, zt: Infinity }),
    ).toMatchObject({ Id: null, Title: null, zt: null });
    expect(NoticeItemSchema.safeParse({ ...noticeItem, NoticeStu: NaN }).success).toBe(false);
    // dot-2223: bqId int non-nullable + zt lọc "1" + bqCode string
    // -> sai kiểu fail-closed thay vì nuốt thành null.
    expect(PatiAreaSchema.safeParse({ bqId: Infinity, bqCode: true, zt: NaN }).success).toBe(false);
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
