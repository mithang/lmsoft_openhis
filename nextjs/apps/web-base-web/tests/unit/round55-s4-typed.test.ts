import { describe, expect, it } from 'vitest';
import {
  ApplicationGridPagedSchema,
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysMedicineGridPagedSchema,
  DutyGridPagedSchema,
  RehabChargeClassificationGridPagedSchema,
  RehabChargeItemGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 55 S4 — typed fail-closed cho bốn lưới mảng trần còn qua
 * BasePagedSchema record lỏng (ứng dụng hệ thống, chức vụ, phân
 * loại/hạng mục phí phục hồi chức năng), trong khi form 'row'
 * của chính chúng đã typed.
 *
 * Spec gốc HOSP.API + repo:
 * - Cả bốn đều List/IList mảng trần, không lọc zt (zt '0'/null
 *   giữ); đối tượng phân trang là lệch spec.
 * - Ứng dụng: entity không px, Id không trắng/không Infinity/
 *   NaN, không trường mã nên chỉ chặn trùng Id.
 * - Chức vụ + hai lưới phục hồi: repo ghi chặn trùng Code.
 * - Hai lưới phục hồi lọc OrganizeId = @orgId đẳng thức: mọi
 *   dòng cùng một cơ sở, OrganizeId không trắng; hạng mục
 *   CollectionMethod int (0 giữ), duration int? (0/null giữ),
 *   sfflName null khi LEFT JOIN miss giữ.
 * Trước sửa dòng {}/sai kiểu/thiếu trường, trùng khóa chính/mã,
 * lẫn cơ sở và mảng thưa có lỗ đều qua thành lưới giả; nay fail
 * để BFF hiện lỗi tường minh. []/0/null thật giữ nguyên.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const appRow = {
  Id: 'His.Base',
  Name: 'Ứng dụng mẫu',
  Host: null,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
};
const dutyRow = {
  Id: 'duty-1',
  Name: 'Bác sĩ',
  Code: 'BS',
  Description: null,
  ...audit,
};
const rehabClassRow = {
  sfflId: 'sffl-1',
  OrganizeId: 'org-1',
  Code: 'PHCN01',
  Name: 'Phân loại mẫu',
  py: 'PL',
  ...audit,
};
const rehabItemRow = {
  sfxmId: 'sfxm-1',
  OrganizeId: 'org-1',
  dw: 'lần',
  CollectionMethod: 0,
  Code: 'HM01',
  Name: 'Hạng mục mẫu',
  sfflCode: 'PHCN01',
  py: 'HM',
  duration: 0,
  ...audit,
  sfflName: null,
};

const families = [
  {
    action: 'Application_GetGridJson',
    schema: ApplicationGridPagedSchema,
    row: appRow,
    pk: 'Id',
    code: null as string | null,
  },
  {
    action: 'Duty_GetGridJson',
    schema: DutyGridPagedSchema,
    row: dutyRow,
    pk: 'Id',
    code: 'Code',
  },
  {
    action: 'RehabChargeClassification_GetRehabChargeClassificationList',
    schema: RehabChargeClassificationGridPagedSchema,
    row: rehabClassRow,
    pk: 'sfflId',
    code: 'Code',
  },
  {
    action: 'RehabChargeItem_GetRehabChargeItemList',
    schema: RehabChargeItemGridPagedSchema,
    row: rehabItemRow,
    pk: 'sfxmId',
    code: 'Code',
  },
];

describe('vòng 55 S4 lưới mảng trần typed fail-closed', () => {
  it('định tuyến schema theo action, action paged khác giữ schema dùng chung', () => {
    for (const family of families) {
      expect(basePagedSchemaForAction(family.action), family.action).toBe(
        family.schema,
      );
      expect(BASE_TYPED_PAGED_ACTIONS, family.action).toContain(
        family.action,
      );
    }
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    // Vòng 58 S4 typed hai lưới cuối: 23 -> 25/25, không còn
    // action paged nào giữ schema chung (vòng 77 S4 sửa stale).
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    // Khóa kế thừa Object.prototype không lọt bảng typed.
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
  });

  it('dữ liệu thật giữ nguyên, []/0/null thật và trường lạ passthrough giữ', () => {
    for (const family of families) {
      expect(family.schema.parse([]), family.action).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      const parsed = family.schema.parse([
        { ...family.row, zt: '0', truongLa: 'giữ nguyên' },
        {
          ...family.row,
          [family.pk]: `${String(family.row[family.pk as keyof typeof family.row])}-2`,
          ...(family.code ? { [family.code]: null } : {}),
          zt: null,
        },
      ]) as { rows: Array<Record<string, unknown>>; records: number };
      expect(parsed.records, family.action).toBe(2);
      expect(parsed.rows[0]?.zt, family.action).toBe('0');
      expect(parsed.rows[0]?.truongLa, family.action).toBe('giữ nguyên');
      expect(parsed.rows[1]?.zt, family.action).toBeNull();
      // Đối tượng phân trang là lệch spec cho họ mảng trần.
      expect(
        family.schema.safeParse({
          rows: [family.row],
          total: 1,
          page: 1,
          records: 1,
        }).success,
        family.action,
      ).toBe(false);
    }
    // CollectionMethod 0/duration 0/sfflName null là giá trị thật.
    const item = RehabChargeItemGridPagedSchema.parse([
      rehabItemRow,
      { ...rehabItemRow, sfxmId: 'sfxm-2', Code: 'HM02', duration: null },
    ]) as { rows: Array<Record<string, unknown>> };
    expect(item.rows[0]?.CollectionMethod).toBe(0);
    expect(item.rows[0]?.duration).toBe(0);
    expect(item.rows[0]?.sfflName).toBeNull();
    expect(item.rows[1]?.duration).toBeNull();
    // Tên ứng dụng trùng khác Id vẫn qua (repo không chặn).
    expect(
      ApplicationGridPagedSchema.safeParse([
        appRow,
        { ...appRow, Id: 'His.Other' },
      ]).success,
    ).toBe(true);
  });

  it('dòng rác/sai kiểu/thiếu trường/khóa trắng fail-closed', () => {
    for (const family of families) {
      const bad: unknown[][] = [
        [{}],
        [null],
        [{ ...family.row, [family.pk]: '  ' }],
        [{ ...family.row, [family.pk]: 7 }],
        [{ ...family.row, CreateTime: '  ' }],
        [{ ...family.row, zt: 1 }],
      ];
      const { CreateTime: _dropped, ...missing } = family.row as Record<
        string,
        unknown
      >;
      void _dropped;
      bad.push([missing]);
      for (const rows of bad) {
        expect(family.schema.safeParse(rows).success, family.action).toBe(
          false,
        );
      }
    }
    // Id ứng dụng Infinity/NaN là mã danh tính lệch spec.
    for (const id of ['Infinity', '-Infinity', 'NaN']) {
      expect(
        ApplicationGridPagedSchema.safeParse([{ ...appRow, Id: id }]).success,
      ).toBe(false);
    }
    // CollectionMethod/duration sai kiểu, OrganizeId trắng/null.
    expect(
      RehabChargeItemGridPagedSchema.safeParse([
        { ...rehabItemRow, CollectionMethod: '0' },
      ]).success,
    ).toBe(false);
    expect(
      RehabChargeItemGridPagedSchema.safeParse([
        { ...rehabItemRow, duration: 1.5 },
      ]).success,
    ).toBe(false);
    for (const schema of [
      RehabChargeClassificationGridPagedSchema,
      RehabChargeItemGridPagedSchema,
    ]) {
      const row =
        schema === RehabChargeClassificationGridPagedSchema
          ? rehabClassRow
          : rehabItemRow;
      expect(schema.safeParse([{ ...row, OrganizeId: null }]).success).toBe(
        false,
      );
      expect(schema.safeParse([{ ...row, OrganizeId: '  ' }]).success).toBe(
        false,
      );
    }
  });

  it('trùng khóa chính/mã, lẫn cơ sở và mảng thưa có lỗ fail-closed', () => {
    for (const family of families) {
      // Trùng khóa chính kể cả khác hoa-thường/khoảng trắng bao.
      expect(
        family.schema.safeParse([
          family.row,
          {
            ...family.row,
            [family.pk]: ` ${String(
              family.row[family.pk as keyof typeof family.row],
            ).toUpperCase()} `,
            ...(family.code ? { [family.code]: 'KHAC01' } : {}),
          },
        ]).success,
        family.action,
      ).toBe(false);
      if (family.code) {
        expect(
          family.schema.safeParse([
            family.row,
            {
              ...family.row,
              [family.pk]: 'khoa-khac',
              [family.code]: ` ${String(
                family.row[family.code as keyof typeof family.row],
              ).toLowerCase()} `,
            },
          ]).success,
          family.action,
        ).toBe(false);
        // Mã null/trắng lặp lại không phải mã thật, vẫn qua.
        expect(
          family.schema.safeParse([
            { ...family.row, [family.code]: null },
            {
              ...family.row,
              [family.pk]: 'khoa-khac',
              [family.code]: '  ',
            },
          ]).success,
          family.action,
        ).toBe(true);
      }
      // Mảng thưa có lỗ.
      const sparse: unknown[] = [family.row];
      sparse.length = 2;
      expect(family.schema.safeParse(sparse).success, family.action).toBe(
        false,
      );
    }
    // Lẫn cơ sở khác trong lưới phục hồi là lệch lọc đẳng thức;
    // cùng cơ sở khác hoa-thường/khoảng trắng bao vẫn qua.
    expect(
      RehabChargeClassificationGridPagedSchema.safeParse([
        rehabClassRow,
        { ...rehabClassRow, sfflId: 'sffl-2', Code: 'PHCN02', OrganizeId: 'org-2' },
      ]).success,
    ).toBe(false);
    expect(
      RehabChargeItemGridPagedSchema.safeParse([
        rehabItemRow,
        { ...rehabItemRow, sfxmId: 'sfxm-2', Code: 'HM02', OrganizeId: ' ORG-1 ' },
      ]).success,
    ).toBe(true);
  });
});
