import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  SysChargeItemGridPagedSchema,
  SysMedicineGridPagedSchema,
  SysNationFormSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';
import { DrugUsageRowSchema, SysModuleRowSchema } from '@/lib/baseapi';
import { FailedCodeMessageSchema, NationSchema } from '@/lib/catalog';
import { ChargeCategorySchema } from '@/lib/manage-api';

/**
 * Vòng 77 S4 web-base-web — hai họ còn sót:
 * - Thời gian audit (CreateTime DateTime non-nullable,
 *   LastModifyTime/LastYBUploadTime DateTime?) mới kiểm
 *   không trắng/null nên 'x', '2026-02-30T99:99:99',
 *   '2026-13-01 00:00:00' và LastModifyTime ''/trắng vẫn qua
 *   thành bản ghi thật ở base-api/catalog/baseapi. Nay phải là
 *   ngày giờ lịch thật dạng .NET serialize (T hoặc khoảng
 *   trắng, phần lẻ 1–7 chữ số, Z/offset tùy chọn; 0001-01-01
 *   mặc định DateTime giữ), nullable chỉ null/thiếu là thật.
 * - Trùng hoa-thường vòng 75 chặn oan cặp alias cây thật
 *   ParentId (entity nguyên văn) / parentId (TreeRow): nút neo
 *   tổ chức ParentId='org-top' + parentId=null, gốc nhóm thu
 *   phí ParentId=0 + parentId=null, con ParentId=1 +
 *   parentId='1' đều là spec gốc (fixture vòng 57 đỏ vì vậy).
 *   Nay miễn trừ hẹp đúng cặp khóa đó khi parentId null hoặc
 *   bằng dạng chuỗi của ParentId; ParentId='a'/parentId='b'
 *   và biến thể ngụy trang vẫn fail-closed.
 * []/0/null thật, zt/px 0 và trường lạ passthrough giữ nguyên.
 * Kèm khóa inventory stale: 25/25 action paged typed (vòng 58
 * typed hai lưới cuối), không còn 23.
 */

const nationForm = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  CreatorCode: null,
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: null,
  px: 0,
};
const nation = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};
const drugUsage = {
  yfId: '1',
  yfCode: 'U01',
  yfmc: 'Uống',
  py: null,
  px: 0,
  yplx: '1',
  createTime: '2024-03-28T15:11:22.477',
  creatorCode: '000000',
  lastModifyTime: null,
  lastModifierCode: null,
  zt: '1',
};

const validTimes = [
  '0001-01-01T00:00:00',
  '2026-01-01T00:00:00',
  '2026-01-01 00:00:00',
  '2024-02-29T23:59:59.1234567',
  '2026-12-31T11:53:32+07:00',
  '2026-12-31T04:53:32Z',
];
const invalidTimes = [
  'x',
  'Thời gian tạo',
  '2026-02-30T00:00:00',
  '2025-02-29T00:00:00',
  '2026-13-01T00:00:00',
  '2026-00-10T00:00:00',
  '2026-01-00T00:00:00',
  '2026-01-32T00:00:00',
  '2026-01-01T24:00:00',
  '2026-01-01T00:60:00',
  '2026-01-01T00:00:60',
  '0000-01-01T00:00:00',
  '2026-01-01',
  '01/01/2026 00:00:00',
  ' 2026-01-01T00:00:00 ',
  '2026-01-01T00:00:00+15:00',
  '2026-01-01T00:00:00.12345678',
  '',
  '   ',
];

describe('vòng 77 S4 thời gian audit là ngày giờ thật', () => {
  it('CreateTime/createTime hợp lệ giữ, giả fail ở ba client', () => {
    for (const t of validTimes) {
      expect(
        SysNationFormSchema.safeParse({ ...nationForm, CreateTime: t })
          .success,
        t,
      ).toBe(true);
      expect(
        NationSchema.safeParse({ ...nation, createTime: t }).success,
        t,
      ).toBe(true);
      expect(
        DrugUsageRowSchema.safeParse({ ...drugUsage, createTime: t })
          .success,
        t,
      ).toBe(true);
    }
    for (const t of invalidTimes) {
      expect(
        SysNationFormSchema.safeParse({ ...nationForm, CreateTime: t })
          .success,
        t,
      ).toBe(false);
      expect(
        NationSchema.safeParse({ ...nation, createTime: t }).success,
        t,
      ).toBe(false);
      expect(
        DrugUsageRowSchema.safeParse({ ...drugUsage, createTime: t })
          .success,
        t,
      ).toBe(false);
    }
  });

  it('LastModifyTime/lastModifyTime chỉ null/thiếu hoặc ngày giờ thật', () => {
    for (const t of [null, ...validTimes]) {
      expect(
        SysNationFormSchema.safeParse({ ...nationForm, LastModifyTime: t })
          .success,
        String(t),
      ).toBe(true);
      expect(
        NationSchema.safeParse({ ...nation, lastModifyTime: t }).success,
        String(t),
      ).toBe(true);
      expect(
        DrugUsageRowSchema.safeParse({ ...drugUsage, lastModifyTime: t })
          .success,
        String(t),
      ).toBe(true);
    }
    for (const t of invalidTimes) {
      expect(
        SysNationFormSchema.safeParse({ ...nationForm, LastModifyTime: t })
          .success,
        t,
      ).toBe(false);
      expect(
        NationSchema.safeParse({ ...nation, lastModifyTime: t }).success,
        t,
      ).toBe(false);
      expect(
        DrugUsageRowSchema.safeParse({ ...drugUsage, lastModifyTime: t })
          .success,
        t,
      ).toBe(false);
    }
    // createTime nullable của FailedCodeMessage: null thật giữ,
    // chuỗi không phải ngày giờ fail.
    const failed = {
      id: 'f1',
      organizeId: 'org-1',
      topOrganizeId: null,
      code: 'F01',
      msg: null,
      px: 0,
      createTime: null,
    };
    expect(FailedCodeMessageSchema.safeParse(failed).success).toBe(true);
    expect(
      FailedCodeMessageSchema.safeParse({
        ...failed,
        createTime: '2026-02-30T00:00:00',
      }).success,
    ).toBe(false);
    expect(
      FailedCodeMessageSchema.safeParse({ ...failed, createTime: '' })
        .success,
    ).toBe(false);
  });
});

describe('vòng 77 S4 alias cây ParentId/parentId thật', () => {
  const moduleRow = {
    id: 'm1',
    name: 'Danh mục',
    zt: '1',
    px: 0,
  };
  const chargeCategory = {
    dlId: 1,
    dlCode: 'NTP01',
    dlmc: 'Nhóm thu phí mẫu',
    ParentId: 'org-top',
    mzzybz: null,
    py: null,
    px: 0,
    dllb: null,
    fjCode: null,
    fjmc: null,
    mzprintbillcode: null,
    mzprintreportcode: null,
    reportdlcode: null,
    sn: 0,
    OrganizeId: '*',
  };

  it('nút neo/gốc/con đúng spec qua, lệch thật vẫn fail', () => {
    // Nút neo: ParentId entity nguyên văn, parentId null.
    expect(
      SysModuleRowSchema.safeParse({
        ...moduleRow,
        ParentId: 'org-top',
        parentId: null,
      }).success,
    ).toBe(true);
    // Gốc nhóm thu phí: ParentId int 0, parentId null.
    expect(
      SysModuleRowSchema.safeParse({
        ...moduleRow,
        ParentId: 0,
        parentId: null,
      }).success,
    ).toBe(true);
    // Con nhóm thu phí: ParentId int, parentId dạng chuỗi.
    expect(
      SysModuleRowSchema.safeParse({
        ...moduleRow,
        ParentId: 1,
        parentId: '1',
      }).success,
    ).toBe(true);
    // Thứ tự khóa ngược lại vẫn là cùng cặp alias.
    expect(
      SysModuleRowSchema.safeParse({
        parentId: null,
        ParentId: 'org-top',
        ...moduleRow,
      }).success,
    ).toBe(true);
    // Manage/catalog cùng quét: alias thật qua.
    expect(
      ChargeCategorySchema.safeParse({
        ...chargeCategory,
        parentId: null,
      }).success,
    ).toBe(true);
    expect(
      NationSchema.safeParse({
        ...nation,
        ParentId: 'org-top',
        parentId: null,
      }).success,
    ).toBe(true);
    // Lệch thật/mơ hồ vẫn fail-closed ở mọi client.
    for (const pair of [
      { ParentId: 'a', parentId: 'b' },
      { ParentId: 1, parentId: '2' },
      { ParentId: null, parentId: 'b' },
      { ParentId: { id: 'a' }, parentId: null },
      { ParentId: 'a', parentId: '' },
      { PARENTID: 'a', parentId: null },
      { ParentId: 'a', ParentID: null },
    ]) {
      expect(
        SysModuleRowSchema.safeParse({ ...moduleRow, ...pair }).success,
        JSON.stringify(pair),
      ).toBe(false);
    }
    expect(
      ChargeCategorySchema.safeParse({
        ...chargeCategory,
        ParentId: 'a',
        parentId: 'b',
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({
        ...nation,
        ParentId: 'a',
        parentId: 'b',
      }).success,
    ).toBe(false);
    // Trùng hoa-thường khác vẫn theo luật vòng 75.
    expect(
      SysModuleRowSchema.safeParse({
        ...moduleRow,
        total: 1,
        Total: 999,
      }).success,
    ).toBe(false);
  });

  it('inventory paged typed khóa 25/25', () => {
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    expect(basePagedSchemaForAction('SysChargeItem_GetGridJson')).toBe(
      SysChargeItemGridPagedSchema,
    );
  });
});
