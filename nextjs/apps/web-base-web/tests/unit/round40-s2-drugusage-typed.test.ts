import { describe, expect, it } from 'vitest';
import { DrugUsageRowsSchema } from '@/lib/baseapi';
import {
  BasePagedSchema,
  WardStaffSelectRowsSchema,
  SysMedicineUsageFloatRowsSchema,
  SysMedicineUsageGridPagedSchema,
  basePagedSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 40 S2 — typed schema fail-closed cho DrugUsage (cách dùng
 * thuốc), ba đường còn lỏng trước vòng này:
 * - BaseAPI GetMediUsageList (DrugUsageRowsSchema): guard dùng
 *   chung nuốt trường sai kiểu thành null, danh tính trắng/trùng
 *   khóa lọt.
 * - HOSP.API SysMedicineUsage_GetGridJson (kind 'paged') và
 *   SysMedicine_GetUsageFloat (kind 'rows'): record lỏng chỉ kiểm
 *   dòng là đối tượng.
 * Spec gốc: DrugUsageEntity + ISysEntity (lọc zt == "1"),
 * SysMedicineUsageEntity xt_ypyf (yfId identity dương, lưới
 * Paged() không lọc zt, selector lọc zt = '1'). Payload lệch
 * phải fail để caller hiện lỗi tường minh; []/0/null thật giữ.
 */

const usageRow = {
  yfId: '10',
  yfCode: '00001',
  yfmc: 'Sắc trước',
  py: 'XJ',
  px: 1,
  yplx: '2',
  createTime: '2019-04-18T20:40:16.623',
  creatorCode: 'root',
  lastModifyTime: null,
  lastModifierCode: null,
  zt: '1',
};

const gridRow = {
  yfId: 10,
  yfCode: '00001',
  yfmc: 'Sắc trước',
  py: 'XJ',
  yplx: '2',
  CreatorCode: 'root',
  CreateTime: '2019-04-18T20:40:16.623',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 1,
};

describe('vòng 40 S2 DrugUsage GetMediUsageList typed fail-closed', () => {
  it('dòng thật, [] rỗng, px 0/null, py null/trắng, trường lạ giữ nguyên', () => {
    expect(DrugUsageRowsSchema.parse([])).toEqual([]);
    const rows = DrugUsageRowsSchema.parse([
      usageRow,
      {
        ...usageRow,
        yfId: '17',
        yfCode: '5',
        yfmc: 'Dùng thuốc hít',
        py: null,
        px: 0,
        yplx: '1',
        extraField: 'giữ',
      },
      { ...usageRow, yfId: '18', yfCode: '6', py: '  ', px: null },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatchObject({ px: 0, py: null, extraField: 'giữ' });
    expect(rows[2]).toMatchObject({ px: null, lastModifyTime: null });
  });

  it('từng trường sai kiểu/trắng/thiếu đều fail, không nuốt thành null', () => {
    const badRows: unknown[] = [
      { ...usageRow, yfId: '  ' },
      { ...usageRow, yfId: 'Infinity' },
      { ...usageRow, yfId: 10 },
      { ...usageRow, yfCode: '' },
      { ...usageRow, yfCode: 'NaN' },
      { ...usageRow, yfmc: '   ' },
      { ...usageRow, yfmc: null },
      { ...usageRow, py: {} },
      { ...usageRow, py: 5 },
      { ...usageRow, px: 1.5 },
      { ...usageRow, px: '1' },
      { ...usageRow, px: Number.POSITIVE_INFINITY },
      { ...usageRow, px: 2147483648 },
      { ...usageRow, yplx: 2 },
      { ...usageRow, yplx: null },
      { ...usageRow, yplx: ' ' },
      { ...usageRow, createTime: '' },
      { ...usageRow, creatorCode: null },
      { ...usageRow, lastModifyTime: {} },
      { ...usageRow, lastModifierCode: true },
      // Endpoint gốc lọc zt == "1": zt khác là lệch spec.
      { ...usageRow, zt: '0' },
      { ...usageRow, zt: null },
      { ...usageRow, zt: 1 },
      { yfId: '1', yfCode: '1', yfmc: 'Thiếu audit' },
      null,
      'x',
      [usageRow],
    ];
    for (const bad of badRows) {
      expect(DrugUsageRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(DrugUsageRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('trùng yfId/yfCode (kể cả đệm trắng/hoa-thường) và mảng thưa fail', () => {
    expect(
      DrugUsageRowsSchema.safeParse([usageRow, { ...usageRow, yfCode: 'khac' }]).success,
    ).toBe(false);
    expect(
      DrugUsageRowsSchema.safeParse([
        usageRow,
        { ...usageRow, yfId: '99', yfCode: ' 00001 ' },
      ]).success,
    ).toBe(false);
    const sparse: unknown[] = [usageRow];
    sparse.length = 2;
    expect(DrugUsageRowsSchema.safeParse(sparse).success).toBe(false);
  });
});

describe('vòng 40 S2 lưới SysMedicineUsage_GetGridJson typed fail-closed', () => {
  it('trang thật, rỗng 0/0, zt 0/null và px 0/null thật giữ nguyên', () => {
    expect(
      SysMedicineUsageGridPagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }),
    ).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    const paged = SysMedicineUsageGridPagedSchema.parse({
      rows: [
        gridRow,
        { ...gridRow, yfId: 11, yfCode: null, zt: '0', px: 0 },
        { ...gridRow, yfId: 12, yfCode: null, zt: null, px: null },
      ],
      total: 1,
      page: 1,
      records: 3,
    });
    expect(paged.rows).toHaveLength(3);
    expect(paged.rows[1]).toMatchObject({ zt: '0', px: 0 });
    // Trang vượt cuối: rows rỗng nhưng records > 0 là thật.
    expect(
      SysMedicineUsageGridPagedSchema.parse({ rows: [], total: 3, page: 99, records: 43 })
        .records,
    ).toBe(43);
  });

  it('mảng trần, dòng rác/sai kiểu/thiếu trường, trùng khóa đều fail', () => {
    const page = (rows: unknown) => ({ rows, total: 1, page: 1, records: 1 });
    expect(SysMedicineUsageGridPagedSchema.safeParse([gridRow]).success).toBe(false);
    const badRows: unknown[] = [
      {},
      { ...gridRow, yfId: 0 },
      { ...gridRow, yfId: -1 },
      { ...gridRow, yfId: '10' },
      { ...gridRow, yfCode: 1 },
      { ...gridRow, yfmc: {} },
      { ...gridRow, py: true },
      { ...gridRow, yplx: 2 },
      { ...gridRow, CreatorCode: 5 },
      { ...gridRow, CreateTime: '  ' },
      { ...gridRow, CreateTime: null },
      { ...gridRow, LastModifyTime: 5 },
      { ...gridRow, zt: 1 },
      { ...gridRow, px: '1' },
      { ...gridRow, px: 1.5 },
    ];
    for (const bad of badRows) {
      expect(SysMedicineUsageGridPagedSchema.safeParse(page([bad])).success).toBe(false);
    }
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({
        rows: [gridRow, { ...gridRow, yfCode: 'khac' }],
        total: 1,
        page: 1,
        records: 2,
      }).success,
    ).toBe(false);
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({
        rows: [gridRow, { ...gridRow, yfId: 99, yfCode: ' 00001' }],
        total: 1,
        page: 1,
        records: 2,
      }).success,
    ).toBe(false);
    const sparse: unknown[] = [gridRow];
    sparse.length = 2;
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({ rows: sparse, total: 1, page: 1, records: 2 })
        .success,
    ).toBe(false);
  });

  it('total vượt records và trang quá 500 dòng là lệch spec gốc', () => {
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({
        rows: [gridRow],
        total: 2,
        page: 1,
        records: 1,
      }).success,
    ).toBe(false);
    const many = Array.from({ length: 501 }, (_, i) => ({
      ...gridRow,
      yfId: i + 1,
      yfCode: `C${i + 1}`,
    }));
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({
        rows: many,
        total: 2,
        page: 1,
        records: 501,
      }).success,
    ).toBe(false);
  });
});

describe('vòng 40 S2 selector SysMedicine_GetUsageFloat typed fail-closed', () => {
  it('dòng zt 1 thật và [] rỗng giữ nguyên', () => {
    expect(SysMedicineUsageFloatRowsSchema.parse([])).toEqual([]);
    expect(SysMedicineUsageFloatRowsSchema.parse([gridRow])).toHaveLength(1);
  });

  it('zt khác 1, dòng rác và trùng khóa fail thay map tên giả', () => {
    for (const bad of [
      { ...gridRow, zt: '0' },
      { ...gridRow, zt: null },
      {},
      { ...gridRow, yfId: '10' },
    ]) {
      expect(SysMedicineUsageFloatRowsSchema.safeParse([bad]).success).toBe(false);
    }
    expect(
      SysMedicineUsageFloatRowsSchema.safeParse([gridRow, { ...gridRow, yfCode: 'khac' }])
        .success,
    ).toBe(false);
    expect(SysMedicineUsageFloatRowsSchema.safeParse(null).success).toBe(false);
  });

  it('dispatch theo action đúng schema, action khác giữ schema dùng chung', () => {
    expect(basePagedSchemaForAction('SysMedicineUsage_GetGridJson')).toBe(
      SysMedicineUsageGridPagedSchema,
    );
    // Vòng 58 S4: lưới thuốc/hạng mục phí đã typed riêng, đóng
    // 25/25 paged trong allowlist nên khóa fallback dùng chung
    // chuyển sang action ngoài bảng typed (allowlist BFF chặn
    // action chưa khai trước khi tới dispatch này).
    expect(basePagedSchemaForAction('ActionChuaKhai_GetGridJson')).toBe(
      BasePagedSchema,
    );
    expect(baseRowsSchemaForAction('SysMedicine_GetUsageFloat')).toBe(
      SysMedicineUsageFloatRowsSchema,
    );
    // Vòng 59 S4b: Duty_GetDutyList đã typed riêng nên khóa
    // action rows còn dùng chung chuyển sang Ward_Selectzccx.
    // Vòng 60 S4 typed Ward_Selectzccx (23/23 rows), vòng 77
    // S4 sửa stale: không còn action rows giữ schema chung.
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(
      WardStaffSelectRowsSchema,
    );
  });
});
